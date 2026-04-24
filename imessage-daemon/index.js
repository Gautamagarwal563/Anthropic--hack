import Database from "better-sqlite3";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const CHAT_DB = join(homedir(), "Library", "Messages", "chat.db");
const API_URL =
  process.env.TESTUDO_API_URL ?? "http://localhost:3000/api/imessage/inbound";
const POLL_MS = Number(process.env.TESTUDO_POLL_MS ?? 1500);

// TWO MODES:
//   TESTUDO_FROM_ME=0  (DEFAULT): listen for INBOUND messages from TARGET_HANDLE
//                                 (e.g. a teammate's phone texting our Mac)
//   TESTUDO_FROM_ME=1            : listen for SELF-thread messages (same Apple ID
//                                 on both iPhone and Mac, dcid distinguishes devices)
// Either way: only ONE thread is ever responded to.
const FROM_ME = process.env.TESTUDO_FROM_ME === "1" ? 1 : 0;
const IPHONE_CID = process.env.TESTUDO_IPHONE_CID ?? "+14258983352";
const TARGET_HANDLE =
  process.env.TESTUDO_TARGET_HANDLE ?? "+17035399478";
const DEBUG = process.env.TESTUDO_DEBUG !== "0";

// Invisible marker we append to every outbound reply — used to skip our own messages.
const SELF_MARKER = "​"; // zero-width space

function appleEpochToDate(ns) {
  return new Date((Number(ns) / 1e9 + 978307200) * 1000);
}

function escapeForAppleScript(s) {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function looksLikeText(s) {
  if (!s || s.length === 0) return false;
  if (/^(NS|Object|Attributes|streamtyped)/.test(s)) return false;
  let bad = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) bad++;
    if (c === 0xfffd) bad++;
  }
  return bad < Math.max(1, s.length * 0.15);
}

// Decode iMessage attributedBody BLOB -> plain text.
// Modern iMessage stores body content in typedstream/NSAttributedString format.
// Layout after the NSString class header is roughly:
//   NSString <class-ref bytes> 0x2B <length-prefix> <utf8 bytes>
// 0x2B is the typedstream version marker (the literal '+'), NOT a length byte.
function decodeAttributedBody(buf) {
  if (!buf || buf.length === 0) return "";
  const marker = Buffer.from("NSString");
  const m = buf.indexOf(marker);
  if (m === -1) return "";

  const scanStart = m + marker.length;
  const scanEnd = Math.min(scanStart + 16, buf.length);

  for (let i = scanStart; i < scanEnd; i++) {
    if (buf[i] !== 0x2b) continue;
    if (i + 1 >= buf.length) return "";

    let len = -1;
    let txtStart = -1;
    const lb = buf[i + 1];

    if (lb >= 0x01 && lb <= 0x7f) {
      len = lb;
      txtStart = i + 2;
    } else if (lb === 0x81 && i + 2 < buf.length) {
      len = buf[i + 2];
      txtStart = i + 3;
    } else if (lb === 0x82 && i + 3 < buf.length) {
      len = (buf[i + 2] << 8) | buf[i + 3];
      txtStart = i + 4;
    }

    if (len > 0 && len < 16000 && txtStart + len <= buf.length) {
      const txt = buf.slice(txtStart, txtStart + len).toString("utf8");
      if (looksLikeText(txt)) return txt;
    }
  }
  return "";
}

async function sendIMessage(handleId, text) {
  const tagged = text + SELF_MARKER;
  const safeText = escapeForAppleScript(tagged);
  const script = `tell application "Messages"
    set targetService to 1st service whose service type = iMessage
    set targetBuddy to buddy "${handleId}" of targetService
    send "${safeText}" to targetBuddy
  end tell`;
  try {
    await execFileAsync("osascript", ["-e", script]);
    if (DEBUG) console.log(`[send] → ${handleId}: ${text}`);
  } catch (err) {
    console.error(`[send FAIL] ${handleId}:`, err.stderr || err.message);
  }
}

async function postToBrain(from, text) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, text }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.reply;
  } catch (err) {
    console.error("[brain POST FAIL]", err.message);
    return null;
  }
}

function openDb() {
  try {
    return new Database(CHAT_DB, { readonly: true, fileMustExist: true });
  } catch (err) {
    console.error(`\nCould not open ${CHAT_DB}\n   ${err.message}`);
    console.error(
      `\nFix: System Settings -> Privacy & Security -> Full Disk Access -> add Terminal, then quit and reopen it.\n`,
    );
    process.exit(1);
  }
}

async function main() {
  console.log(`Testudo iMessage daemon — SAFE MODE`);
  console.log(`  chat.db:        ${CHAT_DB}`);
  console.log(`  API:            ${API_URL}`);
  console.log(`  target handle:  ${TARGET_HANDLE}    (only this thread responds)`);
  console.log(`  iPhone cid:     ${IPHONE_CID}        (only msgs from this device)`);
  console.log(`  poll:           ${POLL_MS}ms\n`);

  const db = openDb();

  // In FROM_ME=0 mode (teammate inbound), we ignore destination_caller_id; the
  // handle filter is enough to lock the daemon to ONE thread.
  const query = FROM_ME === 1
    ? db.prepare(`
        SELECT m.ROWID as rowid, m.text as text, m.attributedBody as attributedBody,
               m.date as date, m.destination_caller_id as dcid, h.id as handle
        FROM message m
        LEFT JOIN handle h ON m.handle_id = h.ROWID
        WHERE m.ROWID > ?
          AND m.is_from_me = 1
          AND m.service = 'iMessage'
          AND h.id = ?
          AND m.destination_caller_id = ?
        ORDER BY m.ROWID ASC
      `)
    : db.prepare(`
        SELECT m.ROWID as rowid, m.text as text, m.attributedBody as attributedBody,
               m.date as date, m.destination_caller_id as dcid, h.id as handle
        FROM message m
        LEFT JOIN handle h ON m.handle_id = h.ROWID
        WHERE m.ROWID > ?
          AND m.is_from_me = 0
          AND m.service = 'iMessage'
          AND h.id = ?
        ORDER BY m.ROWID ASC
      `);

  const startRowRow = db.prepare(`SELECT MAX(ROWID) as max FROM message`).get();
  let lastRowId = startRowRow?.max ?? 0;
  console.log(`  starting from ROWID ${lastRowId}`);
  console.log(`listening — text "${TARGET_HANDLE}" from your iPhone\n`);

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\nshutting down…`);
    try { db.close(); } catch {}
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  while (!shuttingDown) {
    try {
      const rows = FROM_ME === 1
        ? query.all(lastRowId, TARGET_HANDLE, IPHONE_CID)
        : query.all(lastRowId, TARGET_HANDLE);
      for (const row of rows) {
        lastRowId = Math.max(lastRowId, row.rowid);

        let text = (row.text ?? "").trim();
        if (!text && row.attributedBody) {
          text = decodeAttributedBody(row.attributedBody).trim();
        }
        if (!text) {
          if (DEBUG) console.log(`[skip ${row.rowid}] empty body`);
          continue;
        }
        if (text.endsWith(SELF_MARKER)) {
          if (DEBUG) console.log(`[skip ${row.rowid}] own reply`);
          continue;
        }

        const when = appleEpochToDate(row.date).toLocaleTimeString();
        console.log(`[${when}] <- ${row.handle} (${row.dcid}): ${text}`);
        const reply = await postToBrain(row.handle, text);
        if (reply) {
          console.log(`[${when}] -> ${row.handle}: ${reply}`);
          await sendIMessage(row.handle, reply);
        }
      }
    } catch (err) {
      console.error("[poll error]", err.message);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

main().catch((err) => {
  console.error("fatal:", err);
  process.exit(1);
});

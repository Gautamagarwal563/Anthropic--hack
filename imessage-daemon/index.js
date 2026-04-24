import Database from "better-sqlite3";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const CHAT_DB = join(homedir(), "Library", "Messages", "chat.db");
const API_URL =
  process.env.TESTUDO_API_URL ?? "http://localhost:3000/api/imessage/inbound";
const POLL_MS = Number(process.env.TESTUDO_POLL_MS ?? 2000);
const USER_FILTER = process.env.TESTUDO_USER_PHONE ?? ""; // phone or email
const DEBUG = process.env.TESTUDO_DEBUG === "1";

function normalizeHandle(h) {
  if (!h) return "";
  if (h.includes("@")) return h.toLowerCase();
  return h.replace(/[^\d+]/g, "");
}

function matchesUser(handleId) {
  if (!USER_FILTER) return true; // no filter = respond to anyone
  return normalizeHandle(handleId) === normalizeHandle(USER_FILTER);
}

function appleEpochToDate(ns) {
  return new Date((Number(ns) / 1e9 + 978307200) * 1000);
}

function escapeForAppleScript(s) {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

async function sendIMessage(handleId, text) {
  const target = handleId;
  const safeText = escapeForAppleScript(text);
  const script = `tell application "Messages"
    set targetService to 1st service whose service type = iMessage
    set targetBuddy to buddy "${target}" of targetService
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
    console.error(`\n❌ Could not open ${CHAT_DB}`);
    console.error(`   ${err.message}`);
    console.error(
      `\n→ Fix: System Settings → Privacy & Security → Full Disk Access → add Terminal (or your shell), then QUIT and REOPEN Terminal.\n`,
    );
    process.exit(1);
  }
}

async function main() {
  console.log(`🐢 Testudo iMessage daemon`);
  console.log(`   chat.db: ${CHAT_DB}`);
  console.log(`   API: ${API_URL}`);
  console.log(
    `   filter: ${USER_FILTER ? USER_FILTER : "(none — responds to any inbound)"}`,
  );
  console.log(`   poll: ${POLL_MS}ms\n`);

  const db = openDb();

  const query = db.prepare(`
    SELECT m.ROWID as rowid, m.text as text, m.date as date, h.id as handle
    FROM message m
    LEFT JOIN handle h ON m.handle_id = h.ROWID
    WHERE m.ROWID > ?
      AND m.is_from_me = 0
      AND m.service = 'iMessage'
    ORDER BY m.ROWID ASC
  `);

  const startRowRow = db.prepare(`SELECT MAX(ROWID) as max FROM message`).get();
  let lastRowId = startRowRow?.max ?? 0;
  console.log(`   starting from ROWID ${lastRowId}\n`);
  console.log(`👂 listening…\n`);

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n🐢 shutting down…`);
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  while (!shuttingDown) {
    try {
      const rows = query.all(lastRowId);
      for (const row of rows) {
        lastRowId = Math.max(lastRowId, row.rowid);
        const text = row.text;
        if (!text || !text.trim()) continue;
        if (!matchesUser(row.handle)) {
          if (DEBUG)
            console.log(
              `[skip] from ${row.handle} (not ${USER_FILTER}): "${text}"`,
            );
          continue;
        }
        const when = appleEpochToDate(row.date).toLocaleTimeString();
        console.log(`[${when}] ← ${row.handle}: ${text}`);
        const reply = await postToBrain(row.handle, text);
        if (reply) {
          console.log(`[${when}] → ${row.handle}: ${reply}`);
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

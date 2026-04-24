# Testudo iMessage Daemon

Bridges macOS Messages.app ↔ the Testudo Next.js API. Polls `~/Library/Messages/chat.db` for new inbound iMessages, POSTs them to `/api/imessage/inbound`, and sends Claude's reply back via AppleScript (`osascript`). Blue bubbles both ways.

## Setup

### 1. Install

```bash
cd imessage-daemon
npm install
```

### 2. Grant Full Disk Access (CRITICAL — takes 60 seconds)

Reading `chat.db` requires the shell that runs Node to have Full Disk Access.

1. Open **System Settings** → **Privacy & Security** → **Full Disk Access**
2. Click the `+` button
3. Add **Terminal.app** (or **iTerm.app**, whichever you use to run `node`)
4. Toggle it ON
5. **Completely quit Terminal** (`⌘Q`, not just close window) and reopen

Without this step you'll get `SQLITE_CANTOPEN` or an EPERM error on launch.

### 3. Confirm Messages.app is running

Make sure Messages.app is open on this Mac and signed into the Apple ID you want Testudo to respond as. The daemon needs Messages.app running for incoming messages to write to `chat.db` and for `osascript` sends to go out.

### 4. Run

```bash
TESTUDO_USER_PHONE="+1XXXXXXXXXX" \
TESTUDO_API_URL="http://localhost:3000/api/imessage/inbound" \
npm start
```

Env vars:
- `TESTUDO_USER_PHONE` — phone (`+1XXXXXXXXXX`) or email of the student. Daemon only replies to this handle. Omit to respond to anyone (demo mode).
- `TESTUDO_API_URL` — the Next.js inbound route. Defaults to `http://localhost:3000/api/imessage/inbound`.
- `TESTUDO_POLL_MS` — poll interval. Default 2000.
- `TESTUDO_DEBUG=1` — verbose logging.

### 5. Test

From your iPhone, open iMessage and send a new message to your own Apple ID email (or to whatever Apple ID Messages.app on this Mac is signed into). Within ~2 seconds you should see:

```
[9:12:04 PM] ← gautamagarwal@startupshell.org: yo what's due this week
[9:12:06 PM] → gautamagarwal@startupshell.org: CMSC414 proj2 Friday 11:59, CMSC421 HW5 Mon. Start proj2 tonight — last two were late.
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `SQLITE_CANTOPEN` | Full Disk Access not granted, or Terminal not restarted. |
| First `osascript` fails | macOS prompts once for Automation permission. Click Allow. |
| Outbound shows green (SMS) on iPhone | Target handle isn't on iMessage. Use an email recipient that's an iCloud/Apple ID, not a non-iMessage phone number. |
| No reply | Check `/api/imessage/inbound` logs in the Next.js terminal. Confirm `ANTHROPIC_API_KEY` is set. |
| "Messages got an error" from osascript | Messages.app isn't running. Open it. |

## How it works

```
iPhone ──iMessage──► Apple ID ──► Messages.app (Mac) ──► chat.db
                                                            │
                                                      poll every 2s
                                                            │
                                                            ▼
                                                   POST /api/imessage/inbound
                                                            │
                                                      Claude + tools
                                                            │
                                                            ▼
                                                    { reply, turnId }
                                                            │
                                                            ▼
                                         osascript → Messages.app → iMessage → iPhone
```

Reads are read-only; the daemon never writes to `chat.db`. Sends go through AppleScript, which asks Messages.app to dispatch via the iMessage service — same path as if you typed in the Messages.app window.

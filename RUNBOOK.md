# Testudo — Event-Day Runbook (Apr 24, 2026)

**What:** UMD mascot as every student's personal assistant. Native iMessage + phone call, powered by Claude Opus 4.7 with tool calls.

**Submission track:** #2 Campus Intelligence & Equity (Connyct).

**Repo layout:**
- `app/` — Next.js 16 dashboard + brain + API routes
- `imessage-daemon/` — Node daemon: `chat.db` → HTTP → `osascript`
- `app/data/` — mock student data (schedule, assignments, resume, jobs, UMD resources, scholarships)

---

## 0. Pre-event (before 4:45 PM)

On your laptop (do this now at home or in the car):

```bash
brew install ngrok
# sign up at ngrok.com/signup, copy authtoken
ngrok config add-authtoken YOUR_NGROK_TOKEN
```

Quit Messages.app. Confirm it's signed into Apple ID `gautamagarwal@startupshell.org`.

Charge your iPhone. Find your USB-C cable.

---

## 1. At check-in (4:45–5:30 PM) — unlock the hard blockers

1. **Grab Claude credits + API key** from the welcome table.
2. **Full Disk Access for Terminal** — critical, takes 60s. System Settings → Privacy & Security → **Full Disk Access** → `+` → add `/Applications/Utilities/Terminal.app` (or iTerm). Toggle on. **Quit Terminal completely (⌘Q)**, reopen.
3. **Sign up for Vapi** via YC Startup Deals — https://vapi.ai. Grab API key from dashboard.
4. **Provision a Vapi phone number** — Vapi dashboard → Phone Numbers → Buy. Any US area code. ~$2/mo with credits. Write the number down.
5. Confirm Messages.app on your Mac is open and signed in as `gautamagarwal@startupshell.org`.
6. Open `~/windtunnel/anthropic-hackathon` in your editor.

---

## 2. At 5:30 (opening remarks) — warm up the app

**Terminal 1 — Next.js:**
```bash
cd ~/windtunnel/anthropic-hackathon/app
cp .env.local.example .env.local
```

Edit `.env.local`:
```
ANTHROPIC_API_KEY=sk-ant-YOUR_KEY
TESTUDO_MODEL=claude-opus-4-7
```

Start dev server:
```bash
npm run dev
```

Open `http://localhost:3000` — confirm the dashboard loads, header shows "Testudo" with channel pills, right panel shows your profile / schedule / deadlines.

**Terminal 2 — ngrok tunnel (you'll need the URL for Vapi):**
```bash
ngrok http 3000
```

Copy the `https://xxxxx.ngrok-free.app` URL.

**Sanity test** — use the web input on the dashboard: type `what's due this week`. Confirm you see a turn card appear with tool calls streaming in.

---

## 3. At 6:00 (hacking starts) — wire up the two live channels

### 3a. iMessage daemon (Terminal 3)

```bash
cd ~/windtunnel/anthropic-hackathon/imessage-daemon
TESTUDO_USER_PHONE="+1YOUR_PHONE" npm start
```

(If you want to respond to anyone during demo, omit `TESTUDO_USER_PHONE`.)

You should see `🐢 Testudo iMessage daemon running. Watching for new messages…`

**First-run gotcha:** when the daemon sends its first reply, macOS prompts "Terminal wants to control Messages" — click Allow. Do this once before the demo.

**Test it:** from your iPhone, start a new iMessage to `gautamagarwal@startupshell.org`. Send "hey". Within 2 seconds you should see a blue-bubble reply on your iPhone.

### 3b. Vapi voice + SMS

In Vapi dashboard:
1. **Assistants** → **Create Assistant**.
2. Name: `Testudo`
3. **First Message:** `Hey! Testudo here, your UMD assistant. What's up?`
4. **Model** → Provider: `Anthropic`, Model: `claude-sonnet-4-6` (fastest for voice), paste Anthropic key.
5. **System Prompt:** (leave short — the real system prompt is in our brain. Or for simpler setup, skip Vapi's built-in model and use Custom LLM URL.)
6. **Tools / Functions** — add these 6 with our webhook URL as handler. Easier alternative (and what we built): use **Server URL** on the assistant → `https://YOUR-NGROK.ngrok-free.app/api/vapi/webhook`. Vapi will POST transcripts/tool calls there; our handler does everything.
7. **Server URL** (assistant-level): `https://YOUR-NGROK.ngrok-free.app/api/vapi/webhook`.
8. **Attach phone number** → select the number you bought, assign the Testudo assistant.

**Test it:** call the Vapi number from your phone. You should hear the greeting, then say something like "what's due this week." Watch your dashboard light up.

---

## 4. The 4 demo prompts (rehearse each twice)

### Demo 1 — Assignments + nudge (iMessage)
**You text:** `yo what's due this week and what should i start first`
**Expected tool calls:** `get_assignments({timeframe:"this_week"})`
**Expected reply:** Lists CMSC414 proj2 (Fri), CMSC421 HW5 (Mon), CMSC422 midterm (Wed). Nudges to start proj2 tonight because of past lateness.

### Demo 2 — Career match (iMessage)
**You text:** `find me a summer intern role that actually fits me`
**Expected tool calls:** `get_resume`, `find_jobs`
**Expected reply:** 2 matches with 1-line "why it fits" each.

### Demo 3 — Mental-health routing (voice call, on speakerphone)
**You say:** `hey testudo, i'm stressed. where do i go for help?`
**Expected tool call:** `find_umd_resource({need:"stressed mental health"})`
**Expected reply:** CAPS (Shoemaker Building), free, walk-in crisis hours.

### Demo 4 — Memory (iMessage, *critical — proves it's agentic, not a chatbot*)
**You text:** `remember i'm gluten free`
**Expected tool call:** `remember({fact:"Student is gluten free."})`
**Expected reply:** "Got it — saved."
Dashboard sidebar's Memory tab **flashes** the new fact in.
**Then text:** `where should i grab food on campus later?`
→ Testudo factors in gluten-free context.

---

## 5. Judging (7:40–8:40) — the 90-second pitch

> **[0:00]** "As a UMD student, I had 10 portals — Testudo, ELMS, Handshake, Financial Aid, CAPS — and I still missed deadlines and never knew what help existed. So I built Testudo. Not an app you download. An iMessage conversation."
>
> **[0:15]** *Pull out phone, text Testudo on iMessage.* "What's due this week?" — *point at dashboard as tool calls stream in, reply hits the phone with a blue bubble.*
>
> **[0:40]** *Put phone on speaker, dial Vapi number.* "Testudo, I'm stressed — where do I go?" *Hear CAPS info spoken.*
>
> **[1:10]** "One shared brain — Claude Opus 4.7 with 7 tools — drives every surface: phone, SMS, iMessage, web. Student data, schedule, deadlines, resume, jobs, scholarships, and UMD resources. Testudo remembers you. *Point at the Memory tab lighting up.*
>
> **[1:30]** "Every UMD student could have this tomorrow. Zero apps to install."

---

## 6. Devpost submission checklist

- **Title:** Testudo — UMD Mascot as Personal Assistant on iMessage & Phone
- **Tagline:** Every student's personal assistant, delivered through the apps they already use.
- **Track:** #2 Campus Intelligence & Equity
- **Inspiration:** Being a UMD student and losing hours to navigating disconnected systems. iMessage is where students already live.
- **Built with:** Next.js 16, React 19, Tailwind v4, TypeScript, Claude Opus 4.7 (Anthropic), Vapi (phone + SMS), macOS AppleScript + SQLite bridge (iMessage), SSE streaming dashboard.
- **Challenges:** Bridging native macOS Messages.app to a web service without violating Apple's sandbox (solved: read `chat.db` via `better-sqlite3` + send via `osascript`). Unified brain across 3 surfaces with different latency/length profiles.
- **What's next:** Real Canvas/ELMS integration, Terpmail SSO per student, campus-wide deploy, group-chat Testudo.
- **Repo:** https://github.com/Gautamagarwal563/... (create and push during judging downtime)
- **Video:** 60s screen recording of iMessage demo + dashboard

---

## 7. Panic buttons

| Problem | Fix |
|---|---|
| ngrok URL changes on restart | Don't restart it. If you must, update the Vapi Server URL in the dashboard. |
| `chat.db` permission denied | Full Disk Access wasn't applied to the shell running Node. Quit Terminal fully, reopen. |
| Daemon's first reply silently fails | macOS Automation permission prompt got dismissed. Run `osascript -e 'tell application "Messages" to activate'` once, accept the prompt. |
| Vapi won't dial | Confirm the phone number is attached to the assistant AND the assistant has a Server URL set. |
| Claude API 429 | Switch `TESTUDO_MODEL=claude-haiku-4-5-20251001`, restart Next.js. |
| iMessage going green on iPhone | The recipient isn't on iMessage (phone number not registered). Use an email recipient instead — Apple IDs are always iMessage-eligible. |
| Dashboard won't stream | SSE stalled. Hard refresh browser. If still blank, `curl -N http://localhost:3000/api/events` should show a snapshot line. |
| Everything broken mid-demo | Fall back to web input on the dashboard — still shows tool calls live, still impressive. |

---

## 8. Checklist — what you (Gautam) need to hand me during setup

- [ ] `ANTHROPIC_API_KEY` — pasted into `app/.env.local`
- [ ] `VAPI_API_KEY` + assistant ID + phone number — configured in Vapi dashboard
- [ ] Your phone number (format `+1XXXXXXXXXX`) — for `TESTUDO_USER_PHONE` env var
- [ ] Full Disk Access granted to Terminal — Terminal quit and reopened
- [ ] ngrok authtoken installed — tunnel running
- [ ] Messages.app open + signed in as `gautamagarwal@startupshell.org`
- [ ] iPhone USB-C cable + QuickTime mirror working
- [ ] Your real class schedule (to replace mocks in `app/data/schedule.json`) — optional, mocks are plausible
- [ ] Your real resume (to replace mocks in `app/data/resume.json`) — optional

Last thing before you walk on stage: **put your phone on Do Not Disturb except for Testudo** — no random Slack notifications popping on screen.

Good luck. Go win.

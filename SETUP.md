# Anthropic × UMD Hackathon — Pre-Staged Kit

**Event:** Apr 24 2026 · IRB 0324 · Hacking 6:00–7:30 PM (90 min)

## What's pre-installed in `./app`

Next.js 16.2.4 · React 19 · Tailwind v4 · TypeScript · Turbopack.

**AI**
- `@anthropic-ai/sdk` — raw Anthropic SDK
- `ai` + `@ai-sdk/anthropic` + `@ai-sdk/react` — Vercel AI SDK v6
- `@assistant-ui/react` + `@assistant-ui/react-ai-sdk` — opt-in chat primitives

**UI**
- `shadcn/ui` — button, card, dialog, input, sonner, dropdown-menu, tabs, badge, skeleton, tooltip, textarea, separator, avatar, scroll-area, sheet
- `lucide-react` — icons
- `sonner` — toasts
- `next-themes` — dark/light
- `assistant-ui` components in `src/components/assistant-ui/` (thread, reasoning, attachment, markdown-text, tool-fallback)

**Motion / 3D / Shaders**
- `motion` — Motion (ex-Framer Motion) v12
- `@paper-design/shaders-react` — drop-in WebGL shaders (currently used in hero)
- `three` + `@react-three/fiber` + `@react-three/drei` — full R3F stack
- `@splinetool/react-spline` — one-line Spline 3D embeds

## First steps when you arrive

```bash
cd app
cp .env.local.example .env.local   # paste ANTHROPIC_API_KEY
npm run dev
```

Open `http://localhost:3000`. If the shader renders + you can chat → the whole stack works.

## Stack decision tree (after you see the tracks)

| Track vibe | Fork base | Extras to add |
|---|---|---|
| **Chat / agent product** | this repo as-is | `@ai-sdk/anthropic` tool calling |
| **Browser-driving agent** | clone `browser-use/web-ui` separately (Python+Gradio, ~10 min setup, Anthropic native) | iframe it under our shadcn landing |
| **Voice / realtime** | add `@openai/realtime-api-beta` or ElevenLabs via AI SDK | — |
| **Creative / generative visual** | keep this repo; lean on Spline + shaders | add `leva` for live tweaking |
| **Claude Code / skills meta-hack** | skip the Next app; write a skill under `.claude/skills/` | — |

## Killer component libs — install on demand

All of these install via `npx shadcn@latest add <url> --yes`:

- **Origin UI** — https://originui.com (400+ polished blocks) · `npx shadcn@latest add https://originui.com/r/comp-XXX.json`
- **Magic UI** — https://magicui.design · animated beam, meteors, shimmer button, globe, marquee, bento grid · `npx shadcn@latest add "https://magicui.design/r/animated-beam"`
- **Aceternity UI** — https://ui.aceternity.com · spotlight, background beams, 3D card, hero parallax, lamp · `npx shadcn@latest add https://ui.aceternity.com/registry/spotlight.json`
- **Motion Primitives** — https://motion-primitives.com · morphing dialog, text effect, tilt · `npx motion-primitives@latest add <name>`
- **React Bits** — https://reactbits.dev · aurora, orb, silk, liquid chrome, ballpit, splash cursor · `npx jsrepo add https://reactbits.dev/default/Backgrounds/Aurora`
- **cult/ui** — Family Button, Dynamic Island · `npx shadcn@latest add "https://cult-ui.com/r/..."`
- **tweakcn** — https://tweakcn.com — visual theme editor, paste output into `globals.css`

**Rule:** shadcn base + ONE flourish library. Mixing 4 looks like AI slop.

## 21st.dev + shadcn MCP (do this at check-in)

These make Claude Code generate + install components from a prompt. Huge velocity.

```bash
# 21st.dev Magic MCP — get key at https://21st.dev/magic
npx @21st-dev/cli@latest install claude --api-key=YOUR_21ST_KEY

# shadcn MCP (official) — browse the registry from Claude Code
claude mcp add shadcn -- npx -y shadcn@latest mcp
```

Then in Claude Code: `/ui hero with gradient and 3d orb` → generated + installed.

## Browser-driving agent track (if judges announce a "build a Claude agent" angle)

**Top pick: `browser-use/web-ui`** (Python, ~14k stars, Anthropic native, Gradio UI with live browser view).

```bash
git clone https://github.com/browser-use/web-ui
cd web-ui
uv pip install -r requirements.txt
playwright install
# .env:
#   LLM_PROVIDER=anthropic
#   ANTHROPIC_API_KEY=...
#   LLM_MODEL_NAME=claude-sonnet-4-6   # faster for live demo
python webui.py
```

TypeScript fallback: `browserbase/stagehand` (`npm i @browserbasehq/stagehand`) paired with Claude via `@ai-sdk/anthropic`.

## Anthropic models cheat sheet

- `claude-opus-4-7` — best reasoning, slower, ~$15/$75 per M tokens
- `claude-sonnet-4-6` — 90% of Opus, much faster — **use this for live demo**
- `claude-haiku-4-5-20251001` — cheapest, fast

Change in `src/app/api/chat/route.ts` → `anthropic("claude-sonnet-4-6")` if demo feels sluggish.

## What's already built

- `src/app/page.tsx` — hero with shader background + demo chat
- `src/components/hero-shader.tsx` — Paper Design MeshGradient
- `src/components/demo-chat.tsx` — useChat + streaming via AI SDK
- `src/app/api/chat/route.ts` — streamText → Anthropic
- `src/app/layout.tsx` — TooltipProvider + Sonner toaster + dark mode

## Dev tips during the hack

- **Demo model:** switch to `claude-sonnet-4-6` — feels 3× snappier on stage
- **API key burning out?** AI SDK has built-in retry, but pre-test with ~5 requests to avoid first-demo anxiety
- **Streaming "stalls"?** Almost always network — have a fallback static screenshot ready
- **Screen share:** Arc/Chrome, set zoom to 110%, hide bookmarks bar
- **Submission:** Devpost link drops at the event. You must be checked in AND submitted to be eligible.

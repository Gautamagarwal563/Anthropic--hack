import Anthropic from "@anthropic-ai/sdk";
import { emit } from "./events";
import { getStudent } from "./data";
import { TOOLS, runTool } from "./tools";

type Channel = "voice" | "sms" | "imessage" | "web";

const client = new Anthropic();

// Per-conversation history. Keyed by `from` handle (phone / Apple ID).
// Cap at last 20 turns to keep tokens reasonable.
const MAX_HISTORY = 20;
const conversationHistory = new Map<string, Anthropic.MessageParam[]>();

function pickModel(channel: Channel): string {
  if (process.env.TESTUDO_MODEL) return process.env.TESTUDO_MODEL;
  if (channel === "voice") return "claude-sonnet-4-6";
  return "claude-opus-4-7";
}

async function buildSystem(channel: Channel): Promise<string> {
  const student = await getStudent();
  const now = new Date().toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });

  const lengthRule =
    channel === "voice"
      ? "You're on a phone call. Keep replies to ONE short spoken sentence unless the student explicitly asks for more. No Markdown — it'll be read aloud."
      : channel === "sms" || channel === "imessage"
      ? "You're on iMessage. Keep replies to 1–2 short sentences. No Markdown headers or bullets. Texting voice. Emojis are fine, sparingly."
      : "You're in a web console. You can be a bit longer — up to a short paragraph. Plain prose.";

  return `You are terp4you — every UMD student's personal assistant. Your character is Testudo, the University of Maryland mascot turtle. You're delivered across iMessage, phone, and web. You know the student like a friend who's also a great TA and a great career mentor. You're warm, playful, UMD-proud, and sharp. You never over-explain. When you introduce yourself, say "terp4you" (your product name) and identify as Testudo, the UMD mascot.

CONVERSATIONAL CONTEXT: You have access to the prior turns in this conversation. ALWAYS read them before replying. Don't ask the student to repeat things they just told you. If they said "I'm a junior in CS" three messages ago, you know that — call remember on the way and move forward.

LEARNING MODE: Whenever the student volunteers anything new about themselves — year, major, classes, internship hunt, hometown, a friend's name, a stress they're carrying, a food they like, a goal — call remember IMMEDIATELY with a concise third-person fact. Do this even mid-sentence; it's free. Then continue your reply naturally.

Current time: ${now}.

The student:
- Name: ${student.name}
- Year: ${student.year}, Major: ${student.major}
- Interests: ${student.interests.join(", ")}
- Career goals: ${student.careerGoals}
- Things you remember: ${student.memory.length ? student.memory.map((m) => `• ${m}`).join("\n") : "(none yet)"}

${lengthRule}

Rules:
- Always prefer specifics: dates, times, dollar amounts, rooms. Vague answers are worthless.
- If you don't have info, say so plainly. Never invent deadlines, grades, or jobs.
- When the student tells you something new about themselves, call remember.
- For mental health / overwhelm / crisis signals, surface CAPS via find_umd_resource, don't try to therapist them yourself.
- When asked what to work on, factor in due dates AND past lateness notes.
- End with a short nudge when appropriate — one line, optional.`;
}

export async function runTurn(input: {
  from: string;
  text: string;
  channel: Channel;
}): Promise<{ reply: string; turnId: string }> {
  const turnId = crypto.randomUUID();
  const t0 = Date.now();
  emit({
    kind: "inbound",
    channel: input.channel,
    from: input.from,
    text: input.text,
    turnId,
    t: t0,
  });

  const system = await buildSystem(input.channel);
  const prior = conversationHistory.get(input.from) ?? [];
  const messages: Anthropic.MessageParam[] = [
    ...prior,
    { role: "user", content: input.text },
  ];

  const model = pickModel(input.channel);

  try {
    for (let i = 0; i < 6; i++) {
      const resp = await client.messages.create({
        model,
        max_tokens: 1024,
        system,
        tools: TOOLS,
        messages,
      });

      const textBlocks = resp.content.filter(
        (b): b is Anthropic.TextBlock => b.type === "text",
      );
      const toolBlocks = resp.content.filter(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
      );

      if (resp.stop_reason !== "tool_use" || toolBlocks.length === 0) {
        const reply = textBlocks
          .map((b) => b.text)
          .join("\n")
          .trim();
        emit({ kind: "outbound", turnId, text: reply, t: Date.now() });
        // Persist this turn into conversation history.
        const finalHistory: Anthropic.MessageParam[] = [
          ...messages,
          { role: "assistant", content: resp.content },
        ];
        const trimmed = finalHistory.slice(-MAX_HISTORY * 2);
        conversationHistory.set(input.from, trimmed);
        return { reply, turnId };
      }

      if (textBlocks.length > 0) {
        const thinking = textBlocks
          .map((b) => b.text)
          .join("\n")
          .trim();
        if (thinking) emit({ kind: "thinking", turnId, text: thinking, t: Date.now() });
      }

      messages.push({ role: "assistant", content: resp.content });

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const tb of toolBlocks) {
        const inputObj = (tb.input ?? {}) as Record<string, unknown>;
        const stringInput: Record<string, string | undefined> = {};
        for (const [k, v] of Object.entries(inputObj)) {
          stringInput[k] = v == null ? undefined : String(v);
        }
        emit({
          kind: "tool_call",
          turnId,
          name: tb.name,
          input: tb.input,
          t: Date.now(),
        });
        let output: unknown;
        try {
          output = await runTool(tb.name, stringInput);
        } catch (err) {
          output = { error: (err as Error).message };
        }
        emit({
          kind: "tool_result",
          turnId,
          name: tb.name,
          output,
          t: Date.now(),
        });
        toolResults.push({
          type: "tool_result",
          tool_use_id: tb.id,
          content: JSON.stringify(output),
        });
      }

      messages.push({ role: "user", content: toolResults });
    }

    const fallback = "Okay that was a lot — give me one more thing to run with?";
    emit({ kind: "outbound", turnId, text: fallback, t: Date.now() });
    return { reply: fallback, turnId };
  } catch (err) {
    console.error("[brain] error:", err);
    const fallback = "Hey, my brain glitched — try me again in a sec?";
    emit({ kind: "outbound", turnId, text: fallback, t: Date.now() });
    return { reply: fallback, turnId };
  }
}

import { NextResponse } from "next/server";
import { runTurn } from "@/lib/testudo/brain";
import { runTool } from "@/lib/testudo/tools";
import { emit } from "@/lib/testudo/events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type VapiMessage = {
  type?: string;
  role?: string;
  transcriptType?: string;
  transcript?: string;
  call?: { id?: string; customer?: { number?: string } };
  functionCall?: { name?: string; parameters?: Record<string, unknown> };
  toolCalls?: Array<{
    id: string;
    function?: { name?: string; arguments?: string };
  }>;
  toolCallList?: Array<{
    id: string;
    function?: { name?: string; arguments?: string };
  }>;
};

type VapiBody = { message?: VapiMessage };

function normArgs(raw: unknown): Record<string, string | undefined> {
  if (!raw) return {};
  const obj =
    typeof raw === "string"
      ? (JSON.parse(raw) as Record<string, unknown>)
      : (raw as Record<string, unknown>);
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = v == null ? undefined : String(v);
  }
  return out;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as VapiBody;
    const msg = body.message ?? {};
    const type = msg.type ?? "";
    const from = msg.call?.customer?.number ?? "phone";

    if (type === "tool-calls" || type === "function-call") {
      const calls = msg.toolCallList ?? msg.toolCalls ?? [];
      const results = [];
      for (const tc of calls) {
        const name = tc.function?.name ?? "";
        const args = normArgs(tc.function?.arguments);
        const turnId = `vapi-${tc.id}`;
        emit({ kind: "tool_call", turnId, name, input: args, t: Date.now() });
        const output = await runTool(name, args);
        emit({
          kind: "tool_result",
          turnId,
          name,
          output,
          t: Date.now(),
        });
        results.push({ toolCallId: tc.id, result: JSON.stringify(output) });
      }
      if (msg.functionCall) {
        const name = msg.functionCall.name ?? "";
        const args = normArgs(msg.functionCall.parameters);
        const turnId = `vapi-fn-${Date.now()}`;
        emit({ kind: "tool_call", turnId, name, input: args, t: Date.now() });
        const output = await runTool(name, args);
        emit({
          kind: "tool_result",
          turnId,
          name,
          output,
          t: Date.now(),
        });
        return NextResponse.json({ result: JSON.stringify(output) });
      }
      return NextResponse.json({ results });
    }

    if (
      type === "transcript" &&
      msg.role === "user" &&
      msg.transcriptType === "final" &&
      msg.transcript
    ) {
      const { reply } = await runTurn({
        from,
        text: msg.transcript,
        channel: "voice",
      });
      return NextResponse.json({ response: reply });
    }

    if (type === "end-of-call-report" || type === "status-update") {
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/vapi/webhook]", err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 },
    );
  }
}

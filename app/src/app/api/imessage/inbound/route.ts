import { NextResponse } from "next/server";
import { runTurn } from "@/lib/testudo/brain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { from?: string; text?: string };

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Body;
    if (!body.text) {
      return NextResponse.json({ error: "text required" }, { status: 400 });
    }
    const result = await runTurn({
      from: body.from ?? "unknown",
      text: body.text,
      channel: "imessage",
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/imessage/inbound]", err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 },
    );
  }
}

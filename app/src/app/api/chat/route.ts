import { anthropic } from "@ai-sdk/anthropic";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: anthropic("claude-opus-4-7"),
    system:
      "You are a sharp, helpful assistant built for a 90-minute hackathon demo. Be concise and witty.",
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}

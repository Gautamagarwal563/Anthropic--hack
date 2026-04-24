"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function DemoChat() {
  const { messages, sendMessage, status } = useChat();
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  return (
    <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-2xl backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between px-1">
        <span className="text-xs font-medium uppercase tracking-wider text-white/50">
          Claude · claude-opus-4-7
        </span>
        <span className="text-xs text-white/40">sanity check</span>
      </div>

      <div className="max-h-80 min-h-32 space-y-3 overflow-y-auto rounded-xl bg-black/40 p-4 text-sm">
        {messages.length === 0 ? (
          <p className="text-white/40">
            Ask anything — confirms the API key, the streaming pipeline, and the
            UI layer all work.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "text-white"
                  : "text-white/80"
              }
            >
              <span className="mr-2 text-xs uppercase tracking-wider text-white/40">
                {m.role === "user" ? "you" : "claude"}
              </span>
              {m.parts.map((part, i) =>
                part.type === "text" ? (
                  <span key={i} className="whitespace-pre-wrap">
                    {part.text}
                  </span>
                ) : null,
              )}
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || busy) return;
          sendMessage({ text: input });
          setInput("");
        }}
        className="mt-3 flex gap-2"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type to confirm the stack works…"
          className="flex-1 border-white/10 bg-white/5 text-white placeholder:text-white/30"
          disabled={busy}
        />
        <Button type="submit" disabled={busy || !input.trim()}>
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </Button>
      </form>
    </div>
  );
}

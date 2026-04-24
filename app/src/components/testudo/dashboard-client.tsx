"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTestudoEvents } from "./use-testudo-events";
import { ChannelBadge } from "./channel-badge";
import { TurnCard } from "./turn-card";
import { KnowledgePanel } from "./knowledge-panel";
import type { Assignment, ClassMeeting, Student } from "@/lib/testudo/data";

type ResumeLite = {
  headline?: string;
  skills?: string[];
};

type Channel = "voice" | "sms" | "imessage" | "web";

export function DashboardClient({
  student,
  schedule,
  assignments,
  resume,
}: {
  student: Student;
  schedule: { semester: string; classes: ClassMeeting[] };
  assignments: { assignments: Assignment[] };
  resume: ResumeLite;
}) {
  const { turns, remembered, latestByChannel, connected } = useTestudoEvents();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const now = Date.now();
  const isActive = (ch: Channel) => {
    const t = latestByChannel[ch];
    return t != null && now - t < 15000;
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "web-demo",
          text: input,
          channel: "web",
        }),
      });
      setInput("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-7xl grid-cols-1 gap-4 p-4 lg:grid-cols-[1fr_380px]">
      <div className="flex min-h-0 flex-col gap-4">
        <header className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 backdrop-blur-xl">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/30 to-rose-500/20 text-2xl ring-1 ring-inset ring-white/10">
            🐢
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-white">terp4you</h1>
              <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/70">
                UMD × Anthropic · Live
              </span>
            </div>
            <div className="text-xs text-white/50">
              every student's personal assistant, on iMessage and phone
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ChannelBadge channel="voice" pulse={isActive("voice")} />
            <ChannelBadge channel="sms" pulse={isActive("sms")} />
            <ChannelBadge channel="imessage" pulse={isActive("imessage")} />
            <ChannelBadge channel="web" pulse={isActive("web")} />
            <div
              className={`ml-2 text-[10px] uppercase tracking-wider ${
                connected ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {connected ? "● live" : "○ offline"}
            </div>
          </div>
        </header>

        <form
          onSubmit={submit}
          className="flex gap-2 rounded-2xl border border-white/10 bg-white/[0.02] p-2 backdrop-blur-xl"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Try it: &quot;what's due this week and what should I start first&quot;"
            className="flex-1 border-0 bg-transparent text-white placeholder:text-white/30 focus-visible:ring-0"
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !input.trim()}>
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </form>

        <div className="flex-1 overflow-y-auto">
          <div className="space-y-3 pb-4">
            <AnimatePresence initial={false}>
              {turns.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-2xl border border-dashed border-white/10 bg-white/[0.01] p-10 text-center"
                >
                  <div className="text-2xl mb-2">🐢</div>
                  <div className="text-sm font-medium text-white/80">
                    Waiting for the first message…
                  </div>
                  <div className="mt-1 text-xs text-white/50">
                    Text terp4you on iMessage, call the Vapi number, or use the
                    input above.
                  </div>
                </motion.div>
              ) : (
                turns.map((t) => <TurnCard key={t.turnId} turn={t} />)
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="min-h-0">
        <KnowledgePanel
          student={student}
          schedule={schedule}
          assignments={assignments}
          resume={resume}
          remembered={remembered}
        />
      </div>
    </div>
  );
}

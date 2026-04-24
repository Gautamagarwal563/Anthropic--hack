"use client";

import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { ChannelBadge } from "./channel-badge";
import { ToolChip } from "./tool-chip";
import type { Turn } from "./types";

function timeStr(t: number) {
  return new Date(t).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function TurnCard({ turn }: { turn: Turn }) {
  const latency =
    turn.outboundT != null ? `${turn.outboundT - turn.inboundT}ms` : "…";
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 shadow-2xl shadow-black/40 backdrop-blur-xl"
    >
      <header className="mb-3 flex items-center gap-2 text-xs text-white/50">
        <ChannelBadge channel={turn.channel} pulse={!turn.outboundText} />
        <span className="truncate font-mono text-white/40">{turn.from}</span>
        <span className="ml-auto tabular-nums">
          {timeStr(turn.inboundT)} · {latency}
        </span>
      </header>

      <div className="mb-3">
        <div className="text-[11px] uppercase tracking-wider text-white/40">
          student
        </div>
        <div className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-white">
          {turn.inboundText}
        </div>
      </div>

      {turn.toolCalls.length > 0 && (
        <div className="mb-3 space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-white/40">
            tools · {turn.toolCalls.length}
          </div>
          {turn.toolCalls.map((tc, i) => (
            <ToolChip
              key={`${turn.turnId}-${i}`}
              name={tc.name}
              input={tc.input}
              output={tc.output}
              pending={tc.output === undefined}
            />
          ))}
        </div>
      )}

      <div>
        <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-wider text-white/40">
          <span>testudo</span>
          {!turn.outboundText && (
            <Loader2 className="size-3 animate-spin text-white/40" />
          )}
        </div>
        {turn.outboundText ? (
          <div className="rounded-xl bg-gradient-to-br from-sky-500/20 to-violet-500/10 p-3 text-[15px] leading-relaxed text-white/95 ring-1 ring-inset ring-white/10">
            {turn.outboundText}
          </div>
        ) : (
          <div className="h-10 animate-pulse rounded-xl bg-white/[0.04]" />
        )}
      </div>
    </motion.article>
  );
}

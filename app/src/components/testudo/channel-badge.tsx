"use client";

import { cn } from "@/lib/utils";
import { Phone, MessageCircle, Smartphone, Globe } from "lucide-react";
import type { Channel } from "./types";

const META: Record<
  Channel,
  { label: string; Icon: typeof Phone; className: string }
> = {
  voice: {
    label: "Voice",
    Icon: Phone,
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
  sms: {
    label: "SMS",
    Icon: MessageCircle,
    className: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  },
  imessage: {
    label: "iMessage",
    Icon: Smartphone,
    className: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  },
  web: {
    label: "Web",
    Icon: Globe,
    className: "bg-violet-500/15 text-violet-300 border-violet-400/30",
  },
};

export function ChannelBadge({
  channel,
  pulse,
  compact,
}: {
  channel: Channel;
  pulse?: boolean;
  compact?: boolean;
}) {
  const m = META[channel];
  const Icon = m.Icon;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur",
        m.className,
      )}
    >
      <span className="relative flex size-1.5">
        <span
          className={cn(
            "absolute inline-flex h-full w-full rounded-full opacity-75",
            pulse && "animate-ping",
            "bg-current",
          )}
        />
        <span className="relative inline-flex size-1.5 rounded-full bg-current" />
      </span>
      <Icon className="size-3" strokeWidth={2.25} />
      {!compact && m.label}
    </div>
  );
}

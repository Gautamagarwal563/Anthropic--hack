"use client";

import { useEffect, useRef, useState } from "react";
import type { Channel, TestudoEvent, Turn } from "./types";

type Snapshot = { kind: "snapshot"; events: TestudoEvent[] };
type Incoming = Snapshot | TestudoEvent;

export type TestudoState = {
  turns: Turn[];
  remembered: string[];
  latestByChannel: Partial<Record<Channel, number>>;
  connected: boolean;
};

function applyEvent(turns: Map<string, Turn>, e: TestudoEvent): void {
  if (e.kind === "inbound") {
    turns.set(e.turnId, {
      turnId: e.turnId,
      channel: e.channel,
      from: e.from,
      inboundText: e.text,
      inboundT: e.t,
      toolCalls: [],
      thinking: [],
    });
    return;
  }
  const t = turns.get(e.turnId);
  if (!t) return;
  if (e.kind === "tool_call") {
    t.toolCalls.push({ name: e.name, input: e.input, callT: e.t });
  } else if (e.kind === "tool_result") {
    // Match the most recent call by name without a result yet.
    for (let i = t.toolCalls.length - 1; i >= 0; i--) {
      if (t.toolCalls[i].name === e.name && t.toolCalls[i].resultT == null) {
        t.toolCalls[i].output = e.output;
        t.toolCalls[i].resultT = e.t;
        break;
      }
    }
  } else if (e.kind === "thinking") {
    t.thinking.push(e.text);
  } else if (e.kind === "outbound") {
    t.outboundText = e.text;
    t.outboundT = e.t;
  }
}

function extractRemembered(events: TestudoEvent[]): string[] {
  const out: string[] = [];
  for (const e of events) {
    if (e.kind === "tool_call" && e.name === "remember") {
      const inp = (e.input ?? {}) as { fact?: string };
      if (inp.fact) out.push(inp.fact);
    }
  }
  return out;
}

export function useTestudoEvents(): TestudoState {
  const [state, setState] = useState<TestudoState>({
    turns: [],
    remembered: [],
    latestByChannel: {},
    connected: false,
  });
  const turnsRef = useRef<Map<string, Turn>>(new Map());
  const rememberedRef = useRef<string[]>([]);
  const latestRef = useRef<Partial<Record<Channel, number>>>({});

  useEffect(() => {
    const src = new EventSource("/api/events");

    const flush = () => {
      const arr = Array.from(turnsRef.current.values()).sort(
        (a, b) => b.inboundT - a.inboundT,
      );
      setState({
        turns: arr,
        remembered: [...rememberedRef.current],
        latestByChannel: { ...latestRef.current },
        connected: true,
      });
    };

    src.onopen = () => flush();

    src.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data) as Incoming;
        if ("kind" in data && data.kind === "snapshot") {
          turnsRef.current = new Map();
          for (const e of data.events) applyEvent(turnsRef.current, e);
          rememberedRef.current = extractRemembered(data.events);
          latestRef.current = {};
          for (const e of data.events) {
            if (e.kind === "inbound") latestRef.current[e.channel] = e.t;
          }
        } else {
          const e = data as TestudoEvent;
          applyEvent(turnsRef.current, e);
          if (e.kind === "inbound") latestRef.current[e.channel] = e.t;
          if (e.kind === "tool_call" && e.name === "remember") {
            const inp = (e.input ?? {}) as { fact?: string };
            if (inp.fact) rememberedRef.current.push(inp.fact);
          }
        }
        flush();
      } catch {
        // bad frame
      }
    };

    src.onerror = () => {
      setState((s) => ({ ...s, connected: false }));
    };

    return () => {
      src.close();
    };
  }, []);

  return state;
}

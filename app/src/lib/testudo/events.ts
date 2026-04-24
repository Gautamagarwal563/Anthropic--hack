export type TestudoEvent =
  | {
      kind: "inbound";
      channel: "voice" | "sms" | "imessage" | "web";
      from: string;
      text: string;
      turnId: string;
      t: number;
    }
  | {
      kind: "tool_call";
      turnId: string;
      name: string;
      input: unknown;
      t: number;
    }
  | {
      kind: "tool_result";
      turnId: string;
      name: string;
      output: unknown;
      t: number;
    }
  | { kind: "outbound"; turnId: string; text: string; t: number }
  | { kind: "thinking"; turnId: string; text: string; t: number };

type Listener = (e: TestudoEvent) => void;

const globalKey = "__testudoBus" as const;
type Bus = { listeners: Set<Listener>; buffer: TestudoEvent[] };

function bus(): Bus {
  const g = globalThis as unknown as Record<string, Bus | undefined>;
  if (!g[globalKey]) {
    g[globalKey] = { listeners: new Set(), buffer: [] };
  }
  return g[globalKey]!;
}

const MAX_BUFFER = 500;

export function emit(e: TestudoEvent): void {
  const b = bus();
  b.buffer.push(e);
  if (b.buffer.length > MAX_BUFFER) b.buffer.splice(0, b.buffer.length - MAX_BUFFER);
  for (const fn of b.listeners) {
    try {
      fn(e);
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribe(fn: Listener): () => void {
  const b = bus();
  b.listeners.add(fn);
  return () => {
    b.listeners.delete(fn);
  };
}

export function getRecent(limit = 200): TestudoEvent[] {
  const b = bus();
  return b.buffer.slice(-limit);
}

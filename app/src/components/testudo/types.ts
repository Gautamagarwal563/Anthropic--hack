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

export type Turn = {
  turnId: string;
  channel: "voice" | "sms" | "imessage" | "web";
  from: string;
  inboundText: string;
  inboundT: number;
  toolCalls: Array<{
    name: string;
    input: unknown;
    output?: unknown;
    callT: number;
    resultT?: number;
  }>;
  thinking: string[];
  outboundText?: string;
  outboundT?: number;
};

export type Channel = "voice" | "sms" | "imessage" | "web";

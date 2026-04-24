"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Calendar,
  BookOpen,
  FileText,
  Briefcase,
  MapPin,
  Award,
  Brain,
  Wrench,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TOOL_META: Record<string, { Icon: typeof Calendar; label: string }> = {
  get_schedule: { Icon: Calendar, label: "Schedule" },
  get_assignments: { Icon: BookOpen, label: "Assignments" },
  get_resume: { Icon: FileText, label: "Resume" },
  find_jobs: { Icon: Briefcase, label: "Jobs" },
  find_umd_resource: { Icon: MapPin, label: "UMD Resource" },
  find_scholarships: { Icon: Award, label: "Scholarships" },
  remember: { Icon: Brain, label: "Remember" },
};

export function ToolChip({
  name,
  input,
  output,
  pending,
}: {
  name: string;
  input: unknown;
  output?: unknown;
  pending?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const meta = TOOL_META[name] ?? { Icon: Wrench, label: name };
  const Icon = meta.Icon;
  const inputSummary = summarize(input);
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="rounded-lg border border-white/10 bg-white/[0.03] text-[13px]"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left"
      >
        <Icon className="size-3.5 text-white/60" strokeWidth={2.25} />
        <span className="font-medium text-white/85">{meta.label}</span>
        {inputSummary && (
          <span className="truncate text-white/50">{inputSummary}</span>
        )}
        <div className="ml-auto flex items-center gap-1.5 text-white/40">
          {pending ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <ChevronDown
              className={cn(
                "size-3 transition-transform",
                open && "rotate-180",
              )}
            />
          )}
        </div>
      </button>
      {open && (
        <div className="border-t border-white/5 px-3 py-2 text-[12px]">
          <div className="mb-1 text-white/40">input</div>
          <pre className="mb-2 overflow-x-auto whitespace-pre-wrap rounded bg-black/40 p-2 text-white/80">
            {JSON.stringify(input, null, 2)}
          </pre>
          {output !== undefined && (
            <>
              <div className="mb-1 text-white/40">output</div>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-black/40 p-2 text-white/80 max-h-48">
                {JSON.stringify(output, null, 2)}
              </pre>
            </>
          )}
        </div>
      )}
    </motion.div>
  );
}

function summarize(input: unknown): string {
  if (!input || typeof input !== "object") return "";
  const o = input as Record<string, unknown>;
  const parts: string[] = [];
  for (const [k, v] of Object.entries(o)) {
    if (v == null || v === "") continue;
    const str = typeof v === "string" ? v : JSON.stringify(v);
    parts.push(`${k}=${str.length > 40 ? str.slice(0, 37) + "…" : str}`);
  }
  return parts.join(" · ");
}

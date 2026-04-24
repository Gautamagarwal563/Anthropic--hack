"use client";

import { motion, AnimatePresence } from "motion/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Brain, Calendar, BookOpen, User, Sparkles } from "lucide-react";
import type { Assignment, ClassMeeting, Student } from "@/lib/testudo/data";

type ResumeLite = {
  headline?: string;
  skills?: string[];
  experience?: Array<{ title: string; org: string; dates: string }>;
};

function timeUntil(iso: string) {
  const d = new Date(iso).getTime();
  const now = Date.now();
  const diff = d - now;
  if (diff < 0) return { label: "past due", tone: "text-rose-400" };
  const h = Math.round(diff / 3600000);
  if (h < 24)
    return { label: `${h}h`, tone: "text-rose-300" };
  const days = Math.round(h / 24);
  if (days < 3) return { label: `${days}d`, tone: "text-amber-300" };
  return { label: `${days}d`, tone: "text-emerald-300" };
}

export function KnowledgePanel({
  student,
  schedule,
  assignments,
  resume,
  remembered,
}: {
  student: Student;
  schedule: { semester: string; classes: ClassMeeting[] };
  assignments: { assignments: Assignment[] };
  resume: ResumeLite;
  remembered: string[];
}) {
  const sortedAssignments = [...assignments.assignments].sort(
    (a, b) => +new Date(a.dueISO) - +new Date(b.dueISO),
  );
  const memory = [...student.memory, ...remembered];

  return (
    <aside className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-xl">
      <div className="border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="size-4 text-amber-300" />
          What terp4you knows
        </div>
        <div className="mt-0.5 text-xs text-white/40">
          context injected into every turn
        </div>
      </div>

      <Tabs defaultValue="profile" className="flex flex-1 flex-col overflow-hidden">
        <TabsList className="mx-4 mt-3 grid grid-cols-4 bg-white/[0.04]">
          <TabsTrigger value="profile">
            <User className="size-3.5" />
          </TabsTrigger>
          <TabsTrigger value="due">
            <BookOpen className="size-3.5" />
          </TabsTrigger>
          <TabsTrigger value="schedule">
            <Calendar className="size-3.5" />
          </TabsTrigger>
          <TabsTrigger value="memory">
            <Brain className="size-3.5" />
          </TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1 px-4 pb-4">
          <TabsContent value="profile" className="mt-3 space-y-3 text-sm">
            <Row k="Name" v={student.name} />
            <Row k="Year" v={`${student.year}, ${student.major}`} />
            <Row
              k="Interests"
              v={student.interests.join(" · ")}
            />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-white/40">
                Career
              </div>
              <div className="mt-1 text-white/85">{student.careerGoals}</div>
            </div>
            {resume?.headline && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-white/40">
                  Resume headline
                </div>
                <div className="mt-1 text-white/85">{resume.headline}</div>
              </div>
            )}
            {resume?.skills && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-white/40">
                  Skills
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {resume.skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/80"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="due" className="mt-3 space-y-2 text-sm">
            {sortedAssignments.map((a) => {
              const t = timeUntil(a.dueISO);
              return (
                <div
                  key={a.course + a.title}
                  className="rounded-lg border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-white/50">{a.course}</div>
                      <div className="text-[14px] text-white">{a.title}</div>
                    </div>
                    <span className={`text-xs font-semibold tabular-nums ${t.tone}`}>
                      {t.label}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-white/50">
                    {a.dueHuman} · est {a.estHours}h
                  </div>
                  {a.notes && (
                    <div className="mt-1 text-[11px] italic text-amber-300/80">
                      {a.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </TabsContent>

          <TabsContent value="schedule" className="mt-3 space-y-2 text-sm">
            <div className="text-[11px] uppercase tracking-wider text-white/40">
              {schedule.semester}
            </div>
            {schedule.classes.map((c) => (
              <div
                key={c.code}
                className="rounded-lg border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="flex items-baseline justify-between">
                  <div className="text-[14px] text-white">{c.code}</div>
                  <div className="text-[11px] text-white/50">
                    {c.days.join(" ")}
                  </div>
                </div>
                <div className="text-[12px] text-white/70">{c.name}</div>
                <div className="mt-0.5 text-[11px] text-white/50">
                  {c.time} · {c.room} · {c.professor}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="memory" className="mt-3 space-y-2 text-sm">
            <AnimatePresence initial={false}>
              {memory.length === 0 && (
                <div className="text-white/40 italic">
                  terp4you hasn't learned anything about you yet.
                </div>
              )}
              {memory.map((m, i) => (
                <motion.div
                  key={`${i}-${m}`}
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="rounded-lg border border-amber-400/20 bg-amber-500/5 px-3 py-2 text-[13px] text-amber-100/90"
                >
                  {m}
                </motion.div>
              ))}
            </AnimatePresence>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </aside>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-white/40">
        {k}
      </div>
      <div className="mt-0.5 text-white/85">{v}</div>
    </div>
  );
}

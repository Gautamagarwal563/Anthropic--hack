"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  Loader2,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Lock,
  Phone,
  MessageCircle,
  Globe,
  Zap,
  Shield,
  TrendingUp,
  Command,
} from "lucide-react";
import type { Student } from "@/lib/testudo/data";

const VAPI_NUMBER = "+1 (443) 441-0081";
const VAPI_NUMBER_RAW = "+14434410081";
const IMESSAGE_HANDLE = "gagarwal2002@gmail.com";

type Provider = {
  id: string;
  name: string;
  blurb: string;
  logo: string;
  hue: string;
  ingests: string[];
  sample: { label: string; value: string }[];
  span?: 1 | 2;
};

const PROVIDERS: Provider[] = [
  {
    id: "elms",
    name: "Canvas / ELMS",
    blurb: "Every class. Every assignment. Every grade.",
    logo: "🎓",
    hue: "#ef4444",
    ingests: ["courses", "syllabi", "assignments", "grades", "rubrics", "announcements"],
    sample: [
      { label: "Active courses", value: "4 — CMSC414, 421, 422, BMGT350" },
      { label: "Open assignments", value: "7 (earliest Fri 11:59 PM)" },
      { label: "Avg score this term", value: "89.4 / 100" },
      { label: "Late submissions YTD", value: "2 of 14" },
    ],
  },
  {
    id: "testudo",
    name: "Testudo SIS",
    blurb: "Registration, holds, degree audit, transcripts.",
    logo: "🐢",
    hue: "#f59e0b",
    ingests: ["registration", "holds", "degree audit", "transcript", "advising"],
    sample: [
      { label: "Registration window", value: "Apr 28 · 8:00 AM (priority)" },
      { label: "Holds", value: "0 — clear to register" },
      { label: "Credits to graduate", value: "27 of 120" },
      { label: "Major GPA", value: "3.81" },
    ],
  },
  {
    id: "gmail",
    name: "Gmail · terpmail",
    blurb: "Triage email. Surface what actually matters.",
    logo: "📬",
    hue: "#dc2626",
    ingests: ["unread", "professor threads", "deadlines", "recruiters", "newsletters"],
    sample: [
      { label: "Unread", value: "47 — 3 urgent, 12 FYI" },
      { label: "From professors today", value: "2 (Hicks, Plane)" },
      { label: "Recruiter pings this week", value: "5 — Capital One, Bloomberg, Stripe…" },
      { label: "Auto-archived this week", value: "118" },
    ],
  },
  {
    id: "calendar",
    name: "Google Calendar",
    blurb: "Office hours, study blocks, club meetings.",
    logo: "📅",
    hue: "#3b82f6",
    ingests: ["events", "office hours", "exams", "free blocks", "travel time"],
    sample: [
      { label: "This week", value: "23 events · 11h free" },
      { label: "Next exam", value: "CMSC422 — Wed 5 PM, IRB 0324" },
      { label: "Office hours today", value: "Hicks 2–4 PM (IRB 4101)" },
      { label: "Best deep-work slot", value: "Tue 1–4 PM" },
    ],
  },
  {
    id: "handshake",
    name: "Handshake",
    blurb: "Internships matched to your resume.",
    logo: "💼",
    hue: "#10b981",
    ingests: ["resume", "applications", "saved", "career fairs", "DMs"],
    sample: [
      { label: "Matched internships", value: "31 — 2 new today" },
      { label: "Applications in flight", value: "8" },
      { label: "Top match", value: "Capital One — SWE Intern, Summer 2027" },
      { label: "Conversion to interview", value: "37%" },
    ],
  },
  {
    id: "starfish",
    name: "Starfish · Advising",
    blurb: "Your advisor, kudos, flags, appointments.",
    logo: "⭐",
    hue: "#8b5cf6",
    ingests: ["advisor", "appointments", "flags", "kudos", "tutoring"],
    sample: [
      { label: "Advisor", value: "Dr. Larisa Ortiz · Iribe 4116" },
      { label: "Open flag", value: "CMSC421 attendance — 2 missed" },
      { label: "Kudos this term", value: "2 from Plane (BMGT350)" },
      { label: "Next appt slot", value: "Fri 1:30 PM (15 min)" },
    ],
  },
  {
    id: "shop",
    name: "ShopUMD · Bursar",
    blurb: "Tuition, dining $, parking, balance.",
    logo: "💳",
    hue: "#eab308",
    ingests: ["balance", "dining $", "Terrapin Express", "parking", "fees"],
    sample: [
      { label: "Term balance", value: "$0.00 (paid in full)" },
      { label: "Dining $ left", value: "$184.20 of $1,250" },
      { label: "Terrapin Express", value: "$22.40" },
      { label: "Parking permit", value: "Lot 11b · valid through May" },
    ],
  },
  {
    id: "spotify",
    name: "Spotify",
    blurb: "Vibe-aware study playlists.",
    logo: "🎧",
    hue: "#22c55e",
    ingests: ["recent tracks", "top genres", "study mixes", "BPM"],
    sample: [
      { label: "Top genre this month", value: "Lo-fi hip hop · 47%" },
      { label: "Most-played study set", value: "deep focus · 14h 22m" },
      { label: "Avg BPM during work", value: "72 (steady)" },
    ],
  },
  {
    id: "venmo",
    name: "Venmo",
    blurb: "Splits with roommates, food spend, money owed.",
    logo: "💸",
    hue: "#0ea5e9",
    ingests: ["transactions", "splitmates", "food spend", "subscriptions"],
    sample: [
      { label: "Owed to you", value: "$74 (Aakash, Mira, Tee)" },
      { label: "Food spend / mo", value: "$310 (↑ 18% vs last)" },
      { label: "Top splitmate", value: "Aakash · 14 splits" },
    ],
  },
  {
    id: "health",
    name: "Apple Health",
    blurb: "Sleep, stress, steps — Testudo nudges accordingly.",
    logo: "❤️",
    hue: "#ec4899",
    ingests: ["sleep", "steps", "HRV", "mindful minutes"],
    sample: [
      { label: "Avg sleep this week", value: "5h 47m  ⚠ low" },
      { label: "Steps today", value: "3,210 of 8,000" },
      { label: "HRV", value: "31 ms · ↓ 22% vs baseline" },
    ],
  },
  {
    id: "github",
    name: "GitHub",
    blurb: "Coursework repos, side projects, contribution streak.",
    logo: "🐙",
    hue: "#64748b",
    ingests: ["repos", "commits", "languages", "streak", "PRs"],
    sample: [
      { label: "Active repos", value: "11 (4 academic, 7 personal)" },
      { label: "Commits last 7d", value: "37 · TypeScript · Python · Rust" },
      { label: "Streak", value: "61 days" },
    ],
  },
  {
    id: "buildings",
    name: "Campus Buildings",
    blurb: "Live hours, room locations, accessibility, study-spot vibe.",
    logo: "🏛️",
    hue: "#f97316",
    ingests: ["hours", "rooms", "lobbies", "accessibility", "wifi"],
    sample: [
      { label: "Iribe (CS)", value: "Open · Fri until 11 PM · 4101 = Hicks office" },
      { label: "McKeldin Library", value: "Open 24/5 · 6th floor quiet" },
      { label: "Stamp Union", value: "Food court open until 9 PM" },
      { label: "Shoemaker (CAPS)", value: "Walk-in crisis 9–4 · ground floor" },
    ],
  },
];

const KNOWS: { label: string; value: string; source: string; unlockAt: number; trend?: "up" | "down" | "flat"; span?: 1 | 2 }[] = [
  { label: "Year + Major", value: "Junior · CS + Marketing minor", source: "Testudo SIS", unlockAt: 1 },
  { label: "GPA", value: "3.71 cumulative · 3.81 major", source: "ELMS + Testudo", unlockAt: 2, trend: "up" },
  { label: "Hardest deadline", value: "CMSC414 proj2 — Fri 11:59 PM", source: "ELMS", unlockAt: 1, span: 2 },
  { label: "Late-submission risk", value: "2 of last 4 CS projects late", source: "ELMS", unlockAt: 2, trend: "down" },
  { label: "Top recruiter interest", value: "Capital One · Bloomberg · Stripe", source: "Handshake + Gmail", unlockAt: 3, span: 2 },
  { label: "Sleep last 7d", value: "5h 47m avg · ↓ 27%", source: "Apple Health", unlockAt: 5, trend: "down" },
  { label: "Free study windows", value: "Tue 2–4 · Wed 6–9", source: "Calendar", unlockAt: 4 },
  { label: "Money state", value: "$184 dining · $74 owed by friends", source: "ShopUMD + Venmo", unlockAt: 4 },
  { label: "Advisor + flag", value: "Dr. Ortiz · CMSC421 attendance", source: "Starfish", unlockAt: 3 },
  { label: "Code velocity", value: "37 commits / 7d · 61-day streak", source: "GitHub", unlockAt: 6, trend: "up" },
  { label: "Best office hours next 24h", value: "Hicks 2–4 PM · IRB 4101", source: "Calendar + Buildings", unlockAt: 7 },
  { label: "Mood × workload signal", value: "Stress climbing — recommend CAPS walk-in", source: "Health + ELMS", unlockAt: 8, span: 2 },
];

type Status = "idle" | "connecting" | "connected";

function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 90, damping: 18 });
  const display = useTransform(spring, (v) => Math.round(v).toString());
  useEffect(() => { mv.set(value); }, [value, mv]);
  return <motion.span>{display}</motion.span>;
}

function SpotlightCard({ children, hue }: { children: React.ReactNode; hue: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: -200, y: -200 });
  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        setCoords({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onMouseLeave={() => setCoords({ x: -200, y: -200 })}
      className="group relative h-full"
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(280px circle at ${coords.x}px ${coords.y}px, ${hue}26, transparent 70%)`,
        }}
      />
      {children}
    </div>
  );
}

export function ConnectClient({ student }: { student: Student }) {
  const [status, setStatus] = useState<Record<string, Status>>(() =>
    Object.fromEntries(PROVIDERS.map((p) => [p.id, "idle"])),
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const connectedCount = useMemo(
    () => Object.values(status).filter((s) => s === "connected").length,
    [status],
  );

  const connect = async (id: string) => {
    setStatus((s) => ({ ...s, [id]: "connecting" }));
    setOpenId(id);
    await new Promise((r) => setTimeout(r, 700 + Math.random() * 600));
    setStatus((s) => ({ ...s, [id]: "connected" }));
  };

  const connectAll = async () => {
    for (const p of PROVIDERS) {
      if (status[p.id] !== "connected") {
        setStatus((s) => ({ ...s, [p.id]: "connecting" }));
        await new Promise((r) => setTimeout(r, 150));
        setStatus((s) => ({ ...s, [p.id]: "connected" }));
      }
    }
  };

  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#08080b] text-foreground">
      {/* AURORA */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <motion.div
          className="absolute -left-40 top-0 h-[680px] w-[680px] rounded-full bg-amber-500/25 blur-[140px]"
          animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-40 top-32 h-[560px] w-[560px] rounded-full bg-rose-500/20 blur-[140px]"
          animate={{ x: [0, -30, 0], y: [0, 40, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute left-1/2 top-[760px] h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-violet-500/15 blur-[140px]"
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />
      </div>

      {/* NAV */}
      <nav className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#08080b]/70 backdrop-blur-2xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-300/40 via-rose-400/40 to-violet-500/40 text-lg ring-1 ring-white/20">
              🐢
            </span>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold tracking-tight">terp4you</div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-foreground/40">
                every UMD student's assistant
              </div>
            </div>
          </Link>
          <div className="hidden items-center gap-1 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/10 md:flex">
            <NavLink href="/" label="Dashboard" />
            <NavLink href="/connect" label="Connect" active />
            <NavLink href="#channels" label="Channels" />
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`tel:${VAPI_NUMBER_RAW}`}
              className="group hidden items-center gap-2 rounded-full bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/20 md:inline-flex"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {VAPI_NUMBER}
            </a>
            <a
              href={`sms:${VAPI_NUMBER_RAW}`}
              className="hidden items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1.5 text-xs text-foreground/70 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-foreground md:inline-flex"
            >
              <Command className="h-3 w-3" />
              <span>K to text</span>
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative mx-auto w-full max-w-7xl px-6 pt-20 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/[0.04] px-3 py-1.5 text-xs text-foreground/70 ring-1 ring-white/10">
            <Sparkles className="h-3 w-3 text-amber-300" />
            Onboarding · {student.name}
            <span className="text-foreground/30">·</span>
            <span className="text-foreground/40">{time}</span>
          </div>
          <h1 className="text-balance bg-gradient-to-br from-white via-white to-white/40 bg-clip-text text-[64px] font-semibold leading-[0.95] tracking-[-0.04em] text-transparent md:text-[96px]">
            Connect everything.
          </h1>
          <h1 className="text-balance bg-gradient-to-br from-amber-200 via-rose-300 to-violet-300 bg-clip-text text-[64px] font-semibold leading-[0.95] tracking-[-0.04em] text-transparent md:text-[96px]">
            terp4you knows you.
          </h1>
          <p className="mt-7 max-w-xl text-base text-foreground/60 md:text-lg">
            One tap each. Read-only, revocable, on-device. The more you connect,
            the sharper every iMessage, every phone call, every nudge becomes.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button
              onClick={connectAll}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition hover:scale-[1.02]"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-amber-300 via-rose-300 to-violet-400 opacity-0 transition-all duration-700 group-hover:translate-x-0 group-hover:opacity-30" />
              <Zap className="relative h-4 w-4" />
              <span className="relative">Connect everything</span>
              <ArrowRight className="relative h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </button>
            <span className="rounded-full bg-white/[0.04] px-3 py-2 text-xs text-foreground/60 ring-1 ring-white/10">
              <CountUp value={connectedCount} />/{PROVIDERS.length} live
            </span>
            <span className="ml-auto hidden items-center gap-1.5 text-xs text-foreground/40 md:flex">
              <Shield className="h-3 w-3" /> read-only · on-device · revocable any time
            </span>
          </div>
        </motion.div>

        {/* MARQUEE */}
        <div className="relative mt-14 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#08080b] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#08080b] to-transparent" />
          <motion.div
            className="flex gap-12 whitespace-nowrap text-sm font-medium tracking-tight text-foreground/30"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 35, repeat: Infinity, ease: "linear" }}
          >
            {[...PROVIDERS, ...PROVIDERS].map((p, i) => (
              <span key={i} className="inline-flex items-center gap-2">
                <span className="text-base">{p.logo}</span>
                {p.name}
                <span className="text-foreground/15">·</span>
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CHANNEL CARDS */}
      <section id="channels" className="relative mx-auto w-full max-w-7xl px-6 pb-12">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Reach terp4you anywhere</h2>
            <p className="mt-1 text-sm text-foreground/50">
              Same brain. Three surfaces. Pick one or use all three.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ChannelCard
            icon={<Phone className="h-5 w-5" />}
            tint="emerald"
            label="Call me"
            value={VAPI_NUMBER}
            sub="24/7 · spoken Claude · sub-second tool calls · pickup in 1 ring"
            href={`tel:${VAPI_NUMBER_RAW}`}
          />
          <ChannelCard
            icon={<MessageCircle className="h-5 w-5" />}
            tint="blue"
            label="Text me on iMessage"
            value={VAPI_NUMBER}
            sub={`or text the Apple ID ${IMESSAGE_HANDLE}`}
            href={`sms:${VAPI_NUMBER_RAW}`}
          />
          <ChannelCard
            icon={<Globe className="h-5 w-5" />}
            tint="violet"
            label="Open the dashboard"
            value="localhost:3000"
            sub="streaming tool calls · live memory · channel pills"
            href="/"
          />
        </div>
      </section>

      {/* INTEGRATIONS GRID */}
      <section className="relative mx-auto w-full max-w-7xl px-6 pb-16">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Integrations</h2>
            <p className="mt-1 text-sm text-foreground/50">
              {PROVIDERS.length} sources · everything UMD students already use
            </p>
          </div>
          <div className="hidden items-center gap-2 text-xs text-foreground/40 md:flex">
            <TrendingUp className="h-3 w-3" /> realtime sync · embedding-cached
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROVIDERS.map((p, i) => {
            const s = status[p.id];
            const open = openId === p.id && s === "connected";
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.03 * i, duration: 0.4 }}
              >
                <SpotlightCard hue={p.hue}>
                  <div
                    className={`relative h-full overflow-hidden rounded-2xl bg-gradient-to-br p-5 ring-1 backdrop-blur-xl transition-all ${
                      s === "connected"
                        ? "from-white/[0.05] to-white/[0.01] ring-white/20"
                        : "from-white/[0.03] to-transparent ring-white/[0.08]"
                    }`}
                    style={{
                      boxShadow:
                        s === "connected"
                          ? `inset 0 1px 0 0 ${p.hue}33, 0 30px 80px -40px ${p.hue}55`
                          : "inset 0 1px 0 0 rgba(255,255,255,0.04)",
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-30 blur-3xl transition-opacity"
                      style={{ background: p.hue }}
                    />
                    <div className="relative flex items-start gap-3">
                      <div
                        className="grid h-11 w-11 place-items-center rounded-xl bg-black/40 text-2xl ring-1 ring-white/10"
                        style={{
                          boxShadow: `inset 0 0 0 1px ${p.hue}55`,
                        }}
                      >
                        {p.logo}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-[15px] font-semibold tracking-tight">
                            {p.name}
                          </h3>
                          {s === "connected" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              </span>
                              live
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-sm text-foreground/55">
                          {p.blurb}
                        </p>
                      </div>
                    </div>

                    <div className="relative mt-4 flex flex-wrap gap-1.5">
                      {p.ingests.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-white/[0.03] px-2 py-0.5 text-[10px] text-foreground/55 ring-1 ring-white/[0.06]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.25 }}
                          className="relative mt-4 overflow-hidden"
                        >
                          <div className="space-y-1.5 rounded-lg bg-black/30 p-3 text-xs ring-1 ring-white/[0.06]">
                            {p.sample.map((row) => (
                              <div
                                key={row.label}
                                className="flex items-baseline justify-between gap-3"
                              >
                                <span className="text-foreground/40">{row.label}</span>
                                <span className="text-right font-medium text-foreground/90">
                                  {row.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="relative mt-4">
                      {s === "idle" && (
                        <Button
                          size="sm"
                          onClick={() => connect(p.id)}
                          className="w-full bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20"
                        >
                          Connect <ArrowUpRight className="ml-1 h-3 w-3" />
                        </Button>
                      )}
                      {s === "connecting" && (
                        <Button size="sm" disabled className="w-full bg-white/10">
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" /> authorizing…
                        </Button>
                      )}
                      {s === "connected" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setOpenId(open ? null : p.id)}
                          className="w-full text-foreground/65 hover:bg-white/[0.04] hover:text-foreground"
                        >
                          {open ? "hide what I see" : "see what I see"}
                        </Button>
                      )}
                    </div>
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* BENTO: KNOWS-ABOUT-YOU */}
      <section className="relative mx-auto w-full max-w-7xl px-6 pb-20">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-white/[0.04] to-white/[0.01] p-6 ring-1 ring-white/10 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-foreground/45">
                <Sparkles className="h-3 w-3 text-amber-300" /> Synthesized profile
              </div>
              <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                What terp4you now knows about{" "}
                <span className="bg-gradient-to-br from-amber-200 to-rose-300 bg-clip-text text-transparent">
                  {student.name.split(" ")[0]}
                </span>
              </h2>
              <p className="mt-2 max-w-xl text-sm text-foreground/55">
                Auto-built from your connected accounts. Used as live context for
                every iMessage, phone call, and dashboard turn.
              </p>
            </div>
            <div className="rounded-full bg-white/[0.04] px-3 py-1.5 text-xs text-foreground/60 ring-1 ring-white/10">
              <CountUp value={KNOWS.filter((k) => connectedCount >= k.unlockAt).length} />{" "}
              <span className="text-foreground/40">/ {KNOWS.length} insights live</span>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {KNOWS.map((k) => {
              const unlocked = connectedCount >= k.unlockAt;
              return (
                <motion.div
                  key={k.label}
                  layout
                  className={`relative overflow-hidden rounded-xl p-4 ring-1 transition ${
                    unlocked
                      ? "bg-white/[0.04] ring-white/15"
                      : "bg-black/30 ring-white/[0.05] opacity-40"
                  } ${k.span === 2 ? "md:col-span-2" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-foreground/40">
                      {k.label}
                    </span>
                    {unlocked && k.trend && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                          k.trend === "up"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : k.trend === "down"
                            ? "bg-rose-500/15 text-rose-300"
                            : "bg-foreground/10 text-foreground/60"
                        }`}
                      >
                        {k.trend === "up" ? "▲" : k.trend === "down" ? "▼" : "•"}
                      </span>
                    )}
                    {!unlocked && (
                      <Lock className="h-3 w-3 text-foreground/30" />
                    )}
                  </div>
                  <div className="mt-2 text-[15px] font-medium leading-snug text-foreground/95">
                    {unlocked ? k.value : "Connect more sources to unlock"}
                  </div>
                  <div className="mt-2 text-[10.5px] text-foreground/35">
                    via {k.source}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BIG CTA */}
      <section className="relative mx-auto w-full max-w-7xl px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500/15 via-blue-500/10 to-violet-500/15 p-8 ring-1 ring-white/10 md:p-12">
          <motion.div
            className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-emerald-500/30 blur-3xl"
            animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-violet-500/30 blur-3xl"
            animate={{ x: [0, -30, 0], y: [0, -20, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="relative grid grid-cols-1 items-center gap-8 md:grid-cols-2">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-foreground/50">
                Demo it now
              </div>
              <h2 className="mt-3 text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
                Call me. Text me. <br />
                <span className="bg-gradient-to-br from-emerald-200 via-white to-violet-200 bg-clip-text text-transparent">
                  I&apos;m always here.
                </span>
              </h2>
              <p className="mt-4 max-w-md text-base text-foreground/60">
                Same Claude brain across iMessage and a real phone number. Tools
                fire in real-time. Memory persists across calls.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <a
                href={`tel:${VAPI_NUMBER_RAW}`}
                className="group flex items-center justify-between rounded-2xl bg-emerald-500/15 p-5 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
              >
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-emerald-300/80">
                    Call terp4you
                  </div>
                  <div className="mt-1 text-2xl font-semibold tracking-tight text-emerald-100">
                    {VAPI_NUMBER}
                  </div>
                </div>
                <Phone className="h-6 w-6 text-emerald-300 transition group-hover:scale-110" />
              </a>
              <a
                href={`sms:${VAPI_NUMBER_RAW}`}
                className="group flex items-center justify-between rounded-2xl bg-blue-500/15 p-5 ring-1 ring-blue-500/30 transition hover:bg-blue-500/25"
              >
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-blue-300/80">
                    Text terp4you
                  </div>
                  <div className="mt-1 text-2xl font-semibold tracking-tight text-blue-100">
                    {VAPI_NUMBER}
                  </div>
                </div>
                <MessageCircle className="h-6 w-6 text-blue-300 transition group-hover:scale-110" />
              </a>
              <Link
                href="/"
                className="group flex items-center justify-between rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 transition hover:bg-white/[0.08]"
              >
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/55">
                    Or open the dashboard
                  </div>
                  <div className="mt-1 text-2xl font-semibold tracking-tight">
                    localhost:3000
                  </div>
                </div>
                <ArrowUpRight className="h-6 w-6 text-foreground/60 transition group-hover:scale-110 group-hover:text-foreground" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative border-t border-white/[0.06] px-6 py-10 text-center text-xs text-foreground/35">
        Built at the Anthropic × UMD Hackathon · Track 2 — Campus Intelligence & Equity
        <div className="mt-1 text-foreground/25">
          Claude Opus 4.7 · Vapi · Firecrawl · Next.js 16 · Tailwind v4
        </div>
      </footer>
    </div>
  );
}

function NavLink({ href, label, active }: { href: string; label: string; active?: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-xs transition ${
        active
          ? "bg-white/10 text-foreground"
          : "text-foreground/55 hover:bg-white/[0.04] hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}

const CHANNEL_TINTS: Record<string, { from: string; ring: string; text: string; sub: string }> = {
  emerald: {
    from: "from-emerald-500/15 to-emerald-500/5",
    ring: "ring-emerald-500/30",
    text: "text-emerald-200",
    sub: "text-emerald-300/70",
  },
  blue: {
    from: "from-blue-500/15 to-blue-500/5",
    ring: "ring-blue-500/30",
    text: "text-blue-200",
    sub: "text-blue-300/70",
  },
  violet: {
    from: "from-violet-500/15 to-violet-500/5",
    ring: "ring-violet-500/30",
    text: "text-violet-200",
    sub: "text-violet-300/70",
  },
};

function ChannelCard({
  icon,
  label,
  value,
  sub,
  href,
  tint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  href: string;
  tint: keyof typeof CHANNEL_TINTS;
}) {
  const t = CHANNEL_TINTS[tint];
  return (
    <a
      href={href}
      className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${t.from} p-5 ring-1 ${t.ring} transition hover:scale-[1.01]`}
    >
      <div className="flex items-center gap-3">
        <div className={`grid h-11 w-11 place-items-center rounded-xl bg-black/30 ${t.text} ring-1 ring-white/10`}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className={`text-[10px] font-medium uppercase tracking-[0.2em] ${t.sub}`}>
            {label}
          </div>
          <div className={`truncate text-lg font-semibold tracking-tight ${t.text}`}>
            {value}
          </div>
        </div>
        <ArrowUpRight className={`h-4 w-4 ${t.sub} transition group-hover:scale-110`} />
      </div>
      <div className={`mt-3 text-xs ${t.sub}`}>{sub}</div>
    </a>
  );
}

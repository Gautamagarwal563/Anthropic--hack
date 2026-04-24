import type Anthropic from "@anthropic-ai/sdk";
import {
  getAssignments,
  getJobs,
  getResources,
  getResume,
  getSchedule,
  getScholarships,
  getStudent,
  getUmdCorpus,
} from "./data";

export type ToolName =
  | "get_schedule"
  | "get_assignments"
  | "get_resume"
  | "find_jobs"
  | "find_umd_resource"
  | "find_scholarships"
  | "remember"
  | "search_umd_web";

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "get_schedule",
    description:
      "Get the student's class schedule for the current semester. Returns every class with days, time, room, professor.",
    input_schema: {
      type: "object",
      properties: {
        day: {
          type: "string",
          description:
            "Optional day filter: Mon, Tue, Wed, Thu, Fri, Sat, Sun, or 'today'.",
        },
      },
    },
  },
  {
    name: "get_assignments",
    description:
      "Get upcoming assignments, exams, and projects. Use when asked what's due, what to work on, or about deadlines.",
    input_schema: {
      type: "object",
      properties: {
        timeframe: {
          type: "string",
          description: "Optional: 'today', 'this_week', 'next_week', 'all'.",
        },
      },
    },
  },
  {
    name: "get_resume",
    description:
      "Get the student's resume: skills, experience, projects. Use for career questions or when matching against jobs.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "find_jobs",
    description:
      "Search jobs/internships matched to the student. Optionally filter by keyword.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Optional keyword — matches against title, company, tags, or why-it-fits.",
        },
      },
    },
  },
  {
    name: "find_umd_resource",
    description:
      "Find the right UMD office or service for a student need (mental health, financial aid, writing help, disability accommodations, career, medical, etc).",
    input_schema: {
      type: "object",
      properties: {
        need: {
          type: "string",
          description:
            "Plain-English description of what the student needs help with.",
        },
      },
      required: ["need"],
    },
  },
  {
    name: "find_scholarships",
    description:
      "Find scholarships the student might qualify for. Filter by profile keywords.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Optional: first-gen, CS, minority, essay, entrepreneurship, etc.",
        },
      },
    },
  },
  {
    name: "search_umd_web",
    description:
      "Search the live UMD knowledge base — pages from umd.edu, testudo.umd.edu (course catalog), counseling.umd.edu, financialaid.umd.edu, careers.umd.edu, dining, transportation, libraries, accessibility, and many more, all scraped fresh. Use this for ANY question about UMD policies, classes, offices, hours, costs, deadlines, services, or campus life that isn't already covered by get_schedule / get_assignments / find_umd_resource. Always prefer this over guessing.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "What the student wants to know — be specific. e.g. 'CMSC honors program requirements', 'fall 2026 registration dates', 'CAPS walk-in hours'.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "remember",
    description:
      "Save a new fact about the student to Testudo's long-term memory. Use when the student tells you something personal (preferences, goals, context) you should recall later.",
    input_schema: {
      type: "object",
      properties: {
        fact: {
          type: "string",
          description: "A concise fact in third person.",
        },
      },
      required: ["fact"],
    },
  },
];

type ToolInput = Record<string, string | undefined>;

function matches(haystack: string | string[], query: string) {
  const q = query.toLowerCase();
  const hay = Array.isArray(haystack)
    ? haystack.join(" ").toLowerCase()
    : haystack.toLowerCase();
  return hay.includes(q);
}

export async function runTool(
  name: string,
  input: ToolInput,
): Promise<unknown> {
  switch (name as ToolName) {
    case "get_schedule": {
      const sched = await getSchedule();
      if (!input.day) return sched;
      const day =
        input.day.toLowerCase() === "today"
          ? new Date().toLocaleDateString("en-US", { weekday: "short" })
          : input.day;
      return {
        semester: sched.semester,
        classes: sched.classes.filter((c) =>
          c.days.some((d) => d.toLowerCase().startsWith(day.toLowerCase().slice(0, 3))),
        ),
      };
    }
    case "get_assignments": {
      const { assignments } = await getAssignments();
      const tf = input.timeframe ?? "all";
      const now = new Date();
      const sorted = [...assignments].sort(
        (a, b) => +new Date(a.dueISO) - +new Date(b.dueISO),
      );
      if (tf === "today")
        return sorted.filter(
          (a) => new Date(a.dueISO).toDateString() === now.toDateString(),
        );
      if (tf === "this_week") {
        const end = new Date(now);
        end.setDate(end.getDate() + 7);
        return sorted.filter((a) => new Date(a.dueISO) <= end);
      }
      if (tf === "next_week") {
        const start = new Date(now);
        start.setDate(start.getDate() + 7);
        const end = new Date(now);
        end.setDate(end.getDate() + 14);
        return sorted.filter((a) => {
          const d = new Date(a.dueISO);
          return d >= start && d <= end;
        });
      }
      return sorted;
    }
    case "get_resume":
      return getResume();
    case "find_jobs": {
      const { jobs } = await getJobs();
      if (!input.query) return { jobs };
      const q = input.query;
      return {
        jobs: jobs.filter(
          (j) =>
            matches(j.title, q) ||
            matches(j.company, q) ||
            matches(j.tags, q) ||
            matches(j.why, q),
        ),
      };
    }
    case "find_umd_resource": {
      const { resources } = await getResources();
      const need = input.need ?? "";
      const ranked = resources
        .map((r) => ({
          resource: r,
          score: r.for.reduce(
            (s, t) => s + (matches(need, t) ? 1 : 0),
            0,
          ),
        }))
        .sort((a, b) => b.score - a.score)
        .filter((r) => r.score > 0)
        .slice(0, 3)
        .map((r) => r.resource);
      return {
        query: need,
        matches: ranked.length ? ranked : resources.slice(0, 3),
      };
    }
    case "find_scholarships": {
      const { scholarships } = await getScholarships();
      if (!input.query) return { scholarships };
      const q = input.query;
      return {
        scholarships: scholarships.filter(
          (s) => matches(s.for, q) || matches(s.name, q),
        ),
      };
    }
    case "search_umd_web": {
      const query = (input.query ?? "").trim();
      if (!query) return { matches: [], note: "empty query" };
      const docs = await getUmdCorpus();
      const terms = query
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length > 2);
      const stop = new Set([
        "the","and","for","what","when","where","why","how","does","can","you","are","with","from","this","that","about","umd","university","maryland",
      ]);
      const sigTerms = terms.filter((t) => !stop.has(t));
      const useTerms = sigTerms.length ? sigTerms : terms;

      const scored = docs.map((d) => {
        const hay = (d.title + " " + d.description + " " + d.markdown).toLowerCase();
        let score = 0;
        for (const t of useTerms) {
          let idx = 0;
          while ((idx = hay.indexOf(t, idx)) !== -1) {
            score += hay.indexOf(t) === idx && idx < 200 ? 3 : 1;
            idx += t.length;
          }
        }
        return { d, score };
      });

      const top = scored
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      const matches = top.map(({ d, score }) => {
        const lower = d.markdown.toLowerCase();
        let snippetStart = -1;
        for (const t of useTerms) {
          const i = lower.indexOf(t);
          if (i !== -1) { snippetStart = Math.max(0, i - 200); break; }
        }
        const snippet = snippetStart >= 0
          ? d.markdown.slice(snippetStart, snippetStart + 1200)
          : d.markdown.slice(0, 1200);
        return { url: d.url, title: d.title, score, snippet };
      });

      return { query, totalDocs: docs.length, matches };
    }
    case "remember": {
      const student = await getStudent();
      const fact = input.fact ?? "";
      return {
        ok: true,
        remembered: fact,
        memory: [...student.memory, fact],
      };
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");

export type Student = {
  name: string;
  phone: string;
  appleId: string;
  year: string;
  major: string;
  college: string;
  gpa: number;
  interests: string[];
  careerGoals: string;
  memory: string[];
};

export type ClassMeeting = {
  code: string;
  name: string;
  days: string[];
  time: string;
  room: string;
  professor: string;
};

export type Assignment = {
  course: string;
  title: string;
  type: string;
  dueISO: string;
  dueHuman: string;
  status: string;
  estHours: number;
  notes?: string;
};

export type Job = {
  title: string;
  company: string;
  location: string;
  tags: string[];
  pay: string;
  why: string;
};

export type UmdResource = {
  id: string;
  name: string;
  for: string[];
  location?: string;
  contact?: string;
  url: string;
  cost: string;
  wait?: string;
};

export type Scholarship = {
  name: string;
  for: string[];
  amount: string;
  deadline: string;
  url: string;
};

async function load<T>(file: string): Promise<T> {
  const raw = await readFile(join(DATA_DIR, file), "utf8");
  return JSON.parse(raw) as T;
}

export const getStudent = () => load<Student>("student.json");
export const getSchedule = () =>
  load<{ semester: string; classes: ClassMeeting[] }>("schedule.json");
export const getAssignments = () =>
  load<{ assignments: Assignment[] }>("assignments.json");
export const getResume = () => load<Record<string, unknown>>("resume.json");
export const getJobs = () => load<{ jobs: Job[] }>("jobs.json");
export const getResources = () =>
  load<{ resources: UmdResource[] }>("umd_resources.json");
export const getScholarships = () =>
  load<{ scholarships: Scholarship[] }>("scholarships.json");

export type UmdWebDoc = {
  url: string;
  title: string;
  description: string;
  markdown: string;
  scrapedAt: string;
};

// Cache for ~30s so the file is re-read after firecrawl scripts append docs.
let _corpusCache: { docs: UmdWebDoc[]; at: number } | null = null;
export async function getUmdCorpus(): Promise<UmdWebDoc[]> {
  if (_corpusCache && Date.now() - _corpusCache.at < 30_000) return _corpusCache.docs;
  try {
    const raw = await readFile(join(DATA_DIR, "umd_corpus.json"), "utf8");
    const parsed = JSON.parse(raw) as { docs: UmdWebDoc[] };
    _corpusCache = { docs: parsed.docs, at: Date.now() };
    return parsed.docs;
  } catch {
    _corpusCache = { docs: [], at: Date.now() };
    return [];
  }
}

import { HeroShader } from "@/components/hero-shader";
import { DashboardClient } from "@/components/testudo/dashboard-client";
import {
  getAssignments,
  getResume,
  getSchedule,
  getStudent,
} from "@/lib/testudo/data";

export default async function Home() {
  const [student, schedule, assignments, resumeRaw] = await Promise.all([
    getStudent(),
    getSchedule(),
    getAssignments(),
    getResume(),
  ]);
  const resume = resumeRaw as { headline?: string; skills?: string[] };
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <HeroShader />
      <DashboardClient
        student={student}
        schedule={schedule}
        assignments={assignments}
        resume={resume}
      />
    </div>
  );
}

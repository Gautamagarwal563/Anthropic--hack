import { ConnectClient } from "@/components/testudo/connect-client";
import { getStudent } from "@/lib/testudo/data";

export default async function ConnectPage() {
  const student = await getStudent();
  return <ConnectClient student={student} />;
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/session";
import StarshipsTable from "./starships-table";

export default function HomePage() {
  const session = verifySession(cookies().get("session")?.value);
  if (!session) redirect("/login");
  return <StarshipsTable />;
}

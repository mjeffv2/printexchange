import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { NewExchangeForm } from "./exchange-form";

export const metadata = { title: "New exchange · PrintExchange" };

export default async function NewExchangePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <p className="muted" style={{ marginBottom: "0.5rem" }}>
        <Link href="/exchanges">← All exchanges</Link>
      </p>
      <h1>Start an exchange</h1>
      <p className="muted">
        You&apos;ll be the organizer. Members join, then you match everyone up
        when sign-ups close.
      </p>
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <NewExchangeForm />
      </div>
    </div>
  );
}

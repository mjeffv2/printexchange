import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SignupForm } from "./signup-form";

export default async function SignupPage() {
  const session = await auth();
  if (session?.user) redirect("/profile");

  return (
    <div className="narrow">
      <h1>Create your account</h1>
      <p className="muted">Join PrintExchange and start swapping prints.</p>
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <SignupForm />
      </div>
      <p className="form-footer">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/profile");

  return (
    <div className="narrow">
      <h1>Welcome back</h1>
      <p className="muted">Log in to manage your exchange preferences.</p>
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <LoginForm />
      </div>
      <p className="form-footer">
        Don&apos;t have an account? <Link href="/signup">Sign up</Link>
      </p>
    </div>
  );
}

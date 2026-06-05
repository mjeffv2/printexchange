import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Your profile · PrintExchange" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  if (!user) redirect("/login");

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <h1>Your profile</h1>
      <p className="muted">
        Signed in as <strong>{user.email}</strong>. Tell other photographers a
        bit about yourself and how far you&apos;re willing to exchange.
      </p>
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <ProfileForm
          initial={{
            name: user.name,
            bio: user.bio ?? "",
            city: user.city ?? "",
            country: user.country ?? "",
            region: user.region ?? "",
            preferences: user.preferences,
          }}
        />
      </div>
    </div>
  );
}

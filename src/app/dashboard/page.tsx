import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SHIPMENT_STATUS_LABELS } from "@/lib/display";
import { SenderControls, RecipientControls } from "../exchanges/shipment-controls";

export const metadata = { title: "Dashboard · PrintExchange" };

const personSelect = {
  select: { name: true, email: true, city: true, country: true },
} as const;

function place(u: { city: string | null; country: string | null }) {
  return [u.city, u.country].filter(Boolean).join(", ");
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [outgoing, incoming] = await Promise.all([
    prisma.assignment.findMany({
      where: { senderId: userId },
      include: {
        recipient: personSelect,
        exchange: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.assignment.findMany({
      where: { recipientId: userId },
      include: {
        sender: personSelect,
        exchange: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1>Your prints</h1>
      <p className="muted">
        Everything you&apos;re sending and receiving across all your exchanges.
      </p>

      <section style={{ marginTop: "1.5rem" }}>
        <h2>📮 Sending</h2>
        {outgoing.length === 0 ? (
          <p className="muted">
            Nothing to send yet. Join an{" "}
            <Link href="/exchanges">exchange</Link> and wait to be matched.
          </p>
        ) : (
          <div className="stack">
            {outgoing.map((a) => (
              <div key={a.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                  <strong>
                    To {a.recipient.name}
                    {place(a.recipient) ? ` · ${place(a.recipient)}` : ""}
                  </strong>
                  <span className="badge">{SHIPMENT_STATUS_LABELS[a.status]}</span>
                </div>
                <p className="muted" style={{ margin: "0.25rem 0 0", fontSize: "0.9rem" }}>
                  <Link href={`/exchanges/${a.exchange.id}`}>{a.exchange.name}</Link>{" "}
                  · Address:{" "}
                  <a href={`mailto:${a.recipient.email}`}>{a.recipient.email}</a>
                </p>
                <SenderControls
                  assignmentId={a.id}
                  status={a.status}
                  trackingNote={a.trackingNote}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>📥 Receiving</h2>
        {incoming.length === 0 ? (
          <p className="muted">No incoming prints yet.</p>
        ) : (
          <div className="stack">
            {incoming.map((a) => (
              <div key={a.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                  <strong>
                    From {a.sender.name}
                    {place(a.sender) ? ` · ${place(a.sender)}` : ""}
                  </strong>
                  <span className="badge">{SHIPMENT_STATUS_LABELS[a.status]}</span>
                </div>
                <p className="muted" style={{ margin: "0.25rem 0 0", fontSize: "0.9rem" }}>
                  <Link href={`/exchanges/${a.exchange.id}`}>{a.exchange.name}</Link>
                </p>
                {a.trackingNote && (
                  <p className="muted" style={{ margin: "0.4rem 0 0", fontSize: "0.9rem" }}>
                    Sender&apos;s note: {a.trackingNote}
                  </p>
                )}
                <RecipientControls assignmentId={a.id} status={a.status} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

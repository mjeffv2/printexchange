import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  EXCHANGE_STATUS_LABELS,
  SHIPMENT_STATUS_LABELS,
  scopeLabel,
  formatDate,
} from "@/lib/display";
import { MIN_PARTICIPANTS } from "@/lib/matching";
import {
  JoinButton,
  LeaveButton,
  RunMatchingButton,
  CloseButton,
} from "../exchange-controls";
import { SenderControls, RecipientControls } from "../shipment-controls";

type PersonCardProps = {
  heading: string;
  user: {
    name: string;
    email: string;
    city: string | null;
    country: string | null;
    region: string | null;
    bio: string | null;
  };
  showContact?: boolean;
};

function location(user: PersonCardProps["user"]): string {
  return [user.city, user.country].filter(Boolean).join(", ");
}

function PersonDetails({ heading, user, showContact }: PersonCardProps) {
  return (
    <div>
      <p className="muted" style={{ margin: "0 0 0.25rem", fontSize: "0.85rem" }}>
        {heading}
      </p>
      <p style={{ margin: 0, fontWeight: 600 }}>{user.name}</p>
      {location(user) && <p className="muted" style={{ margin: 0 }}>{location(user)}</p>}
      {user.bio && (
        <p className="muted" style={{ margin: "0.4rem 0 0", fontSize: "0.9rem" }}>
          {user.bio}
        </p>
      )}
      {showContact && (
        <p style={{ margin: "0.5rem 0 0", fontSize: "0.9rem" }}>
          Contact for postal address:{" "}
          <a href={`mailto:${user.email}`}>{user.email}</a>
        </p>
      )}
    </div>
  );
}

export default async function ExchangeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const exchange = await prisma.exchange.findUnique({
    where: { id },
    include: {
      organizer: { select: { id: true, name: true } },
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              city: true,
              country: true,
              region: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      assignments: {
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              city: true,
              country: true,
              region: true,
              bio: true,
            },
          },
          recipient: {
            select: {
              id: true,
              name: true,
              email: true,
              city: true,
              country: true,
              region: true,
              bio: true,
            },
          },
        },
      },
    },
  });

  if (!exchange) notFound();

  const isOrganizer = exchange.organizerId === userId;
  const isParticipant = exchange.participants.some((p) => p.userId === userId);
  const myOutgoing = exchange.assignments.find((a) => a.senderId === userId);
  const myIncoming = exchange.assignments.find((a) => a.recipientId === userId);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <p className="muted" style={{ marginBottom: "0.5rem" }}>
        <Link href="/exchanges">← All exchanges</Link>
      </p>

      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
        <h1 style={{ margin: 0 }}>{exchange.name}</h1>
        <span className="badge">{EXCHANGE_STATUS_LABELS[exchange.status]}</span>
      </div>
      <div className="badges" style={{ marginTop: "0.6rem" }}>
        <span className="badge">{scopeLabel(exchange.scope, exchange.region)}</span>
        <span className="badge">
          {exchange.participants.length} participant
          {exchange.participants.length === 1 ? "" : "s"}
        </span>
        <span className="badge">Organized by {exchange.organizer.name}</span>
        {exchange.signupDeadline && (
          <span className="badge">
            Sign up by {formatDate(exchange.signupDeadline)}
          </span>
        )}
      </div>

      {exchange.description && (
        <p style={{ marginTop: "1rem", whiteSpace: "pre-wrap" }}>
          {exchange.description}
        </p>
      )}

      {/* Join / leave (only while open) */}
      {exchange.status === "OPEN" && (
        <div className="card" style={{ marginTop: "1.5rem" }}>
          {isParticipant ? (
            <div className="stack">
              <p style={{ margin: 0 }}>You&apos;re signed up for this exchange.</p>
              {!isOrganizer && <LeaveButton exchangeId={exchange.id} />}
            </div>
          ) : (
            <div className="stack">
              <p style={{ margin: 0 }}>
                Join to be matched with another photographer when sign-ups close.
              </p>
              <JoinButton exchangeId={exchange.id} />
            </div>
          )}
        </div>
      )}

      {/* Organizer controls */}
      {isOrganizer && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h2>Organizer controls</h2>
          {exchange.status === "OPEN" && (
            <div className="stack">
              <p className="muted" style={{ margin: 0 }}>
                {exchange.participants.length < MIN_PARTICIPANTS
                  ? `Waiting for participants — you need at least ${MIN_PARTICIPANTS} to match.`
                  : "Ready to match. This pairs everyone up and closes sign-ups."}
              </p>
              <RunMatchingButton exchangeId={exchange.id} />
            </div>
          )}
          {exchange.status === "MATCHED" && (
            <div className="stack">
              <p className="muted" style={{ margin: 0 }}>
                Everyone&apos;s been matched. Close the round once all prints
                have arrived.
              </p>
              <CloseButton exchangeId={exchange.id} />
            </div>
          )}
          {exchange.status === "CLOSED" && (
            <p className="muted" style={{ margin: 0 }}>
              This exchange is closed.
            </p>
          )}
        </div>
      )}

      {/* Your assignment (once matched) */}
      {exchange.status !== "OPEN" && (myOutgoing || myIncoming) && (
        <div style={{ marginTop: "1.5rem" }}>
          <h2>Your assignment</h2>

          {myOutgoing && (
            <div className="card" style={{ marginTop: "0.5rem" }}>
              <PersonDetails
                heading="📮 You send a print to"
                user={myOutgoing.recipient}
                showContact
              />
              <span className="badge" style={{ marginTop: "0.6rem", display: "inline-block" }}>
                {SHIPMENT_STATUS_LABELS[myOutgoing.status]}
              </span>
              <SenderControls
                assignmentId={myOutgoing.id}
                status={myOutgoing.status}
                trackingNote={myOutgoing.trackingNote}
              />
            </div>
          )}

          {myIncoming && (
            <div className="card" style={{ marginTop: "1rem" }}>
              <PersonDetails
                heading="📥 You receive a print from"
                user={myIncoming.sender}
              />
              <span className="badge" style={{ marginTop: "0.6rem", display: "inline-block" }}>
                {SHIPMENT_STATUS_LABELS[myIncoming.status]}
              </span>
              {myIncoming.trackingNote && (
                <p className="muted" style={{ margin: "0.5rem 0 0", fontSize: "0.9rem" }}>
                  Sender&apos;s note: {myIncoming.trackingNote}
                </p>
              )}
              <RecipientControls
                assignmentId={myIncoming.id}
                status={myIncoming.status}
              />
            </div>
          )}
        </div>
      )}

      {/* Participants / matching overview */}
      <div style={{ marginTop: "1.5rem" }}>
        <h2>Participants</h2>
        {exchange.status === "OPEN" || !isOrganizer ? (
          <div className="card">
            <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
              {exchange.participants.map((p) => (
                <li key={p.id}>
                  {p.user.name}
                  {p.userId === exchange.organizerId && " (organizer)"}
                  {p.userId === userId && " — you"}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          // Organizer view once matched: full pairing table.
          <div className="card">
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", color: "var(--muted)" }}>
                  <th style={{ padding: "0.4rem 0" }}>Sender</th>
                  <th>Recipient</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {exchange.assignments.map((a) => (
                  <tr key={a.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: "0.5rem 0" }}>{a.sender.name}</td>
                    <td>{a.recipient.name}</td>
                    <td>
                      <span className="badge">
                        {SHIPMENT_STATUS_LABELS[a.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

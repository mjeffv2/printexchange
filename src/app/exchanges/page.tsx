import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  EXCHANGE_STATUS_LABELS,
  scopeLabel,
  formatDate,
} from "@/lib/display";
import type { ExchangeScopeValue } from "@/lib/validation";

export const metadata = { title: "Exchanges · PrintExchange" };

type ExchangeRow = {
  id: string;
  name: string;
  scope: ExchangeScopeValue;
  region: string | null;
  status: string;
  signupDeadline: Date | null;
  organizerId: string;
  _count: { participants: number };
};

function ExchangeCard({
  exchange,
  userId,
}: {
  exchange: ExchangeRow;
  userId: string;
}) {
  return (
    <Link href={`/exchanges/${exchange.id}`} className="card" style={{ textDecoration: "none", color: "inherit", display: "block" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
        <h2 style={{ margin: 0 }}>{exchange.name}</h2>
        <span className="badge">{EXCHANGE_STATUS_LABELS[exchange.status]}</span>
      </div>
      <div className="badges" style={{ marginTop: "0.6rem" }}>
        <span className="badge">{scopeLabel(exchange.scope, exchange.region)}</span>
        <span className="badge">
          {exchange._count.participants} participant
          {exchange._count.participants === 1 ? "" : "s"}
        </span>
        {exchange.organizerId === userId && (
          <span className="badge">You organize</span>
        )}
        {exchange.signupDeadline && exchange.status === "OPEN" && (
          <span className="badge">
            Sign up by {formatDate(exchange.signupDeadline)}
          </span>
        )}
      </div>
    </Link>
  );
}

export default async function ExchangesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const select = {
    id: true,
    name: true,
    scope: true,
    region: true,
    status: true,
    signupDeadline: true,
    organizerId: true,
    _count: { select: { participants: true } },
  } as const;

  const [mine, open] = await Promise.all([
    prisma.exchange.findMany({
      where: {
        OR: [{ organizerId: userId }, { participants: { some: { userId } } }],
      },
      select,
      orderBy: { createdAt: "desc" },
    }),
    prisma.exchange.findMany({
      where: {
        status: "OPEN",
        organizerId: { not: userId },
        participants: { none: { userId } },
      },
      select,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
        <h1 style={{ margin: 0 }}>Exchanges</h1>
        <Link href="/exchanges/new" className="btn">
          Start an exchange
        </Link>
      </div>

      <section style={{ marginTop: "1.5rem" }}>
        <h2>Your exchanges</h2>
        {mine.length === 0 ? (
          <p className="muted">
            You haven&apos;t joined any exchanges yet. Start one, or join an open
            exchange below.
          </p>
        ) : (
          <div className="stack">
            {mine.map((e) => (
              <ExchangeCard key={e.id} exchange={e} userId={userId} />
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Open to join</h2>
        {open.length === 0 ? (
          <p className="muted">No open exchanges to join right now.</p>
        ) : (
          <div className="stack">
            {open.map((e) => (
              <ExchangeCard key={e.id} exchange={e} userId={userId} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

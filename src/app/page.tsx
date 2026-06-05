import Link from "next/link";
import { auth } from "@/auth";

export default async function HomePage() {
  const session = await auth();

  return (
    <div>
      <section className="hero">
        <h1>Trade prints with photographers everywhere</h1>
        <p>
          PrintExchange connects film and digital photographers who want to swap
          physical prints. Set your preferences — local, regional, or
          international — and start exchanging.
        </p>
        <div className="hero-actions">
          {session?.user ? (
            <>
              <Link href="/exchanges" className="btn">
                Browse exchanges
              </Link>
              <Link href="/dashboard" className="btn btn-ghost">
                Your dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/signup" className="btn">
                Get started
              </Link>
              <Link href="/login" className="btn btn-ghost">
                Log in
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="features">
        <div className="card">
          <h2>📍 Local</h2>
          <p className="muted">
            Meet photographers in your own city and swap prints in person.
          </p>
        </div>
        <div className="card">
          <h2>🌍 Regional</h2>
          <p className="muted">
            Open up to a wider region, like the EU, and post prints across
            borders.
          </p>
        </div>
        <div className="card">
          <h2>✈️ International</h2>
          <p className="muted">
            Exchange with photographers anywhere in the world.
          </p>
        </div>
      </section>
    </div>
  );
}

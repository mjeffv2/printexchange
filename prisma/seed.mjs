// Demo seed data for PrintExchange.
//
// Creates a cast of photographers and several exchanges in different states so
// the app looks alive: an in-flight international swap, a regional round with
// actions still pending, a finished round, and a few open exchanges to join.
//
// Run with:  npm run db:seed
// Safe to re-run: it clears existing exchange data and upserts the users.
//
// Log in as  alice@example.com / supersecret123  for the richest view.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PASSWORD = "supersecret123";

/** Build a single-cycle derangement from an ordered list of user ids. */
function cycle(ids) {
  return ids.map((senderId, i) => ({
    senderId,
    recipientId: ids[(i + 1) % ids.length],
  }));
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

// Derive shipment timestamps from a status.
function timestamps(status) {
  if (status === "RECEIVED") {
    return { shippedAt: daysAgo(9), receivedAt: daysAgo(2) };
  }
  if (status === "SHIPPED") {
    return { shippedAt: daysAgo(3), receivedAt: null };
  }
  return { shippedAt: null, receivedAt: null };
}

const PEOPLE = [
  { key: "alice", name: "Alice Müller", email: "alice@example.com", city: "Berlin", country: "Germany", region: "EU", bio: "35mm street & documentary. Always have a roll of Tri-X in the bag.", preferences: ["LOCAL", "REGIONAL", "INTERNATIONAL"] },
  { key: "bob", name: "Bob Laurent", email: "bob@example.com", city: "Paris", country: "France", region: "EU", bio: "Medium-format portraits on a Hasselblad 500C.", preferences: ["REGIONAL", "INTERNATIONAL"] },
  { key: "carol", name: "Carol Rossi", email: "carol@example.com", city: "Rome", country: "Italy", region: "EU", bio: "Polaroid and instant film, mostly architecture.", preferences: ["LOCAL", "REGIONAL"] },
  { key: "david", name: "David Chen", email: "david@example.com", city: "Singapore", country: "Singapore", region: "Asia", bio: "Large-format landscapes, 4x5 and the occasional 8x10.", preferences: ["INTERNATIONAL"] },
  { key: "emma", name: "Emma Johansson", email: "emma@example.com", city: "Stockholm", country: "Sweden", region: "EU", bio: "Minimalist monochrome and long northern shadows.", preferences: ["REGIONAL", "INTERNATIONAL"] },
  { key: "frank", name: "Frank O'Brien", email: "frank@example.com", city: "Dublin", country: "Ireland", region: "EU", bio: "Coastal long exposures along the Atlantic Way.", preferences: ["REGIONAL", "INTERNATIONAL"] },
  { key: "grace", name: "Grace Kim", email: "grace@example.com", city: "Seoul", country: "South Korea", region: "Asia", bio: "Urban neon at night, pushed Cinestill 800T.", preferences: ["INTERNATIONAL"] },
  { key: "hannah", name: "Hannah Weber", email: "hannah@example.com", city: "Vienna", country: "Austria", region: "EU", bio: "Analog botanical studies and still life.", preferences: ["LOCAL", "REGIONAL"] },
  { key: "ivan", name: "Ivan Petrov", email: "ivan@example.com", city: "Prague", country: "Czechia", region: "EU", bio: "Street and brutalist architecture on Kodak Gold.", preferences: ["REGIONAL"] },
  { key: "julia", name: "Júlia Santos", email: "julia@example.com", city: "Lisbon", country: "Portugal", region: "EU", bio: "Film travel diaries, warm Portra tones.", preferences: ["REGIONAL", "INTERNATIONAL"] },
];

async function main() {
  // Clear exchange data (children first), then upsert the cast.
  await prisma.assignment.deleteMany({});
  await prisma.exchangeParticipant.deleteMany({});
  await prisma.exchange.deleteMany({});

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const u = {};
  for (const p of PEOPLE) {
    const { key, ...data } = p;
    u[key] = await prisma.user.upsert({
      where: { email: data.email },
      update: { ...data, passwordHash },
      create: { ...data, passwordHash },
    });
  }
  const id = (k) => u[k].id;

  // Helper: create an exchange, its participants, and (optionally) assignments.
  async function makeExchange(opts) {
    const { organizer, participants, statuses, notes = {}, status = "OPEN", ...data } = opts;
    const exchange = await prisma.exchange.create({
      data: {
        ...data,
        status,
        organizerId: id(organizer),
        participants: { create: participants.map((k) => ({ userId: id(k) })) },
      },
    });

    if (status === "MATCHED" || status === "CLOSED") {
      const pairs = cycle(participants.map(id));
      await prisma.assignment.createMany({
        data: pairs.map((pair, i) => {
          const senderKey = participants[i];
          const st = statuses[i];
          return {
            exchangeId: exchange.id,
            senderId: pair.senderId,
            recipientId: pair.recipientId,
            status: st,
            trackingNote: notes[senderKey] ?? null,
            ...timestamps(st),
          };
        }),
      });
    }
    return exchange;
  }

  // A) In-flight international swap that Alice organises.
  await makeExchange({
    name: "Summer 2026 International Print Swap",
    description: "One 6x4 print each, any subject. Ship worldwide — include a short note about the shot on the back.",
    scope: "INTERNATIONAL",
    organizer: "alice",
    status: "MATCHED",
    // order:        alice -> david -> grace -> julia -> bob -> (alice)
    participants: ["alice", "david", "grace", "julia", "bob"],
    statuses: ["SHIPPED", "RECEIVED", "SHIPPED", "PENDING", "RECEIVED"],
    notes: { alice: "DHL 7788123 — two 6x4 prints, bubble mailer" },
  });

  // B) Regional round Alice is IN (organised by Emma) with live actions for her:
  //    her outgoing is PENDING (mark shipped) and incoming is SHIPPED (confirm).
  await makeExchange({
    name: "EU Monochrome Exchange",
    description: "Black & white only, max 13x18cm. Keep it within the EU to keep postage simple.",
    scope: "REGIONAL",
    region: "EU",
    organizer: "emma",
    status: "MATCHED",
    // order:        emma -> alice -> frank -> ivan -> hannah -> (emma)
    participants: ["emma", "alice", "frank", "ivan", "hannah"],
    statuses: ["SHIPPED", "PENDING", "SHIPPED", "RECEIVED", "PENDING"],
    notes: { emma: "Posten 12345 — posted Monday" },
  });

  // C) A finished round (everything received) for some history.
  await makeExchange({
    name: "Spring Polaroid Round",
    description: "Instant film only. A fun warm-up round — all prints delivered. 📸",
    scope: "REGIONAL",
    region: "EU",
    organizer: "carol",
    status: "CLOSED",
    participants: ["carol", "alice", "hannah", "bob"],
    statuses: ["RECEIVED", "RECEIVED", "RECEIVED", "RECEIVED"],
  });

  // D) Open exchange Alice is NOT in -> shows under "Open to join".
  await makeExchange({
    name: "Large Format Lovers",
    description: "4x5 and up. Contact prints welcome. International shipping.",
    scope: "INTERNATIONAL",
    organizer: "david",
    status: "OPEN",
    signupDeadline: daysFromNow(21),
    participants: ["david", "grace", "julia"],
  });

  // E) Open exchange Alice organises with enough people to match live.
  await makeExchange({
    name: "Berlin Local Zine Swap",
    description: "Local Berlin meetup swap — bring 3 prints, leave with 3. We'll match the week before.",
    scope: "LOCAL",
    organizer: "alice",
    status: "OPEN",
    signupDeadline: daysFromNow(10),
    participants: ["alice", "hannah", "ivan"],
  });

  // F) Another open one Alice can join.
  await makeExchange({
    name: "Nordic Winter Exchange",
    description: "Cold, blue, and moody. Regional round for the Nordics and friends.",
    scope: "REGIONAL",
    region: "EU",
    organizer: "frank",
    status: "OPEN",
    signupDeadline: daysFromNow(30),
    participants: ["frank", "emma"],
  });

  const [users, exchanges, assignments] = await Promise.all([
    prisma.user.count(),
    prisma.exchange.count(),
    prisma.assignment.count(),
  ]);
  console.log(
    `Seeded ${users} users, ${exchanges} exchanges, ${assignments} assignments.`,
  );
  console.log("Log in as alice@example.com / supersecret123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

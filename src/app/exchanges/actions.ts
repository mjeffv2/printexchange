"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { buildPairings, MIN_PARTICIPANTS } from "@/lib/matching";
import { exchangeSchema, trackingNoteSchema } from "@/lib/validation";

export type ActionState = { error?: string; success?: boolean };

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

/** Create a new exchange round; the creator becomes the organizer. */
export async function createExchangeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();

  const parsed = exchangeSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    scope: formData.get("scope"),
    region: formData.get("region") ?? "",
    signupDeadline: formData.get("signupDeadline") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { name, description, scope, region, signupDeadline } = parsed.data;

  let deadline: Date | null = null;
  if (signupDeadline) {
    const d = new Date(signupDeadline);
    if (Number.isNaN(d.getTime())) {
      return { error: "Sign-up deadline is not a valid date." };
    }
    deadline = d;
  }

  const exchange = await prisma.exchange.create({
    data: {
      name,
      description: description || null,
      scope,
      region: scope === "REGIONAL" ? region || null : null,
      signupDeadline: deadline,
      organizerId: userId,
      // The organizer joins their own exchange by default.
      participants: { create: { userId } },
    },
  });

  redirect(`/exchanges/${exchange.id}`);
}

/** Join an open exchange. */
export async function joinExchangeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const exchangeId = String(formData.get("exchangeId") ?? "");

  const exchange = await prisma.exchange.findUnique({
    where: { id: exchangeId },
  });
  if (!exchange) return { error: "Exchange not found." };
  if (exchange.status !== "OPEN") {
    return { error: "This exchange is no longer accepting participants." };
  }

  await prisma.exchangeParticipant.upsert({
    where: { exchangeId_userId: { exchangeId, userId } },
    update: {},
    create: { exchangeId, userId },
  });

  revalidatePath(`/exchanges/${exchangeId}`);
  revalidatePath("/exchanges");
  return { success: true };
}

/** Leave an exchange before it has been matched. */
export async function leaveExchangeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const exchangeId = String(formData.get("exchangeId") ?? "");

  const exchange = await prisma.exchange.findUnique({
    where: { id: exchangeId },
  });
  if (!exchange) return { error: "Exchange not found." };
  if (exchange.status !== "OPEN") {
    return { error: "You can't leave an exchange once it has been matched." };
  }
  if (exchange.organizerId === userId) {
    return { error: "The organizer can't leave their own exchange." };
  }

  await prisma.exchangeParticipant.deleteMany({
    where: { exchangeId, userId },
  });

  revalidatePath(`/exchanges/${exchangeId}`);
  revalidatePath("/exchanges");
  return { success: true };
}

/** Organizer-only: pair everyone up and move the exchange to MATCHED. */
export async function runMatchingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const exchangeId = String(formData.get("exchangeId") ?? "");

  const exchange = await prisma.exchange.findUnique({
    where: { id: exchangeId },
    include: { participants: true },
  });
  if (!exchange) return { error: "Exchange not found." };
  if (exchange.organizerId !== userId) {
    return { error: "Only the organizer can run the matching." };
  }
  if (exchange.status !== "OPEN") {
    return { error: "This exchange has already been matched." };
  }
  if (exchange.participants.length < MIN_PARTICIPANTS) {
    return {
      error: `You need at least ${MIN_PARTICIPANTS} participants to match.`,
    };
  }

  const pairings = buildPairings(exchange.participants.map((p) => p.userId));

  await prisma.$transaction([
    prisma.assignment.createMany({
      data: pairings.map((p) => ({
        exchangeId,
        senderId: p.senderId,
        recipientId: p.recipientId,
      })),
    }),
    prisma.exchange.update({
      where: { id: exchangeId },
      data: { status: "MATCHED" },
    }),
  ]);

  revalidatePath(`/exchanges/${exchangeId}`);
  revalidatePath("/dashboard");
  return { success: true };
}

/** Organizer-only: close a finished round. */
export async function closeExchangeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const exchangeId = String(formData.get("exchangeId") ?? "");

  const exchange = await prisma.exchange.findUnique({
    where: { id: exchangeId },
  });
  if (!exchange) return { error: "Exchange not found." };
  if (exchange.organizerId !== userId) {
    return { error: "Only the organizer can close the exchange." };
  }

  await prisma.exchange.update({
    where: { id: exchangeId },
    data: { status: "CLOSED" },
  });

  revalidatePath(`/exchanges/${exchangeId}`);
  return { success: true };
}

/** Sender marks their print as shipped (optionally with a tracking note). */
export async function markShippedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const assignmentId = String(formData.get("assignmentId") ?? "");

  const noteParsed = trackingNoteSchema.safeParse(
    formData.get("trackingNote") ?? "",
  );
  if (!noteParsed.success) {
    return { error: noteParsed.error.issues[0]?.message ?? "Invalid note." };
  }

  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
  });
  if (!assignment) return { error: "Assignment not found." };
  if (assignment.senderId !== userId) {
    return { error: "Only the sender can update this shipment." };
  }

  await prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      status: "SHIPPED",
      shippedAt: assignment.shippedAt ?? new Date(),
      trackingNote: noteParsed.data || null,
    },
  });

  revalidatePath(`/exchanges/${assignment.exchangeId}`);
  revalidatePath("/dashboard");
  return { success: true };
}

/** Recipient confirms the print arrived. */
export async function markReceivedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUserId();
  const assignmentId = String(formData.get("assignmentId") ?? "");

  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
  });
  if (!assignment) return { error: "Assignment not found." };
  if (assignment.recipientId !== userId) {
    return { error: "Only the recipient can confirm delivery." };
  }

  await prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      status: "RECEIVED",
      receivedAt: new Date(),
      // If the sender never marked it shipped, record a shipped time too.
      shippedAt: assignment.shippedAt ?? new Date(),
    },
  });

  revalidatePath(`/exchanges/${assignment.exchangeId}`);
  revalidatePath("/dashboard");
  return { success: true };
}

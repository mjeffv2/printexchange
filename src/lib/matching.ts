/**
 * Matching for print exchanges.
 *
 * Given the participant ids of an exchange, produce a set of directed
 * "sender -> recipient" pairings such that:
 *   - every participant sends exactly one print,
 *   - every participant receives exactly one print,
 *   - nobody is assigned to themselves.
 *
 * We shuffle the participants and then chain them in a single cycle
 * (p0 -> p1 -> p2 -> ... -> pN-1 -> p0). A single cycle over a shuffled list
 * is always a valid derangement for two or more participants, and unlike
 * random rejection-sampling it can never fail or loop.
 */
export type Pairing = { senderId: string; recipientId: string };

export const MIN_PARTICIPANTS = 2;

/** Fisher–Yates shuffle (returns a new array; does not mutate input). */
function shuffle<T>(input: readonly T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildPairings(participantIds: readonly string[]): Pairing[] {
  const unique = Array.from(new Set(participantIds));
  if (unique.length < MIN_PARTICIPANTS) {
    throw new Error(
      `At least ${MIN_PARTICIPANTS} participants are required to match an exchange.`,
    );
  }

  const order = shuffle(unique);
  return order.map((senderId, i) => ({
    senderId,
    recipientId: order[(i + 1) % order.length],
  }));
}

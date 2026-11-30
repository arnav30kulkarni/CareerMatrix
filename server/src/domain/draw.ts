/**
 * Draws the questions for a new attempt from the question bank.
 * Pure (no database), so it can be unit tested with a fixed random source.
 */
import type { Category } from '../generated/prisma/enums.js';
import { cryptoRandomInt, shuffle, type RandomIntFn } from '../lib/shuffle.js';

export interface BankQuestion {
  id: string;
  category: Category;
  /** Likert only: agreement counts against the trait. */
  reverse: boolean;
}

/**
 * Picks `count` questions for one section.
 *
 * - Questions the student has never seen come first, in random order.
 * - If there aren't enough unseen ones, it reuses the ones seen longest ago.
 * - Reverse-worded statements keep the same share as in the bank
 *   (e.g. 4 of 12 in the bank -> 2 of 6 drawn), so a draw can't tilt the
 *   score by being all positive or all reverse statements.
 */
export function drawSection<Q extends BankQuestion>(
  pool: readonly Q[],
  count: number,
  lastSeen: ReadonlyMap<string, number>,
  rand: RandomIntFn = cryptoRandomInt,
): Q[] {
  const n = Math.min(count, pool.length);
  if (n === 0) return [];

  // Random order first, then a stable sort by "freshness": unseen (-1) before oldest-seen (timestamps).
  const seenAt = (q: Q) => lastSeen.get(q.id) ?? -1;
  const ranked = shuffle(pool, rand).sort((a, b) => seenAt(a) - seenAt(b));

  const reverse = ranked.filter((q) => q.reverse);
  const forward = ranked.filter((q) => !q.reverse);
  const wantReverse = Math.min(reverse.length, Math.round((n * reverse.length) / pool.length));
  const wantForward = Math.min(forward.length, n - wantReverse);

  const picked = [...reverse.slice(0, wantReverse), ...forward.slice(0, wantForward)];
  // If one kind ran short, top up from whatever is left, freshest first.
  if (picked.length < n) {
    const chosen = new Set(picked.map((q) => q.id));
    picked.push(...ranked.filter((q) => !chosen.has(q.id)).slice(0, n - picked.length));
  }
  return shuffle(picked, rand);
}

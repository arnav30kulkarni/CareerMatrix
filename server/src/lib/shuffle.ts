import { randomInt } from 'node:crypto';

/** Returns an integer in [0, maxExclusive). */
export type RandomIntFn = (maxExclusive: number) => number;

export const cryptoRandomInt: RandomIntFn = (max) => randomInt(max);

/** Fisher-Yates shuffle. Returns a new array; the input is not modified. */
export function shuffle<T>(input: readonly T[], rand: RandomIntFn = cryptoRandomInt): T[] {
  const out = [...input];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function pickOne<T>(input: readonly T[], rand: RandomIntFn = cryptoRandomInt): T {
  if (input.length === 0) throw new Error('pickOne called with an empty array');
  return input[rand(input.length)]!;
}

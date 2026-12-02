import { AVATAR_TIERS, DEFAULT_AVATAR_LEVEL, HOUR, type BonusKind, type Rules } from './config';

export type CheckIn = { at: number; amount: number };

export type DailyRewardState = {
  /** Epoch ms of 07:00 that opened the current reward day. */
  dayStart: number;
  checkIns: CheckIn[];
  /** Km counted for the distance bonus (when counting starts depends on the rules). */
  distanceKm: number;
  balance: number;
  avatarLevel: number;
};

export type Phase =
  | { kind: 'ready'; index: 0 | 1 | 2 }
  | { kind: 'cooldown'; index: 1 | 2; unlockAt: number; startedAt: number }
  | { kind: 'distance'; index: 2; unlockAt: number | null }
  | { kind: 'done'; resetAt: number };

/** Start hour that opened the reward day containing `now`. */
export function dayStartFor(now: number, hour: number): number {
  const d = new Date(now);
  d.setHours(hour, 0, 0, 0);
  if (d.getTime() > now) d.setDate(d.getDate() - 1);
  return d.getTime();
}

export function nextResetAt(state: DailyRewardState): number {
  const d = new Date(state.dayStart);
  d.setDate(d.getDate() + 1);
  return d.getTime();
}

export function createDay(now: number, rules: Rules, balance: number, avatarLevel = DEFAULT_AVATAR_LEVEL): DailyRewardState {
  return { dayStart: dayStartFor(now, rules.dayStartHour), checkIns: [], distanceKm: 0, balance, avatarLevel };
}

/** Roll over to a fresh reward day (balance and avatar level are kept). */
export function normalize(state: DailyRewardState, now: number, rules: Rules): DailyRewardState {
  return now >= nextResetAt(state) ? createDay(now, rules, state.balance, state.avatarLevel) : state;
}

export function distanceTierIndex(km: number, rules: Rules): number {
  let idx = -1;
  rules.distanceTiers.forEach((t, i) => {
    if (km >= t.km) idx = i;
  });
  return idx;
}

export function distancePercent(km: number, rules: Rules): number {
  const idx = distanceTierIndex(km, rules);
  return idx < 0 ? 0 : rules.distanceTiers[idx].percent;
}

export function distanceReward(km: number, rules: Rules): number {
  return round4((rules.base * distancePercent(km, rules)) / 100);
}

export function avatarPercent(level: number): number {
  let p = AVATAR_TIERS[0].percent;
  for (const t of AVATAR_TIERS) if (level >= t.level) p = t.percent;
  return p;
}

export function firstReward(state: DailyRewardState, rules: Rules): number {
  return rules.firstReward.kind === 'fixed'
    ? rules.firstReward.amount
    : round4((rules.base * avatarPercent(state.avatarLevel)) / 100);
}

/** Can the distance counter move right now? */
export function isTrackingDistance(state: DailyRewardState, rules: Rules): boolean {
  const n = state.checkIns.length;
  return rules.distanceTracking === 'afterSecond' ? n === 2 : n < 3;
}

export function phaseOf(state: DailyRewardState, now: number, rules: Rules): Phase {
  const n = state.checkIns.length;
  if (n === 0) return { kind: 'ready', index: 0 };
  if (n === 1) {
    const startedAt = state.checkIns[0].at;
    const unlockAt = startedAt + rules.cooldownMs;
    return now >= unlockAt ? { kind: 'ready', index: 1 } : { kind: 'cooldown', index: 1, unlockAt, startedAt };
  }
  if (n === 2) {
    const startedAt = state.checkIns[1].at;
    const cooldownEnd = startedAt + rules.cooldownMs;
    if (rules.thirdRequiresCooldown && now < cooldownEnd) {
      return { kind: 'cooldown', index: 2, unlockAt: cooldownEnd, startedAt };
    }
    if (state.distanceKm >= rules.distanceTiers[0].km) return { kind: 'ready', index: 2 };
    // Without a cooldown on the 3rd check-in, only the distance gates it (no countdown).
    return { kind: 'distance', index: 2, unlockAt: null };
  }
  return { kind: 'done', resetAt: nextResetAt(state) };
}

/** Amount the user will get from the next check-in (0 when nothing is pending). */
export function upcomingReward(state: DailyRewardState, rules: Rules): number {
  switch (state.checkIns.length) {
    case 0:
      return firstReward(state, rules);
    case 1:
      return rules.base;
    case 2:
      return distanceReward(state.distanceKm, rules);
    default:
      return 0;
  }
}

export function bonusKindFor(state: DailyRewardState): BonusKind {
  const n = state.checkIns.length;
  if (n === 0) return 'avatar';
  if (n === 1) return 'basic';
  return 'distance';
}

export function todayTotal(state: DailyRewardState): number {
  return round4(state.checkIns.reduce((s, c) => s + c.amount, 0));
}

/**
 * 0 → 1 position of the progress line across the 3 milestones (Demo 02 header).
 * Each segment between two dots fills up while the user waits for the next check-in.
 */
export function milestoneProgress(state: DailyRewardState, phase: Phase, now: number): number {
  const n = state.checkIns.length;
  if (n === 0) return 0;
  if (n >= 3) return 1;
  const segStart = (n - 1) / 2;
  let frac = 1;
  if (phase.kind === 'cooldown') frac = (now - phase.startedAt) / (phase.unlockAt - phase.startedAt);
  return segStart + Math.max(0, Math.min(1, frac)) / 2;
}

export const round4 = (v: number) => Math.round(v * 10_000) / 10_000;

export { HOUR };

/**
 * Fill (0 → 1) of the line between milestone `i` and `i + 1` (Demo 02 "Check-in progress").
 * The line fills up while the user waits for the next check-in.
 */
export function segmentFill(state: DailyRewardState, phase: Phase, now: number, i: 0 | 1): number {
  const n = state.checkIns.length;
  if (n > i + 1) return 1;
  if (n < i + 1) return 0;
  if (phase.kind === 'cooldown') {
    return Math.max(0, Math.min(1, (now - phase.startedAt) / (phase.unlockAt - phase.startedAt)));
  }
  return 1;
}

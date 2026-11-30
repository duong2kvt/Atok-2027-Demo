/**
 * Business rules for the Daily reward feature – one rule-set per demo.
 *  - Demo 01: Figma "Demo - 01"   (node 2428:62069)
 *  - Demo 02: Figma "Demo Home 02" (node 3193:93125)
 * Change values here to try alternative rules in front of stakeholders.
 */

export const HOUR = 60 * 60 * 1000;

export type DemoId = 'd1' | 'd2';
export type BonusKind = 'avatar' | 'basic' | 'distance';

export type Tier = { km: number; percent: number };

export type Rules = {
  id: DemoId;
  label: string;
  /** A reward day starts at this hour and resets at the same hour the next morning. */
  dayStartHour: number;
  /** Wait after the 1st and 2nd check-in before the next one unlocks. */
  cooldownMs: number;
  /** Base used for % bonuses (and the reward of the 2nd check-in). */
  base: number;
  /** 1st check-in: a fixed amount (Demo 01) or Avatar level % × base (Demo 02). */
  firstReward: { kind: 'fixed'; amount: number } | { kind: 'avatar' };
  /** When the distance counter starts. */
  distanceTracking: 'afterSecond' | 'fromDayStart';
  /** Distance tiers – the first tier is also the minimum to unlock the 3rd check-in. */
  distanceTiers: Tier[];
  /** Does the 3rd check-in also wait for the cooldown? */
  thirdRequiresCooldown: boolean;
};

const DISTANCE_TIERS: Tier[] = [
  { km: 4, percent: 1 },
  { km: 8, percent: 2 },
  { km: 12, percent: 3 },
];

export const RULES: Record<DemoId, Rules> = {
  d1: {
    id: 'd1',
    label: 'Demo 01',
    dayStartHour: 7,
    cooldownMs: 4 * HOUR,
    base: 1.98,
    firstReward: { kind: 'fixed', amount: 0.1584 },
    distanceTracking: 'afterSecond',
    distanceTiers: DISTANCE_TIERS,
    // Open question kept from Demo 01: the design unlocks the 3rd check-in at 4 km without waiting.
    thirdRequiresCooldown: false,
  },
  d2: {
    id: 'd2',
    label: 'Demo 02',
    dayStartHour: 7,
    cooldownMs: 4 * HOUR,
    base: 1.98,
    firstReward: { kind: 'avatar' },
    // Distance counts from the moment the user opens the app (start of the reward day)
    // but is only paid out at the 3rd check-in.
    distanceTracking: 'fromDayStart',
    distanceTiers: DISTANCE_TIERS,
    thirdRequiresCooldown: true,
  },
};

/** Avatar level → bonus % (Figma "Avatar bonus" table, node 3193:78124). */
export const AVATAR_TIERS: { level: number; percent: number }[] = [
  { level: 1, percent: 1 },
  { level: 20, percent: 2 },
  { level: 30, percent: 3 },
  { level: 40, percent: 4 },
  { level: 50, percent: 5 },
  { level: 60, percent: 6 },
  { level: 70, percent: 7 },
  { level: 80, percent: 8 },
  { level: 90, percent: 9 },
  { level: 100, percent: 12 },
];

export const DEFAULT_AVATAR_LEVEL = 80;
export const INITIAL_BALANCE = 200_967_000.4658;

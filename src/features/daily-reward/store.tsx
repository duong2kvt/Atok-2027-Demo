import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AVATAR_TIERS, DEFAULT_AVATAR_LEVEL, INITIAL_BALANCE, RULES, type BonusKind, type DemoId, type Rules } from './config';
import {
  createDay,
  dayStartFor,
  avatarPercent,
  distanceTierIndex,
  firstReward,
  isTrackingDistance,
  nextResetAt,
  normalize,
  phaseOf,
  round4,
  upcomingReward,
  type DailyRewardState,
  type Phase,
} from './engine';
import { formatAtok, formatKm } from '../../lib/format';
import { DE_LEVELS, LOW_BALANCE, redeemQuote } from '../shop/data';

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'atok.daily-reward.demo.v2';

export type LogEntry = { at: number; text: string };
type DemoData = { offsetMs: number; state: DailyRewardState; log: LogEntry[] };
type Persisted = { demo: DemoId; d1: DemoData; d2: DemoData };

function load(): Persisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Persisted) : null;
  } catch {
    return null;
  }
}

function save(p: Persisted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable (private mode / file://) – demo still works in memory */
  }
}

/** Simulated clock offset so each demo opens on "today, 07:00:00". */
function freshDemo(rules: Rules): DemoData {
  const real = Date.now();
  const d = new Date(real);
  d.setHours(rules.dayStartHour, 0, 0, 0);
  const offsetMs = d.getTime() - real;
  return { offsetMs, state: createDay(real + offsetMs, rules, INITIAL_BALANCE), log: [] };
}

function freshPersisted(demo: DemoId = 'd1'): Persisted {
  return { demo, d1: freshDemo(RULES.d1), d2: freshDemo(RULES.d2) };
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Screen = 'home' | 'reward';
export type Page = 'assets' | 'avatar' | 'distance' | null;
export type Preset = 'first' | 'second' | 'third' | 'done';
/** Demo 02 reward UI: the Dynamic-Island notification (current, Figma 3387:66587) or the
 *  older full-screen reward screen (kept for reuse). */
export type RewardUi = 'island' | 'screen';
/** Demo 02: in-app "bonus milestone unlocked" notification (Figma 3391:67504). */
export type DistanceNoti = { id: number; fromKm: number; toKm: number; tier: number };
/** Demo 02: in-app "avatar bonus went up" notification (Figma 3394:69463). */
export type AvatarNoti = { id: number; fromLevel: number; toLevel: number; fromPct: number; toPct: number };
type StatKind = 'avatar' | 'distance';
/** While a bonus notification plays, the stat tiles keep showing the OLD value and
 *  switch to the new one (with a pulse) exactly when the notification reveals it. */
export type HeldStats = { avatarLevel?: number; distanceKm?: number };

/* ---------------- Digital Edition store (Figma "Shop" 2465:40713) ---------------- */

export type ShopRoute =
  | { name: 'intro' }
  | { name: 'list' }
  | { name: 'detail'; level: number }
  | { name: 'review'; level: number }
  | { name: 'pin'; level: number }
  | { name: 'result'; level: number; txId: string; at: number };
export type AuthMode = 'faceid' | 'pin';
/** Owned Digital Editions bought in the demo (Demo 02) – each adds its BDR to the base. */
type ShopPersisted = { owned: number[]; sold: Record<number, number>; savedBalance: number | null };
const SHOP_KEY = 'atok.shop.v1';
function loadShop(): ShopPersisted {
  try {
    const raw = localStorage.getItem(SHOP_KEY);
    if (raw) return JSON.parse(raw) as ShopPersisted;
  } catch {
    /* ignore */
  }
  return { owned: [], sold: {}, savedBalance: null };
}
export type BdrNoti = { id: number; from: number; to: number; delta: number };
/** Replay of the check-in reward island – shows the next (or last) reward, changes no data. */
export type RewardPreview = { id: number; amount: number; index: number };

type Ctx = {
  demo: DemoId;
  rules: Rules;
  now: number;
  state: DailyRewardState;
  phase: Phase;
  upcoming: number;
  tracking: boolean;
  screen: Screen;
  page: Page;
  pendingReward: number;
  /** Which check-in the pending reward belongs to: 0 = 1st, 1 = 2nd, 2 = 3rd. */
  pendingIndex: number;
  rewardUi: RewardUi;
  setRewardUi: (v: RewardUi) => void;
  distanceNoti: DistanceNoti | null;
  closeDistanceNoti: () => void;
  /** Replay the milestone notification for the highest tier reached (or preview tier 1). */
  previewDistanceNoti: () => void;
  avatarNoti: AvatarNoti | null;
  closeAvatarNoti: () => void;
  /** Raise the avatar to the next bonus tier (or replay the notification at max level). */
  previewAvatarNoti: () => void;
  heldStats: HeldStats;
  /* shop */
  shopStack: ShopRoute[];
  openShop: () => void;
  shopPush: (r: ShopRoute) => void;
  shopBack: () => void;
  closeShop: () => void;
  shopRemaining: (level: number) => number;
  ownedDE: number[];
  /** Redeem the DE: deducts the balance, adds its BDR, returns the result route. */
  redeem: (level: number) => void;
  authMode: AuthMode;
  setAuthMode: (m: AuthMode) => void;
  lowBalance: boolean;
  setLowBalance: (v: boolean) => void;
  resetShop: () => void;
  bdrNoti: BdrNoti | null;
  closeBdrNoti: () => void;
  /* Dynamic-Island shortcut (demo panel option) */
  islandShortcut: boolean;
  setIslandShortcut: (v: boolean) => void;
  rewardPreview: RewardPreview | null;
  previewRewardIsland: () => void;
  closeRewardPreview: () => void;
  previewBdrNoti: () => void;
  replayAvatarNoti: () => void;
  statPulse: Record<StatKind, number>;
  releaseStat: (kind: StatKind) => void;
  sheet: BonusKind | null;
  toast: string | null;
  balanceBump: number;
  autoWalk: boolean;
  /** Auto fast-forward speed (× real time); 0 = off. */
  fastForward: number;
  setFastForward: (speed: number) => void;
  popup: boolean;
  closePopup: () => void;
  log: LogEntry[];
  setDemo: (d: DemoId) => void;
  checkIn: () => void;
  collect: () => void;
  openSheet: (k: BonusKind) => void;
  closeSheet: () => void;
  openPage: (p: Exclude<Page, null>) => void;
  closePage: () => void;
  showToast: (t: string) => void;
  // demo controls
  skipWait: () => void;
  skipToNextDay: () => void;
  addDistance: (km: number) => void;
  setAutoWalk: (v: boolean) => void;
  setAvatarLevel: (level: number) => void;
  jumpTo: (p: Preset) => void;
  reset: () => void;
};

const DailyRewardContext = createContext<Ctx | null>(null);

export function useDailyReward() {
  const ctx = useContext(DailyRewardContext);
  if (!ctx) throw new Error('useDailyReward must be used inside <DailyRewardProvider>');
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

export function DailyRewardProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<Persisted>(() => load() ?? freshPersisted());
  const [realNow, setRealNow] = useState(() => Date.now());
  const [screen, setScreen] = useState<Screen>('home');
  const [page, setPage] = useState<Page>(null);
  const [pendingReward, setPendingReward] = useState(0);
  const [pendingIndex, setPendingIndex] = useState(0);
  const [rewardUi, setRewardUi] = useState<RewardUi>(() => {
    try {
      return localStorage.getItem('atok.reward-ui') === 'screen' ? 'screen' : 'island';
    } catch {
      return 'island';
    }
  });
  const [sheet, setSheet] = useState<BonusKind | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [balanceBump, setBalanceBump] = useState(0);
  const [autoWalk, setAutoWalk] = useState(false);
  const [popup, setPopup] = useState(false);
  const [fastForward, setFastForward] = useState(0);
  const [distanceNoti, setDistanceNoti] = useState<DistanceNoti | null>(null);
  const walkedRef = useRef(false); // true when the last distance change came from walking
  const [avatarNoti, setAvatarNoti] = useState<AvatarNoti | null>(null);
  const [heldStats, setHeldStats] = useState<HeldStats>({});
  const [statPulse, setStatPulse] = useState<Record<StatKind, number>>({ avatar: 0, distance: 0 });
  const avatarBurst = useRef<number | null>(null); // level before the current slider burst
  const [shop, setShop] = useState<ShopPersisted>(loadShop);
  const [shopStack, setShopStack] = useState<ShopRoute[]>([]);
  const [authMode, setAuthMode] = useState<AuthMode>('faceid');
  const [bdrNoti, setBdrNoti] = useState<BdrNoti | null>(null);
  const [rewardPreview, setRewardPreview] = useState<RewardPreview | null>(null);
  const [islandShortcut, setIslandShortcutState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atok.island-shortcut') !== '0';
    } catch {
      return true;
    }
  });
  const setIslandShortcut = useCallback((v: boolean) => {
    setIslandShortcutState(v);
    try {
      localStorage.setItem('atok.island-shortcut', v ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(SHOP_KEY, JSON.stringify(shop));
    } catch {
      /* ignore */
    }
  }, [shop]);

  const demo = persisted.demo;
  // Demo 02: every Digital Edition bought in the store adds its BDR to the base reward.
  const shopBdr = useMemo(
    () => Math.round(shop.owned.reduce((sum, l) => sum + DE_LEVELS[l - 1].bdr, 0) * 1e4) / 1e4,
    [shop.owned],
  );
  const rules = useMemo<Rules>(
    () =>
      demo === 'd2'
        ? { ...RULES.d2, base: Math.round((RULES.d2.base + shopBdr) * 1e4) / 1e4, digitalEditions: RULES.d2.digitalEditions + shop.owned.length }
        : RULES[demo],
    [demo, shopBdr, shop.owned.length],
  );
  const data = persisted[demo];
  const now = realNow + data.offsetMs;
  const state = useMemo(() => normalize(data.state, now, rules), [data.state, now, rules]);
  const phase = phaseOf(state, now, rules);
  const upcoming = upcomingReward(state, rules);
  const tracking = isTrackingDistance(state, rules);

  useEffect(() => {
    const id = window.setInterval(() => setRealNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Persist the day roll-over and every change.
  useEffect(() => {
    if (state !== data.state) setPersisted((p) => ({ ...p, [p.demo]: { ...p[p.demo], state } }));
  }, [state, data.state]);
  useEffect(() => save(persisted), [persisted]);

  const update = useCallback(
    (fn: (d: DemoData, now: number, rules: Rules) => DemoData, logText?: string) =>
      setPersisted((p) => {
        const r = RULES[p.demo];
        const cur = p[p.demo];
        const t = Date.now() + cur.offsetMs;
        const next = fn({ ...cur, state: normalize(cur.state, t, r) }, t, r);
        const at = Date.now() + next.offsetMs;
        const log = logText ? [{ at, text: logText }, ...next.log].slice(0, 40) : next.log;
        return { ...p, [p.demo]: { ...next, log } };
      }),
    [],
  );

  const toastTimer = useRef<number>();
  const showToast = useCallback((t: string) => {
    setToast(t);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;

  const resetUi = () => {
    setFastForward(0);
    setPopup(false);
    setScreen('home');
    setSheet(null);
    setPage(null);
    setAutoWalk(false);
    setDistanceNoti(null);
    setAvatarNoti(null);
    setRewardPreview(null);
    setHeldStats({});
    avatarBurst.current = null;
    setShopStack([]);
    setBdrNoti(null);
  };

  /* ---------------- user actions ---------------- */

  const setDemo = useCallback((d: DemoId) => {
    resetUi();
    setPersisted((p) => ({ ...p, demo: d }));
  }, []);

  const checkIn = useCallback(() => {
    const p = phaseOf(state, now, rules);
    if (p.kind !== 'ready') return;
    const amount = upcomingReward(state, rules);
    const label = ['1st', '2nd', '3rd'][p.index];
    update(
      (d, t) => ({ ...d, state: { ...d.state, checkIns: [...d.state.checkIns, { at: t, amount }] } }),
      `${label} check-in · +${formatAtok(amount)} ATOK`,
    );
    setPendingReward(amount);
    setPendingIndex(p.index);
    setSheet(null);
    setPage(null);
    setScreen('reward');
  }, [state, now, rules, update]);

  const collect = useCallback(() => {
    const amount = pendingReward;
    update((d) => ({ ...d, state: { ...d.state, balance: round4(d.state.balance + amount) } }));
    setScreen('home');
    setBalanceBump((b) => b + 1);
    // Demo 02: after collecting, promote the Personal mission (watch ads for more ATOK).
    if (persistedRef.current.demo === 'd2') window.setTimeout(() => setPopup(true), 650);
  }, [pendingReward, update]);

  /* ---------------- demo controls ---------------- */

  const skipWait = useCallback(() => {
    const p = phaseOf(state, now, rules);
    let target: number | null = null;
    if (p.kind === 'cooldown') target = p.unlockAt;
    else if (p.kind === 'distance' && p.unlockAt) target = p.unlockAt;
    else if (p.kind === 'done') target = p.resetAt;
    if (target === null) return;
    const delta = target - now + 50;
    update((d) => ({ ...d, offsetMs: d.offsetMs + delta }), `⏩ Tua nhanh ${Math.round(delta / 60000)} phút`);
  }, [state, now, rules, update]);

  const skipToNextDay = useCallback(() => {
    const delta = nextResetAt(state) - now + 50;
    update((d) => ({ ...d, offsetMs: d.offsetMs + delta }), '⏩ Sang ngày mới (07:00) – reset daily reward');
  }, [state, now, update]);

  const addDistance = useCallback(
    (km: number) => {
      if (!isTrackingDistance(state, rules)) return;
      walkedRef.current = true;
      update(
        (d) => ({ ...d, state: { ...d.state, distanceKm: round4(Math.min(99, d.state.distanceKm + km)) } }),
        km >= 1 ? `🏃 +${formatKm(km)} km` : undefined,
      );
    },
    [state, rules, update],
  );

  // Auto-walk simulation: 0.1 km every 250ms (≈ 0.4 km/s).
  useEffect(() => {
    if (!autoWalk) return;
    if (!tracking || state.distanceKm >= 14) {
      setAutoWalk(false);
      return;
    }
    const id = window.setInterval(() => addDistance(0.1), 250);
    return () => window.clearInterval(id);
  }, [autoWalk, tracking, state.distanceKm, addDistance]);

  // Demo 02: when walking crosses a distance tier (4 / 8 / 12 km), show the in-app
  // "bonus unlocked" notification. Only walking triggers it (not presets / resets).
  const prevKm = useRef(state.distanceKm);
  useEffect(() => {
    const prev = prevKm.current;
    const km = state.distanceKm;
    prevKm.current = km;
    const walked = walkedRef.current;
    walkedRef.current = false;
    if (demo !== 'd2' || !walked || km <= prev) return;
    const before = distanceTierIndex(prev, rules);
    const after = distanceTierIndex(km, rules);
    if (after <= before) return;
    const segStart = after === 0 ? 0 : rules.distanceTiers[after - 1].km;
    // the arrow always starts from the beginning of the segment that leads to the milestone
    setDistanceNoti({ id: Date.now(), fromKm: segStart, toKm: Math.min(km, 12), tier: after });
    setHeldStats((h) => ({ ...h, distanceKm: prev }));
  }, [state.distanceKm, demo, rules]);

  const previewDistanceNoti = useCallback(() => {
    const idx = distanceTierIndex(state.distanceKm, rules);
    const tier = Math.max(0, idx);
    const tierKm = rules.distanceTiers[tier].km;
    const segStart = tier === 0 ? 0 : rules.distanceTiers[tier - 1].km;
    setDistanceNoti({ id: Date.now(), fromKm: segStart, toKm: tierKm, tier });
    setHeldStats((h) => ({ ...h, distanceKm: segStart }));
  }, [state.distanceKm, rules]);

  // Demo 02: once the avatar level settles (slider released), show the avatar bonus
  // notification if the bonus % went up; otherwise just let the tile catch up.
  useEffect(() => {
    if (avatarBurst.current === null) return;
    const id = window.setTimeout(() => {
      const fromLevel = avatarBurst.current;
      avatarBurst.current = null;
      if (fromLevel === null) return;
      const fromPct = avatarPercent(fromLevel);
      const toPct = avatarPercent(state.avatarLevel);
      if (demo === 'd2' && toPct > fromPct) {
        setAvatarNoti({ id: Date.now(), fromLevel, toLevel: state.avatarLevel, fromPct, toPct });
      } else {
        setHeldStats((h) => ({ ...h, avatarLevel: undefined }));
      }
    }, 450);
    return () => window.clearTimeout(id);
  }, [state.avatarLevel, demo]);

  const heldRef = useRef(heldStats);
  heldRef.current = heldStats;
  const releaseStat = useCallback((kind: StatKind) => {
    const key = kind === 'avatar' ? 'avatarLevel' : 'distanceKm';
    if (heldRef.current[key] === undefined) return;
    heldRef.current = { ...heldRef.current, [key]: undefined };
    setHeldStats((h) => ({ ...h, [key]: undefined }));
    setStatPulse((p) => ({ ...p, [kind]: p[kind] + 1 }));
  }, []);

  const previewAvatarNoti = useCallback(() => {
    const lv = state.avatarLevel;
    const next = AVATAR_TIERS.find((t) => t.level > lv);
    // before the 1st check-in the level can still change → really raise it to the next tier
    if (next && state.checkIns.length === 0) {
      setAvatarLevel(next.level);
      return;
    }
    // already at the top tier: replay from the previous tier without changing data
    const prevTier = [...AVATAR_TIERS].reverse().find((t) => t.percent < avatarPercent(lv)) ?? AVATAR_TIERS[0];
    setHeldStats((h) => ({ ...h, avatarLevel: prevTier.level }));
    setAvatarNoti({ id: Date.now(), fromLevel: prevTier.level, toLevel: lv, fromPct: prevTier.percent, toPct: avatarPercent(lv) });
  }, [state.avatarLevel, state.checkIns.length]);

  /* ---------------- Dynamic-Island previews (shortcut) – replay only, no data changes ---------------- */

  const previewRewardIsland = useCallback(() => {
    const n = state.checkIns.length;
    // the next reward while there is one, otherwise replay the last one
    const amount = n < 3 ? upcomingReward(state, rules) : state.checkIns[n - 1].amount;
    setRewardPreview({ id: Date.now(), amount, index: n < 3 ? n : n - 1 });
  }, [state, rules]);

  const previewBdrNoti = useCallback(() => {
    const lv = DE_LEVELS[DE_LEVELS.length - 1]; // Figma 3652:105067: Level 10 → +193.9394
    setBdrNoti({ id: Date.now(), from: rules.base, to: Math.round((rules.base + lv.bdr) * 1e4) / 1e4, delta: lv.bdr });
  }, [rules.base]);

  const replayAvatarNoti = useCallback(() => {
    const lv = state.avatarLevel;
    const pct = avatarPercent(lv);
    const prevTier = [...AVATAR_TIERS].reverse().find((t) => t.percent < pct) ?? AVATAR_TIERS[0];
    setHeldStats((h) => ({ ...h, avatarLevel: prevTier.level }));
    setAvatarNoti({ id: Date.now(), fromLevel: prevTier.level, toLevel: lv, fromPct: prevTier.percent, toPct: pct });
  }, [state.avatarLevel]);

  /* ---------------- shop actions ---------------- */

  const openShop = useCallback(() => setShopStack([{ name: 'intro' }]), []);
  const shopPush = useCallback((r: ShopRoute) => setShopStack((s) => [...s, r]), []);
  const shopBack = useCallback(() => setShopStack((s) => s.slice(0, -1)), []);
  const closeShop = useCallback(() => setShopStack([]), []);
  const shopRemaining = useCallback((level: number) => DE_LEVELS[level - 1].remaining - (shop.sold[level] ?? 0), [shop.sold]);

  const redeem = useCallback(
    (level: number) => {
      const lv = DE_LEVELS[level - 1];
      const { total } = redeemQuote(lv);
      const fromBdr = rules.base;
      update(
        (d) => ({ ...d, state: { ...d.state, balance: Math.round((d.state.balance - total) * 1e4) / 1e4 } }),
        `🛒 Redeem DE Level ${level} · −${total.toLocaleString('en-US')} ATOK`,
      );
      setShop((s) => ({ ...s, owned: [...s.owned, level], sold: { ...s.sold, [level]: (s.sold[level] ?? 0) + 1 } }));
      const txId = '#' + String(29070000 + Math.floor(Math.random() * 9999)).padStart(8, '0');
      setShopStack((s) => [...s.filter((r) => r.name !== 'pin'), { name: 'result', level, txId, at: Date.now() + data.offsetMs }]);
      // BDR Dynamic (Figma 3652:105067) after the result screen settles
      window.setTimeout(
        () => setBdrNoti({ id: Date.now(), from: fromBdr, to: Math.round((fromBdr + lv.bdr) * 1e4) / 1e4, delta: lv.bdr }),
        700,
      );
    },
    [rules.base, update, data.offsetMs],
  );

  const setLowBalance = useCallback(
    (v: boolean) => {
      if (v && shop.savedBalance === null) {
        const cur = persistedRef.current[persistedRef.current.demo].state.balance;
        setShop((s) => ({ ...s, savedBalance: cur }));
        update((d) => ({ ...d, state: { ...d.state, balance: LOW_BALANCE } }), '💸 Demo: balance set to 290.8826 ATOK');
      } else if (!v && shop.savedBalance !== null) {
        const back = shop.savedBalance;
        setShop((s) => ({ ...s, savedBalance: null }));
        update((d) => ({ ...d, state: { ...d.state, balance: back } }), '💰 Demo: balance restored');
      }
    },
    [shop.savedBalance, update],
  );

  const resetShop = useCallback(() => {
    if (shop.savedBalance !== null) {
      const back = shop.savedBalance;
      update((d) => ({ ...d, state: { ...d.state, balance: back } }));
    }
    setShop({ owned: [], sold: {}, savedBalance: null });
    setShopStack([]);
  }, [shop.savedBalance, update]);

  // Auto fast-forward: the simulated clock runs `fastForward`× faster until the next
  // check-in unlocks (or the day resets), so the progress line can be watched filling up.
  useEffect(() => {
    if (!fastForward) return;
    let last = Date.now();
    const id = window.setInterval(() => {
      const real = Date.now();
      const dReal = real - last;
      last = real;
      let stop = false;
      setPersisted((p) => {
        const r = RULES[p.demo];
        const cur = p[p.demo];
        const t = real + cur.offsetMs;
        const ph = phaseOf(normalize(cur.state, t, r), t, r);
        let target: number | null = null;
        if (ph.kind === 'cooldown') target = ph.unlockAt;
        else if (ph.kind === 'distance' && ph.unlockAt) target = ph.unlockAt;
        else if (ph.kind === 'done') target = ph.resetAt;
        if (target === null) {
          stop = true;
          return p;
        }
        let add = dReal * (fastForward - 1);
        if (t + add >= target) {
          add = target - t + 50;
          stop = true;
        }
        return { ...p, [p.demo]: { ...cur, offsetMs: cur.offsetMs + add } };
      });
      setRealNow(real);
      if (stop) setFastForward(0);
    }, 40);
    return () => window.clearInterval(id);
  }, [fastForward]);

  const setAvatarLevel = useCallback(
    (level: number) => {
      const lv = Math.max(1, Math.min(100, Math.round(level)));
      if (persistedRef.current.demo === 'd2' && avatarBurst.current === null) {
        const before = persistedRef.current.d2.state.avatarLevel;
        avatarBurst.current = before;
        setHeldStats((h) => ({ ...h, avatarLevel: before }));
      }
      update((d) => ({ ...d, state: { ...d.state, avatarLevel: lv } }));
    },
    [update],
  );

  const jumpTo = useCallback(
    (preset: Preset) => {
      resetUi();
      update(
        (d, t, r) => {
          const ds = dayStartFor(t, r.dayStartHour);
          const at = (h: number) => ds + h * 3_600_000;
          const first = { at: at(0), amount: firstReward(d.state, r) };
          const second = { at: at(4), amount: r.base };
          let checkIns: DailyRewardState['checkIns'] = [];
          let simNow = at(0);
          let distanceKm = 0;
          if (preset === 'second') {
            checkIns = [first];
            simNow = at(4);
            distanceKm = r.distanceTracking === 'fromDayStart' ? 2.4 : 0;
          } else if (preset === 'third') {
            checkIns = [first, second];
            simNow = r.thirdRequiresCooldown ? at(8) : at(4);
            distanceKm = r.distanceTracking === 'fromDayStart' ? 5.2 : 0;
          } else if (preset === 'done') {
            checkIns = [first, second, { at: at(8.5), amount: round4((r.base * 1) / 100) }];
            simNow = at(8.5);
            distanceKm = 4.2;
          }
          return {
            ...d,
            offsetMs: simNow - Date.now(),
            state: { ...d.state, dayStart: ds, checkIns, distanceKm },
          };
        },
        `↪ Nhảy tới: ${{ first: '1st check-in', second: '2nd check-in', third: '3rd check-in', done: 'Hoàn thành ngày' }[preset]}`,
      );
    },
    [update],
  );

  const reset = useCallback(() => {
    resetUi();
    setPersisted((p) => ({ ...p, [p.demo]: freshDemo(RULES[p.demo]) }));
  }, []);

  const value: Ctx = {
    demo,
    rules,
    now,
    state,
    phase,
    upcoming,
    tracking,
    screen,
    page,
    pendingReward,
    pendingIndex,
    rewardUi,
    distanceNoti,
    closeDistanceNoti: () => {
      releaseStat('distance');
      setDistanceNoti(null);
    },
    avatarNoti,
    closeAvatarNoti: () => {
      releaseStat('avatar');
      setAvatarNoti(null);
    },
    previewAvatarNoti,
    heldStats,
    shopStack,
    openShop,
    shopPush,
    shopBack,
    closeShop,
    shopRemaining,
    ownedDE: shop.owned,
    redeem,
    authMode,
    setAuthMode,
    lowBalance: shop.savedBalance !== null,
    setLowBalance,
    resetShop,
    bdrNoti,
    closeBdrNoti: () => setBdrNoti(null),
    islandShortcut,
    setIslandShortcut,
    rewardPreview,
    previewRewardIsland,
    closeRewardPreview: () => setRewardPreview(null),
    previewBdrNoti,
    replayAvatarNoti,
    statPulse,
    releaseStat,
    previewDistanceNoti,
    setRewardUi: (v: RewardUi) => {
      setRewardUi(v);
      try {
        localStorage.setItem('atok.reward-ui', v);
      } catch {
        /* ignore */
      }
    },
    sheet,
    toast,
    balanceBump,
    autoWalk,
    fastForward,
    setFastForward,
    popup,
    closePopup: () => setPopup(false),
    log: data.log,
    setDemo,
    checkIn,
    collect,
    openSheet: setSheet,
    closeSheet: () => setSheet(null),
    openPage: setPage,
    closePage: () => setPage(null),
    showToast,
    skipWait,
    skipToNextDay,
    addDistance,
    setAutoWalk,
    setAvatarLevel,
    jumpTo,
    reset,
  };

  return <DailyRewardContext.Provider value={value}>{children}</DailyRewardContext.Provider>;
}

export { DEFAULT_AVATAR_LEVEL };

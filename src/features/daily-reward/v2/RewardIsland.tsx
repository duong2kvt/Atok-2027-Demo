import { animate, motion, useMotionValue, type MotionValue } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AtokToken } from '../../../components/AtokToken';
import { Odometer } from '../../../components/Odometer';
import { formatAtok, formatBalance } from '../../../lib/format';
import { useDailyReward, type RewardPreview } from '../store';

/**
 * Reward notification inspired by the Dynamic Island (Figma "Reward screen" 3387:66587,
 * motion reference "Reward-Notification" video, 07/12).
 *
 *  1. A black island appears under the status bar.
 *  2. A drop of "ink" oozes out of it, pinches off and falls like a water drop (gooey
 *     blob – an SVG blur + alpha-threshold filter merges the shapes) carrying the token.
 *  3. On impact the drop squashes, then stretches sideways into the 350×56 snackbar.
 *  4. "1st Check-in / +0.1448" fades in, the balance blurs in, then rolls like an
 *     odometer from the old balance to the new one.
 *  5. After a short hold (or a tap) it plays back in reverse – the pill shrinks to a
 *     drop that is sucked back into the island – and the reward is collected.
 *
 * The old full-screen reward screen (RewardScreen.tsx) is kept and can be switched back
 * on from the demo panel.
 */

// Geometry (phone coordinates, Figma frame 390 wide)
const CX = 195; // horizontal centre
const PILL_TOP = 56;
const PILL_H = 56;
const PILL_W = 350;
const PILL_LEFT = 20;
const CY = PILL_TOP + PILL_H / 2; // 84 – where the drop lands
const ISLAND = { w: 124, h: 36, top: 11 };
const DROP_START = ISLAND.top + ISLAND.h / 2 - CY; // drop centre starts inside the island

const HOLD_S = 1.55; // full notification stays this long once the balance starts rolling (roll ≈ 0.9s + ~0.65s to read)

type Phase = 'drop' | 'pill' | 'content' | 'count' | 'exit';

const sleep = (s: number) => new Promise<void>((r) => window.setTimeout(r, s * 1000));

type IslandDropProps = {
  /** 32px icon carried by the drop and shown at the left of the pill. */
  icon: ReactNode;
  /** Big text; `play` turns true when its change animation should run. */
  main: (play: boolean) => ReactNode;
  /** Right column: small grey label + green value. */
  label: string;
  value: string;
  ariaLabel: string;
  /** Fired when the main text starts changing (e.g. to sync other UI). */
  onChange?: () => void;
  /** Fired after the island has gone back up. */
  onDone: () => void;
};

/** The island → drop → pill notification shell, shared by the reward and the avatar bonus. */
export function IslandDrop({ icon, main, label, value, ariaLabel, onChange, onDone }: IslandDropProps) {
  const cb = useRef({ onChange, onDone });
  cb.current = { onChange, onDone };
  const [phase, setPhase] = useState<Phase>('drop');
  const skip = useRef<() => void>(() => {});

  // island
  const islandO = useMotionValue(0);
  const islandSX = useMotionValue(0.4);
  const islandSY = useMotionValue(0.5);
  // neck – the part of the drop still attached to the island
  const neckY = useMotionValue(0);
  const neckS = useMotionValue(0);
  // falling drop
  const dropY = useMotionValue(DROP_START);
  const dropSX = useMotionValue(0.3);
  const dropSY = useMotionValue(0.3);
  const dropO = useMotionValue(1);
  const tokenO = useMotionValue(0);
  // crisp pill
  const pillO = useMotionValue(0);
  const pillLeft = useMotionValue(CX - PILL_H / 2);
  const pillW = useMotionValue(PILL_H);
  const pillSX = useMotionValue(1);
  const pillSY = useMotionValue(1);

  useEffect(() => {
    let cancelled = false;
    const running: { stop: () => void }[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const go = (mv: MotionValue<number>, to: number | number[], opts: any): Promise<void> => {
      const c = animate(mv, to, opts);
      running.push(c);
      return new Promise<void>((resolve) => c.then(() => resolve()));
    };
    const all = (...ps: Promise<unknown>[]) => Promise.all(ps);
    const spring = (stiffness: number, damping: number) => ({ type: 'spring' as const, stiffness, damping });

    let skipResolve: () => void = () => {};
    const skipped = new Promise<void>((r) => (skipResolve = r));
    skip.current = () => skipResolve();

    const run = async () => {
      /* 1 · island appears (the ooze starts while it is still settling) */
      go(islandO, 1, { duration: 0.12 });
      go(islandSX, 1, spring(520, 26));
      go(islandSY, 1, spring(520, 26));
      await sleep(0.12);
      if (cancelled) return;

      /* 2 · the drop oozes out and hangs under the island */
      const ooze = { duration: 0.3, ease: [0.45, 0, 0.55, 1] };
      go(tokenO, 1, { duration: 0.22, delay: 0.08 });
      await all(
        go(dropY, -32, ooze),
        go(dropSX, 0.6, ooze),
        go(dropSY, 0.7, ooze),
        go(neckS, 0.8, { duration: 0.26, ease: 'easeOut' }),
        go(neckY, 5, { duration: 0.3, ease: 'easeInOut' }),
        go(islandSY, [1, 1.08, 1], { duration: 0.3 }),
      );
      if (cancelled) return;

      /* 3 · pinch off and fall (stretched while falling) */
      go(neckS, 0, { duration: 0.14, ease: 'easeIn' });
      go(neckY, -4, { duration: 0.14 });
      go(islandSY, [1, 0.84, 1.04, 1], { duration: 0.32 });
      await all(
        go(dropY, 0, { duration: 0.17, ease: [0.55, 0, 1, 0.45] }),
        go(dropSX, 0.86, { duration: 0.17, ease: 'easeIn' }),
        go(dropSY, 1.12, { duration: 0.17, ease: 'easeIn' }),
      );
      if (cancelled) return;

      /* 4 · impact: hand over to the crisp pill, squash – and start stretching while it wobbles */
      dropO.set(0);
      tokenO.set(0);
      pillO.set(1);
      pillSX.set(1.18);
      pillSY.set(0.8);
      setPhase('pill');
      go(islandSX, 0.35, { duration: 0.22, ease: 'easeIn' });
      go(islandO, 0, { duration: 0.22, ease: 'easeIn' });
      go(pillSX, 1, spring(600, 16));
      go(pillSY, 1, spring(600, 16));
      await sleep(0.1);
      if (cancelled) return;

      /* 5 · stretch into the snackbar */
      go(pillLeft, PILL_LEFT, spring(340, 30));
      go(pillW, PILL_W, spring(340, 30));
      await sleep(0.2);
      if (cancelled) return;

      /* 6 · content fades in as the pill finishes, then the balance rolls */
      setPhase('content');
      await Promise.race([sleep(0.32), skipped]);
      if (cancelled) return;
      setPhase('count');
      cb.current.onChange?.();
      await Promise.race([sleep(HOLD_S), skipped]);
      if (cancelled) return;

      /* 7 · reverse: pill → drop → back into the island */
      setPhase('exit');
      await sleep(0.08);
      go(pillLeft, CX - PILL_H / 2, spring(420, 36));
      go(pillW, PILL_H, spring(420, 36));
      await sleep(0.24);
      if (cancelled) return;
      pillO.set(0);
      dropO.set(1);
      tokenO.set(1);
      dropSX.set(1);
      dropSY.set(1);
      go(islandO, 1, { duration: 0.1 });
      go(islandSX, 1, spring(520, 28));
      go(neckS, [0, 0.8, 0], { duration: 0.28, times: [0, 0.55, 1] });
      go(tokenO, 0, { duration: 0.14 });
      await all(
        go(dropY, DROP_START, { duration: 0.28, ease: [0.5, 0, 0.2, 1] }),
        go(dropSX, 0.3, { duration: 0.28, ease: 'easeIn' }),
        go(dropSY, [1, 1.2, 0.3], { duration: 0.28 }),
      );
      if (cancelled) return;
      go(islandSY, [1, 1.1, 0.5], { duration: 0.2 });
      await all(go(islandO, 0, { duration: 0.18, delay: 0.03 }), go(islandSX, 0.4, { duration: 0.2, ease: 'easeIn' }));
      if (cancelled) return;
      cb.current.onDone();
    };
    void run();
    return () => {
      cancelled = true;
      running.forEach((c) => c.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showContent = phase === 'content' || phase === 'count';

  return (
    <div className="ri" aria-live="polite">
      <svg className="ri__defs" width="0" height="0" aria-hidden>
        <defs>
          <filter id="ri-goo" x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
          </filter>
        </defs>
      </svg>

      {/* gooey layer: island + neck + drop melt into each other */}
      <div className="ri__goo">
        <motion.div
          className="ri__island"
          style={{
            left: CX - ISLAND.w / 2,
            top: ISLAND.top,
            width: ISLAND.w,
            height: ISLAND.h,
            opacity: islandO,
            scaleX: islandSX,
            scaleY: islandSY,
          }}
        />
        <motion.div
          className="ri__blob"
          style={{ left: CX - 14, top: ISLAND.top + ISLAND.h - 18, width: 28, height: 28, y: neckY, scale: neckS }}
        />
        <motion.div
          className="ri__blob"
          style={{
            left: CX - PILL_H / 2,
            top: PILL_TOP,
            width: PILL_H,
            height: PILL_H,
            y: dropY,
            scaleX: dropSX,
            scaleY: dropSY,
            opacity: dropO,
          }}
        />
      </div>

      {/* the token riding inside the drop (outside the filter so it stays sharp) */}
      <motion.div
        className="ri__drop-token"
        style={{
          left: CX - PILL_H / 2,
          top: PILL_TOP,
          width: PILL_H,
          height: PILL_H,
          y: dropY,
          scaleX: dropSX,
          scaleY: dropSY,
          opacity: tokenO,
        }}
      >
        {icon}
      </motion.div>

      {/* crisp pill (Figma "Snackbar/Top") */}
      <motion.button
        type="button"
        className="ri__pill"
        style={{ top: PILL_TOP, height: PILL_H, left: pillLeft, width: pillW, opacity: pillO, scaleX: pillSX, scaleY: pillSY }}
        onClick={() => skip.current()}
        aria-label={ariaLabel}
      >
        <span className="ri__token">
          {icon}
        </span>

        <motion.span
          className="ri__balance"
          initial={{ opacity: 0, filter: 'blur(6px)', x: -6 }}
          animate={showContent ? { opacity: 1, filter: 'blur(0px)', x: 0 } : { opacity: 0, filter: 'blur(6px)', x: -6 }}
          transition={{ duration: showContent ? 0.3 : 0.1, delay: showContent && phase === 'content' ? 0.06 : 0, ease: [0.22, 1, 0.36, 1] }}
        >
          {main(phase === 'count' || phase === 'exit')}
        </motion.span>

        <motion.span
          className="ri__meta"
          initial={{ opacity: 0, filter: 'blur(4px)', y: 4 }}
          animate={showContent ? { opacity: 1, filter: 'blur(0px)', y: 0 } : { opacity: 0, filter: 'blur(4px)', y: 4 }}
          transition={{ duration: showContent ? 0.28 : 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="ri__label">{label}</span>
          <span className="ri__amount">{value}</span>
        </motion.span>
      </motion.button>
    </div>
  );
}

/** Check-in reward (Figma 3387:66587): token drop + balance rolling to the new total. */
export function RewardIsland({ preview }: { preview?: RewardPreview } = {}) {
  const { state, pendingReward, pendingIndex, collect, closeRewardPreview } = useDailyReward();
  const amount = preview ? preview.amount : pendingReward;
  const index = preview ? preview.index : pendingIndex;
  const fromBalance = useRef(state.balance).current;
  const toBalance = fromBalance + amount;
  const label = `${['1st', '2nd', '3rd'][index] ?? '1st'} Check-in`;
  return (
    <IslandDrop
      icon={<AtokToken size={32} spinning={false} />}
      main={(play) => (
        <Odometer from={fromBalance} to={toBalance} format={formatBalance} play={play} duration={0.7} stagger={0.07} />
      )}
      label={label}
      value={`+${formatAtok(amount)}`}
      ariaLabel={`${label}: +${formatAtok(amount)} ATOK. Balance ${formatBalance(toBalance)}`}
      onDone={preview ? closeRewardPreview : collect}
    />
  );
}

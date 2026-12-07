import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import arrow from '../../../assets/position-arrow.svg';
import { UnlockLock } from '../../../components/UnlockLock';
import { Walker } from '../../../components/Walker';
import { useDailyReward, type DistanceNoti } from '../store';

/**
 * "Distance bonus – Atok Dynamic" (Figma section 3391:67504, frames "Bonus Noti appear"
 * 3379:57467 → "Animation - Running" 3379:58432 → "Unlocked bonus" 3379:55360).
 *
 * In-app notification, inspired by the Dynamic Island, shown when walking crosses a
 * distance milestone (4 / 8 / 12 km):
 *  1. the island under the status bar morphs into the 350×120 card;
 *  2. the position arrow runs along the 3-segment track and the green fill follows it;
 *  3. on reaching the milestone the stop lights up and the lock pops open (motion from
 *     the user's lock video, 07/12);
 *  4. short hold, then the card shrinks back into the island (tap to close sooner).
 */

const ISLAND = { left: 133, top: 11, width: 124, height: 36, radius: 18 };
const CARD = { left: 20, top: 56, width: 350, height: 120, radius: 24 };

// Track geometry (Figma "Progress", 310 wide): 3 segments of 94 with 10px stops between.
const SEG_X = [0, 108, 216];
const SEG_W = 94;
const STOP_X = [96, 204]; // left of each 10px stop
/** km → x on the track; milestones land on the centre of their stop (or the track end). */
const KM_PTS = [0, 4, 8, 12];
const X_PTS = [0, STOP_X[0] + 5, STOP_X[1] + 5, 310];

const HOLD_S = 1.5;
const sleep = (s: number) => new Promise<void>((r) => window.setTimeout(r, s * 1000));

export function DistanceIsland({ noti }: { noti: DistanceNoti }) {
  const { rules, closeDistanceNoti, releaseStat } = useDailyReward();
  const tier = rules.distanceTiers[noti.tier];
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(false);
  const [reached, setReached] = useState(false);
  const skip = useRef<() => void>(() => {});

  const km = useMotionValue(noti.fromKm);
  const x = useTransform(km, KM_PTS, X_PTS);
  // the arrow's tip (x 18.98 in its 22.38-wide SVG) sits on the current position
  const arrowX = useTransform(x, (v) => Math.max(-6.7, v - 18.98));

  useEffect(() => {
    let cancelled = false;
    let resolveSkip: () => void = () => {};
    const skipped = new Promise<void>((r) => (resolveSkip = r));
    skip.current = () => resolveSkip();
    const anims: { stop: () => void }[] = [];

    const run = async () => {
      setOpen(true);
      await sleep(0.16);
      if (cancelled) return;
      setContent(true);
      await sleep(0.26);
      if (cancelled) return;

      // run to the milestone
      const target = Math.max(noti.toKm, tier.km);
      const toStop = animate(km, tier.km, { duration: 1.1, ease: [0.42, 0, 0.25, 1] });
      anims.push(toStop);
      await Promise.race([toStop.then(() => {}), skipped]);
      if (cancelled) return;
      km.set(tier.km);
      setReached(true);
      releaseStat('distance'); // the Distance tile updates at the unlock moment
      // if the walk already went past the milestone, keep creeping on a little
      if (target > tier.km) anims.push(animate(km, Math.min(target, 12), { duration: 0.5, ease: 'easeOut', delay: 0.5 }));

      await Promise.race([sleep(HOLD_S), skipped]);
      if (cancelled) return;
      setContent(false);
      await sleep(0.1);
      setOpen(false);
      await sleep(0.42);
      if (cancelled) return;
      closeDistanceNoti();
    };
    void run();
    return () => {
      cancelled = true;
      anims.forEach((a) => a.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noti.id]);

  const box = open ? CARD : ISLAND;

  return (
    <div className="di" aria-live="polite">
      <motion.button
        type="button"
        className="di__card"
        initial={{ ...ISLAND, borderRadius: ISLAND.radius, opacity: 0, scale: 0.6 }}
        animate={{
          left: box.left,
          top: box.top,
          width: box.width,
          height: box.height,
          borderRadius: box.radius,
          opacity: 1,
          scale: 1,
        }}
        exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.18 } }}
        transition={{ type: 'spring', stiffness: open ? 360 : 460, damping: open ? 30 : 38, opacity: { duration: 0.12 } }}
        onClick={() => skip.current()}
        aria-label={`${tier.percent}% distance bonus ${reached ? 'unlocked' : 'in progress'}`}
      >
        <motion.div
          className="di__content"
          initial={false}
          animate={content ? { opacity: 1, filter: 'blur(0px)', y: 0 } : { opacity: 0, filter: 'blur(6px)', y: -4 }}
          transition={{ duration: content ? 0.26 : 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="di__top">
            <span className="di__runner">
              <Walker walking={content && !reached} />
            </span>
            <span className="di__title">{tier.percent}% Bonus</span>
            <span className="di__lock">
              <UnlockLock unlocked={reached} />
            </span>
          </div>

          <div className="di__progress">
            <div className="di__track">
              {SEG_X.map((sx, i) => (
                <Segment key={i} x={x} start={sx} />
              ))}
              {STOP_X.map((sx, i) => (
                <Stop key={i} left={sx} lit={reached && noti.tier === i ? 'now' : i < noti.tier ? 'done' : 'off'} />
              ))}
              <motion.img
                className="di__arrow"
                src={arrow}
                width={22.38}
                height={18.7}
                alt=""
                style={{ x: arrowX }}
              />
            </div>
            <div className="di__labels">
              {rules.distanceTiers.map((t) => (
                <span key={t.km}>{t.km} Km</span>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.button>
    </div>
  );
}

function Segment({ x, start }: { x: MotionValue<number>; start: number }) {
  const scaleX = useTransform(x, (v) => Math.max(0, Math.min(1, (v - start) / SEG_W)));
  return (
    <span className="di__seg" style={{ left: start, width: SEG_W }}>
      <motion.span className="di__fill" style={{ scaleX }} />
    </span>
  );
}

function Stop({ left, lit }: { left: number; lit: 'off' | 'done' | 'now' }) {
  return (
    <motion.span
      className={`di__stop ${lit !== 'off' ? 'is-lit' : ''}`}
      style={{ left }}
      initial={false}
      animate={lit === 'now' ? { scale: [1, 1.7, 1] } : { scale: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      {lit === 'now' && (
        <motion.span
          className="di__ripple"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 3.2, opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      )}
    </motion.span>
  );
}

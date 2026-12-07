import { motion } from 'motion/react';

/**
 * 20px line lock (Figma icon-lock-01-line) split into body, shackle and keyhole so it can
 * play the unlock motion from the user's reference video (07/12, v2):
 *  - the shackle lifts out of the body,
 *  - then flips 180° around its RIGHT leg (seen edge-on half-way, like a 3D turn) so it
 *    ends up swung open to the right,
 *  - while the body slides a little to the left to keep the icon balanced and the keyhole
 *    turns like a key,
 *  - small overshoot, then it settles open.
 */
const BODY =
  'M5 6.6667H15A3.3333 3.3333 0 0 1 18.3333 10V15.8333A3.3333 3.3333 0 0 1 15 19.1667H5A3.3333 3.3333 0 0 1 1.6667 15.8333V10A3.3333 3.3333 0 0 1 5 6.6667Z' +
  'M5 8.3333A1.6667 1.6667 0 0 0 3.3333 10V15.8333A1.6667 1.6667 0 0 0 5 17.5H15A1.6667 1.6667 0 0 0 16.6667 15.8333V10A1.6667 1.6667 0 0 0 15 8.3333Z';
const SHACKLE =
  'M5 6.9V5.8333A5 5 0 0 1 15 5.8333V6.9H13.3333V5.8333A3.3333 3.3333 0 0 0 6.6667 5.8333V6.9Z';

// shackle bbox spans x 5 → 15; its right leg centre (x 14.17) is the flip axis
const PIVOT_X = (14.1667 - 5) / 10;
const DUR = 0.62;

export function UnlockLock({ unlocked, size = 20 }: { unlocked: boolean; size?: number }) {
  const play = (times: number[]) => ({ duration: DUR, times, ease: 'easeInOut' as const });
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden style={{ overflow: 'visible' }}>
      <motion.g
        initial={false}
        animate={unlocked ? { x: [0, 0, -3.4, -2.9] } : { x: 0 }}
        transition={unlocked ? play([0, 0.15, 0.72, 1]) : { duration: 0 }}
      >
        <motion.path
          d={SHACKLE}
          fill="#fff"
          style={{ originX: PIVOT_X, originY: 1 }}
          initial={false}
          animate={
            unlocked
              ? { y: [0, -2.2, -2.2, -1.5, -1.7], scaleX: [1, 1, -1.06, -0.98, -1] }
              : { y: 0, scaleX: 1 }
          }
          transition={unlocked ? play([0, 0.16, 0.68, 0.86, 1]) : { duration: 0 }}
        />
        <path d={BODY} fill="#fff" fillRule="evenodd" />
        <motion.rect
          x={8.8}
          y={11.5}
          width={2.4}
          height={3.6}
          rx={1.2}
          fill="#fff"
          style={{ originX: 0.5, originY: 0.5 }}
          initial={false}
          animate={unlocked ? { rotate: [0, 0, -62, -50] } : { rotate: 0 }}
          transition={unlocked ? play([0, 0.2, 0.75, 1]) : { duration: 0 }}
        />
      </motion.g>
    </svg>
  );
}

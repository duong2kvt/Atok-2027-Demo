import { animate, motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { useEffect } from 'react';

/**
 * Walking-in-place figure for the distance notification (replaces the static runner glyph
 * of Figma "Frame" 3379:59517 – same #40E7AD colour and ~13×28 silhouette in a 32px box).
 * Legs (thigh + shin with a bending knee) and arms swing in a walk cycle; when `walking`
 * turns off the figure eases back to a standing pose.
 */
const C = '#40E7AD';
const T = 0.72; // seconds per stride (two steps)
const HIP = { x: 16, y: 17.4 };
const SHOULDER = { x: 16.6, y: 10.4 };
const THIGH = 6;
const SHIN = 6.4;
const ARM = 6.2;
const D2R = Math.PI / 180;

const pt = (o: { x: number; y: number }, len: number, deg: number) => ({
  x: o.x + len * Math.sin(deg * D2R),
  y: o.y + len * Math.cos(deg * D2R),
});

function legPath(phase: number, amp: number, side: 1 | -1) {
  const s = Math.sin(phase) * side;
  const c = Math.cos(phase) * side;
  const thigh = 26 * s * amp; // + = forward (figure faces right)
  const bend = -38 * Math.max(0, c) * amp; // knee folds back while the leg swings forward
  const knee = pt(HIP, THIGH, thigh);
  const foot = pt(knee, SHIN, thigh + bend);
  return `M${HIP.x} ${HIP.y}L${knee.x.toFixed(2)} ${knee.y.toFixed(2)}L${foot.x.toFixed(2)} ${foot.y.toFixed(2)}`;
}

function armPath(phase: number, amp: number, side: 1 | -1) {
  const a = -30 * Math.sin(phase) * side * amp + 6;
  const elbow = pt(SHOULDER, ARM * 0.55, a);
  const hand = pt(elbow, ARM * 0.5, a + 28 * amp + 10);
  return `M${SHOULDER.x} ${SHOULDER.y}L${elbow.x.toFixed(2)} ${elbow.y.toFixed(2)}L${hand.x.toFixed(2)} ${hand.y.toFixed(2)}`;
}

export function Walker({ walking, size = 32 }: { walking: boolean; size?: number }) {
  const phase = useMotionValue(0);
  const amp = useMotionValue(walking ? 1 : 0);

  useEffect(() => {
    const a = animate(amp, walking ? 1 : 0, { duration: walking ? 0.2 : 0.35, ease: 'easeOut' });
    return () => a.stop();
  }, [walking, amp]);

  useAnimationFrame((_, delta) => {
    if (amp.get() > 0.001) phase.set(phase.get() + (delta / 1000) * ((2 * Math.PI) / T));
  });

  const bob = useTransform(() => -0.9 * Math.abs(Math.cos(phase.get())) * amp.get());
  const legA = useTransform(() => legPath(phase.get(), amp.get(), 1));
  const legB = useTransform(() => legPath(phase.get(), amp.get(), -1));
  const armA = useTransform(() => armPath(phase.get(), amp.get(), -1));
  const armB = useTransform(() => armPath(phase.get(), amp.get(), 1));

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden style={{ overflow: 'visible' }}>
      <motion.g style={{ y: bob }}>
        {/* far limbs slightly dimmed for depth */}
        <Limb d={armB} width={2.8} opacity={0.7} />
        <Limb d={legB} width={3.6} opacity={0.7} />
        {/* torso + head */}
        <path d={`M${SHOULDER.x} ${SHOULDER.y - 1}L${HIP.x} ${HIP.y}`} stroke={C} strokeWidth={5} strokeLinecap="round" />
        <circle cx={17.2} cy={4.4} r={3.2} fill={C} />
        <Limb d={legA} width={3.6} />
        <Limb d={armA} width={2.8} />
      </motion.g>
    </svg>
  );
}

function Limb({ d, width, opacity = 1 }: { d: MotionValue<string>; width: number; opacity?: number }) {
  return (
    <motion.path
      d={d}
      stroke={C}
      strokeOpacity={opacity}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

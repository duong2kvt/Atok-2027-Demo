import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Confetti burst for the reward screen (Demo 02).
 * Motion (unchanged, from the reference Lottie recording 02/12): one fountain fires from
 * the bottom centre, the pieces bloom into a cloud near the top, then drift down slowly
 * with a paper-like flutter.
 * Pieces (02/12): the curled-paper flakes from Figma "Confetti 2" (node 3332:83200) –
 * the exact vector outlines, normalised to a unit box, in the six Figma fills.
 * Motion is time-based (px/s) with exponential drag, so it stays smooth at any frame rate.
 */

/** Figma "Confetti 2" fills, weighted by how often each appears in the frame. */
const PALETTE: { color: string; weight: number }[] = [
  { color: '#F74F9E', weight: 31 }, // pink
  { color: '#FF5257', weight: 30 }, // red
  { color: '#A550A7', weight: 23 }, // purple
  { color: '#FFC700', weight: 22 }, // yellow
  { color: '#61BA47', weight: 22 }, // green
  { color: '#007AFF', weight: 22 }, // blue
];

/** Flake outlines from Figma "Confetti 2" (vectors 2997:13135…), centred and scaled to a 1×1 box. */
const FLAKE_PATHS = [
  'M0.44 0.12C0.18 -0.08 0.04 -0.22 -0.14 -0.5C-0.28 -0.41 -0.38 -0.32 -0.44 -0.17C-0.33 0.02 -0.15 0.24 0.11 0.5C0.18 0.27 0.25 0.17 0.44 0.12Z',
  'M0.49 0.03C0.17 -0.13 0 -0.24 -0.25 -0.5C-0.38 -0.38 -0.46 -0.25 -0.49 -0.09C-0.34 0.1 -0.11 0.28 0.23 0.5C0.26 0.24 0.31 0.12 0.49 0.03Z',
  'M0.17 -0.5C0 -0.5 -0.1 -0.42 -0.24 -0.3C-0.24 -0.12 -0.26 0.02 -0.24 0.17C-0.05 0.22 0.06 0.3 0.2 0.5C0.26 0.1 0.24 -0.13 0.17 -0.5Z',
  'M-0.5 -0.02C-0.45 0.15 -0.34 0.23 -0.18 0.34C0.01 0.29 0.15 0.27 0.3 0.2C0.29 0 0.33 -0.14 0.5 -0.34C0.08 -0.29 -0.14 -0.2 -0.5 -0.02Z',
  'M-0.37 0.41C-0.21 0.5 -0.08 0.48 0.11 0.45C0.21 0.29 0.3 0.18 0.37 0.03C0.23 -0.11 0.16 -0.24 0.15 -0.5C-0.12 -0.18 -0.23 0.03 -0.37 0.41Z',
  'M0.06 -0.47C-0.11 -0.18 -0.24 -0.02 -0.5 0.21C-0.39 0.34 -0.28 0.43 -0.12 0.47C0.07 0.34 0.27 0.12 0.5 -0.19C0.25 -0.23 0.13 -0.29 0.06 -0.47Z',
  'M0.3 -0.32C0.01 -0.18 -0.17 -0.12 -0.5 -0.08C-0.48 0.08 -0.44 0.21 -0.34 0.32C-0.12 0.32 0.15 0.25 0.5 0.13C0.33 -0.03 0.26 -0.14 0.3 -0.32Z',
  'M-0.29 0.45C-0.13 0.5 -0.01 0.45 0.16 0.38C0.21 0.2 0.27 0.08 0.29 -0.07C0.12 -0.17 0.03 -0.27 -0.04 -0.5C-0.21 -0.14 -0.25 0.08 -0.29 0.45Z',
  'M0.43 0.33C0.5 0.17 0.47 0.05 0.41 -0.14C0.24 -0.21 0.13 -0.28 -0.02 -0.33C-0.14 -0.17 -0.26 -0.09 -0.5 -0.05C-0.16 0.17 0.06 0.24 0.43 0.33Z',
  'M-0.5 0.08C-0.15 0.16 0.04 0.24 0.34 0.44C0.44 0.29 0.5 0.15 0.49 -0.02C0.3 -0.17 0.03 -0.3 -0.35 -0.44C-0.32 -0.18 -0.34 -0.04 -0.5 0.08Z',
  'M-0.43 0.36C-0.28 0.49 -0.14 0.5 0.07 0.5C0.21 0.35 0.33 0.25 0.43 0.11C0.3 -0.08 0.26 -0.23 0.3 -0.5C-0.05 -0.22 -0.21 -0.01 -0.43 0.36Z',
  'M0.29 0.39C0.2 0.06 0.18 -0.14 0.2 -0.48C0.03 -0.5 -0.11 -0.48 -0.25 -0.4C-0.29 -0.17 -0.27 0.12 -0.22 0.5C-0.02 0.35 0.11 0.31 0.29 0.39Z',
];
let FLAKES: Path2D[] | null = null;
const flakes = () => (FLAKES ??= FLAKE_PATHS.map((d) => new Path2D(d)));

type P = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  shape: number;
  color: string;
  size: number;
  rot: number;
  vr: number;
  flip: number;
  vflip: number;
  swayPhase: number;
  swayAmp: number;
  swayFreq: number;
  drag: number;
  delay: number;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
function weighted<T extends { weight: number }>(list: T[]): T {
  const total = list.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const i of list) if ((r -= i.weight) <= 0) return i;
  return list[list.length - 1];
}

export function Confetti({ play = true }: { play?: boolean }) {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  // size to the screen it sits in (390 × the phone's current height)
  useLayoutEffect(() => {
    const host = ref.current?.parentElement;
    setBox({ width: host?.clientWidth || 390, height: host?.clientHeight || 844 });
  }, []);

  useEffect(() => {
    if (!play || !box) return;
    const { width, height } = box;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const shapes = flakes();
    const parts: P[] = [];
    const COUNT = 120;
    for (let i = 0; i < COUNT; i++) {
      // Fountain from the bottom centre, fanned ±32° around vertical.
      const angle = -Math.PI / 2 + rand(-0.62, 0.62) * (0.5 + Math.random() * 0.5);
      const speed = rand(2100, 3300);
      parts.push({
        x: width / 2 + rand(-14, 14),
        y: height + rand(0, 20),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        shape: Math.floor(Math.random() * FLAKE_PATHS.length),
        color: weighted(PALETTE).color,
        size: rand(12, 19),
        rot: rand(0, Math.PI * 2),
        vr: rand(-4, 4),
        flip: rand(0, Math.PI * 2),
        vflip: rand(3, 7),
        swayPhase: rand(0, Math.PI * 2),
        swayAmp: rand(12, 34),
        swayFreq: rand(1.4, 2.6),
        drag: rand(3.2, 3.7),
        delay: rand(0, 0.08),
      });
    }

    const GRAVITY = 520; // px/s² – light, so the cloud hangs before falling
    const TERMINAL = 150; // px/s – slow paper fall
    const start = performance.now();
    let last = start;
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const elapsed = (now - start) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;

      for (const p of parts) {
        if (elapsed < p.delay) {
          alive++;
          continue;
        }
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy = p.vy * k + GRAVITY * dt;
        if (p.vy > TERMINAL) p.vy += (TERMINAL - p.vy) * Math.min(1, 5 * dt);
        p.swayPhase += p.swayFreq * dt;
        // flutter sideways only once the piece is falling
        const falling = Math.max(0, Math.min(1, p.vy / TERMINAL));
        p.x += p.vx * dt + Math.cos(p.swayPhase) * p.swayAmp * dt * falling;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.flip += p.vflip * dt;

        if (p.y > height + 30) continue;
        alive++;

        const flat = Math.max(0.2, Math.abs(Math.cos(p.flip)));
        const life = elapsed - p.delay;
        const pop = Math.min(1, life / 0.15);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(pop * p.size, flat * pop * p.size);
        ctx.fillStyle = p.color;
        ctx.fill(shapes[p.shape]);
      }

      if (alive > 0 && elapsed < 7) raf = requestAnimationFrame(tick);
      else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [box, play]);

  return <canvas ref={ref} className="confetti-canvas" style={box ?? undefined} aria-hidden />;
}

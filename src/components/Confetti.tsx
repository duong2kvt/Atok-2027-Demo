import { useEffect, useRef } from 'react';

/**
 * Confetti burst for the reward screen (Demo 02).
 * Matches the reference Lottie (screen recording 02/12): one fountain fires from the
 * bottom centre, the pieces bloom into a cloud near the top, then the whole cloud
 * drifts down slowly with a paper-like flutter. Pieces are small mixed shapes –
 * stars, squares, rectangles, dots, ovals and thin strips – in red / pink / cyan,
 * with a few salmon, green and purple accents.
 * Motion is time-based (px/s) with exponential drag, so it stays smooth at any frame rate.
 */

type Kind = 'star' | 'square' | 'rect' | 'dot' | 'oval' | 'strip';

const PALETTE: { color: string; weight: number }[] = [
  { color: '#E8263D', weight: 26 }, // red
  { color: '#F25CB4', weight: 22 }, // pink
  { color: '#22D6EA', weight: 24 }, // cyan
  { color: '#F28C8C', weight: 10 }, // salmon
  { color: '#4FB083', weight: 10 }, // green
  { color: '#8E4FD6', weight: 8 }, // purple
];

const KINDS: { kind: Kind; weight: number }[] = [
  { kind: 'rect', weight: 26 },
  { kind: 'star', weight: 18 },
  { kind: 'dot', weight: 14 },
  { kind: 'oval', weight: 12 },
  { kind: 'strip', weight: 18 },
  { kind: 'square', weight: 12 },
];

type P = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: Kind;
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

function starPath(r: number) {
  const p = new Path2D();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}
const STAR = starPath(1);

function draw(ctx: CanvasRenderingContext2D, p: P) {
  const s = p.size;
  switch (p.kind) {
    case 'star':
      ctx.scale(s * 0.75, s * 0.75);
      ctx.fill(STAR);
      break;
    case 'square':
      ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
      break;
    case 'rect':
      ctx.fillRect(-s * 0.55, -s * 0.38, s * 1.1, s * 0.76);
      break;
    case 'strip':
      ctx.fillRect(-s * 0.18, -s * 0.75, s * 0.36, s * 1.5);
      break;
    case 'dot':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'oval':
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.55, s * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
}

export function Confetti({ width = 390, height = 844, play = true }: { width?: number; height?: number; play?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!play) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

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
        kind: weighted(KINDS).kind,
        color: weighted(PALETTE).color,
        size: rand(7, 12),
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

        const flat = p.kind === 'dot' || p.kind === 'star' ? 1 : Math.max(0.2, Math.abs(Math.cos(p.flip)));
        const life = elapsed - p.delay;
        const pop = Math.min(1, life / 0.15);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(pop, flat * pop);
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = p.color;
        draw(ctx, p);
      }

      if (alive > 0 && elapsed < 7) raf = requestAnimationFrame(tick);
      else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [width, height, play]);

  return <canvas ref={ref} className="confetti-canvas" style={{ width, height }} aria-hidden />;
}

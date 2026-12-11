import { motion } from 'motion/react';
import { useMemo } from 'react';

const ROW = 1.3; // em – row height of a digit (must match .odo CSS)

/**
 * Rolling-digit balance (reference: "Text animation" video, 07/12).
 * Every digit that changes spins upward like an odometer, counting from the old value to
 * the new one. Lower-order digits spin longer and settle later, so the number locks in
 * from left to right. Moving digits are dimmed + slightly blurred, then snap to white.
 *
 * `decimals` must match the formatter – digits are mapped to place values by counting
 * from the right of the formatted string.
 */
export function Odometer({
  from,
  to,
  format,
  decimals = 4,
  play,
  duration = 1.1,
  stagger = 0.12,
  className,
}: {
  from: number;
  to: number;
  format: (v: number) => string;
  decimals?: number;
  play: boolean;
  duration?: number;
  stagger?: number;
  className?: string;
}) {
  const cols = useMemo(() => buildColumns(from, to, format, decimals), [from, to, format, decimals]);
  const moving = cols.filter((c) => c.kind === 'digit' && c.dist > 0);
  // the leftmost moving digit settles first; each place to the right adds `stagger`
  const order = new Map(moving.map((c, i) => [c, i]));

  return (
    <span className={`odo ${className ?? ''}`} aria-label={format(play ? to : from)}>
      {cols.map((c, i) => {
        if (c.kind === 'char') {
          if (c.lead) {
            return (
              <motion.span
                key={i}
                className="odo__char odo__lead"
                aria-hidden
                initial={false}
                animate={{ maxWidth: play ? '0.6em' : '0em', opacity: play ? 1 : 0 }}
                transition={{ duration: play ? 0.35 : 0, ease: 'easeOut' }}
              >
                {c.char}
              </motion.span>
            );
          }
          return (
            <span key={i} className="odo__char" aria-hidden>
              {c.char}
            </span>
          );
        }
        if (c.dist === 0) {
          return (
            <span key={i} className="odo__char" aria-hidden>
              {c.to}
            </span>
          );
        }
        const k = order.get(c) ?? 0;
        const d = duration + k * stagger;
        const steps = c.from + c.dist; // index of the final digit in the strip
        const Wrap = c.lead ? motion.span : 'span';
        const leadProps = c.lead
          ? {
              initial: false,
              animate: { maxWidth: play ? '0.8em' : '0em' },
              transition: { duration: play ? 0.35 : 0, ease: 'easeOut' as const },
            }
          : {};
        return (
          <Wrap key={i} className={`odo__col ${c.lead ? 'odo__lead' : ''}`} aria-hidden {...leadProps}>
            <span className="odo__sizer">0</span>
            <motion.span
              className="odo__strip"
              initial={false}
              animate={
                play
                  ? {
                      y: `${-steps * ROW}em`,
                      color: ['#9a9a9a', '#9a9a9a', '#ffffff'],
                      filter: ['blur(0px)', 'blur(1.2px)', 'blur(0px)'],
                    }
                  : { y: `${-c.from * ROW}em`, color: '#ffffff', filter: 'blur(0px)' }
              }
              transition={
                play
                  ? {
                      y: { duration: d, ease: [0.25, 0.1, 0.12, 1] },
                      color: { duration: d, times: [0, 0.8, 1] },
                      filter: { duration: d, times: [0, 0.35, 1] },
                    }
                  : { duration: 0 }
              }
            >
              {Array.from({ length: steps + 1 }, (_, n) => (
                <span key={n}>{c.lead && n === 0 ? '\u00a0' : n % 10}</span>
              ))}
            </motion.span>
          </Wrap>
        );
      })}
    </span>
  );
}

type Col = { kind: 'char'; char: string; lead?: boolean } | { kind: 'digit'; from: number; to: number; dist: number; lead?: boolean };

function buildColumns(from: number, to: number, format: (v: number) => string, decimals: number): Col[] {
  const a = format(from);
  const b = format(to);
  const scale = 10 ** decimals;
  const F = Math.round(from * scale);
  const T = Math.round(to * scale);
  const pad = Math.max(0, b.length - a.length);
  const aa = ' '.repeat(pad) + a;

  const cols: Col[] = [];
  let place = 0; // 0 = right-most digit
  for (let i = b.length - 1; i >= 0; i--) {
    const ch = b[i];
    if (!/\d/.test(ch)) {
      cols.unshift({ kind: 'char', char: ch, lead: aa[i] === ' ' } as Col);
      continue;
    }
    const p = 10 ** place;
    const ticks = Math.floor(T / p) - Math.floor(F / p);
    const lead = !/\d/.test(aa[i] ?? '');
    const fromDigit = lead ? 0 : Number(aa[i]);
    const toDigit = Number(ch);
    let dist = 0;
    if (ticks > 0) {
      // roll forward to the new digit; add whole extra turns for low-order places that
      // ticked over many times (capped so it stays readable)
      const base = (toDigit - fromDigit + 10) % 10;
      const turns = ticks >= 10 ? Math.min(3, Math.floor(Math.log10(ticks))) : 0;
      dist = base + turns * 10;
      if (dist === 0) dist = 10;
    }
    cols.unshift({ kind: 'digit', from: fromDigit, to: toDigit, dist, lead });
    place++;
  }
  return cols;
}

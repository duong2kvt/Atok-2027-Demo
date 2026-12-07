import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import { useEffect } from 'react';
import tokenActive from '../../../assets/mark-token-active.svg';
import tokenDisabled from '../../../assets/mark-token-disabled.svg';
import checkLine from '../../../assets/icon-check-line.svg';
import gradAssets from '../../../assets/stat-gradient-assets.svg';
import gradAvatar from '../../../assets/stat-gradient-avatar.svg';
import gradDistance from '../../../assets/stat-gradient-distance.svg';
import badgeHot from '../../../assets/stat-badge-hot.svg';
import { AnimatedNumber, Button } from '../../../components/primitives';
import { formatAtok, formatDuration, formatKm } from '../../../lib/format';
import { avatarPercent, distancePercent, firstReward, segmentFill, todayTotal } from '../engine';
import { useDailyReward } from '../store';

/**
 * Daily reward card – Demo 02, Figma "Demo Home 02" (3332:82175):
 * 1st Check-in 3315:52929 · Waiting 3318:66318 · 2nd Active 3315:54791 · 3rd Active 3323:67225.
 */
export function DailyRewardCardV2() {
  const { now, state, phase, rules, checkIn, openPage, heldStats, statPulse } = useDailyReward();
  // While a bonus notification is playing the tiles keep the old value; they switch (with a
  // pulse) when the notification reveals the new bonus.
  const avatarLevel = heldStats.avatarLevel ?? state.avatarLevel;
  const distanceKm = heldStats.distanceKm ?? state.distanceKm;
  const n = state.checkIns.length;

  let label = 'Check-in';
  let enabled = false;
  if (phase.kind === 'ready') enabled = true;
  else if (phase.kind === 'cooldown') label = `Next Check-in: ${formatDuration(phase.unlockAt - now)}`;
  else if (phase.kind === 'distance') label = `Reach ${rules.distanceTiers[0].km} Km to check-in`;
  else label = `New rewards in ${formatDuration(phase.resetAt - now)}`;
  const labelKey = label.startsWith('Next') ? 'next' : label.startsWith('New') ? 'new' : label;

  const amounts = [
    formatAtok(n >= 1 ? state.checkIns[0].amount : firstReward({ ...state, avatarLevel }, rules)),
    formatAtok(n >= 2 ? state.checkIns[1].amount : rules.base),
    n >= 3 ? formatAtok(state.checkIns[2].amount) : '???',
  ];
  const markState = (i: number): MarkState =>
    i < n ? 'completed' : i === n && phase.kind === 'ready' ? 'active' : 'disabled';

  return (
    <section className="dr3" aria-label="Daily reward">
      <div className="dr3__top">
        <p className="dr3__label">ATOK collected today</p>
        <p className="dr3__amount">
          <AnimatedNumber value={todayTotal(state)} format={formatAtok} />
        </p>
      </div>

      <div className="dr3__progress" role="img" aria-label={`${n} of 3 check-ins done`}>
        <Mark state={markState(0)} col={1} />
        <Line fill={segmentFill(state, phase, now, 0)} col="2 / span 2" />
        <Mark state={markState(1)} col={4} />
        <Line fill={segmentFill(state, phase, now, 1)} col="5 / span 2" />
        <Mark state={markState(2)} col={7} />
        {amounts.map((a, i) => (
          <span key={i} className={`dr3__amt dr3__amt--${i}`}>
            {a}
          </span>
        ))}
      </div>

      <div className="dr3__row">
        <StatTile kind="assets" onClick={() => openPage('assets')} badge>
          <span className="stat__value">{formatAtok(rules.base)}</span>
          <Sub label="Assets" value={`${rules.digitalEditions} DE`} />
        </StatTile>
        <StatTile kind="avatar" onClick={() => openPage('avatar')} pulse={statPulse.avatar}>
          <Ring percent={avatarPercent(avatarLevel)} value={avatarLevel / 100} color="#0F73FF" pulse={statPulse.avatar} />
          <Sub label="Avatar" value={`Level ${avatarLevel}`} />
        </StatTile>
        <StatTile kind="distance" onClick={() => openPage('distance')} pulse={statPulse.distance}>
          <TierRing km={distanceKm} percent={distancePercent(distanceKm, rules)} tiers={rules.distanceTiers} pulse={statPulse.distance} />
          <Sub label="Distance" value={`${formatKm(distanceKm)} Km`} />
        </StatTile>
      </div>

      <div className="dr3__bottom">
        <Button className={`cta ${enabled ? '' : 'is-disabled'}`} disabled={!enabled} onClick={checkIn}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={labelKey}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'inline-block' }}
            >
              {label}
            </motion.span>
          </AnimatePresence>
        </Button>
      </div>
    </section>
  );
}

/* ---------------- Check-in progress (Figma "Mark" 3315:52002) ---------------- */

type MarkState = 'disabled' | 'active' | 'completed';

function Mark({ state, col }: { state: MarkState; col: number }) {
  return (
    <span className={`mark mark--${state}`} style={{ gridColumn: col }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {state === 'completed' ? (
          <motion.span
            key="done"
            className="mark__done"
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 20 }}
          >
            <img src={checkLine} width={12} height={12} alt="" />
          </motion.span>
        ) : (
          <motion.img
            key={state}
            src={state === 'active' ? tokenActive : tokenDisabled}
            width={20}
            height={20}
            alt=""
            initial={{ scale: 0.6, opacity: 0 }}
            animate={state === 'active' ? { scale: [1, 1.12, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
            transition={
              state === 'active'
                ? { scale: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.2 } }
                : { duration: 0.2 }
            }
          />
        )}
      </AnimatePresence>
    </span>
  );
}

function Line({ fill, col }: { fill: number; col: string }) {
  return (
    <span className="dr3__line" style={{ gridColumn: col }}>
      <span className="dr3__track">
        <motion.span
          className="dr3__fill"
          initial={false}
          animate={{ scaleX: fill }}
          transition={{ type: 'spring', stiffness: 120, damping: 24 }}
        />
      </span>
    </span>
  );
}

/* ---------------- Stat tiles (Figma "Stat containner" 3315:55843) ---------------- */

const GRADIENT: Record<'assets' | 'avatar' | 'distance', { src: string; bg: string; inset: string }> = {
  assets: { src: gradAssets, bg: '#ffe0ee', inset: '-48.91% -27.55% -25.45% 0' },
  avatar: { src: gradAvatar, bg: '#cdf4ff', inset: '-55.69% -51.79% -25.45% -1.73%' },
  distance: { src: gradDistance, bg: '#c2ffeb', inset: '-55.69% -51.79% -25.45% -1.73%' },
};

function StatTile({
  kind,
  onClick,
  badge = false,
  pulse = 0,
  children,
}: {
  kind: 'assets' | 'avatar' | 'distance';
  onClick: () => void;
  badge?: boolean;
  /** Increments when the tile's bonus goes up → a short celebratory bounce. */
  pulse?: number;
  children: React.ReactNode;
}) {
  const g = GRADIENT[kind];
  const controls = useAnimationControls();
  useEffect(() => {
    if (pulse) void controls.start({ scale: [1, 1.06, 0.985, 1], transition: { duration: 0.55, ease: 'easeOut', delay: 0.1 } });
  }, [pulse, controls]);
  return (
    <motion.button className={`stat stat--${kind}`} whileTap={{ scale: 0.96 }} animate={controls} onClick={onClick}>
      <span className="stat__block">
        <span className="stat__bg" style={{ background: g.bg }}>
          <img src={g.src} alt="" style={{ inset: g.inset }} />
          <span className="stat__glow" />
        </span>
        <span className="stat__main">{children}</span>
      </span>
      {badge && <img className="stat__badge" src={badgeHot} width={24} height={24} alt="" />}
    </motion.button>
  );
}

function Sub({ label, value }: { label: string; value: string }) {
  return (
    <span className="stat__sub">
      <span>{label}</span>
      <b>{value}</b>
    </span>
  );
}

const R = 22.56; // 2.88px stroke in a 48px box
const C = 2 * Math.PI * R;

/** Percent label that rolls up when it changes (old value slides out, new one in). */
function RingLabel({ percent }: { percent: number }) {
  return (
    <span className="ring48__label">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.b
          key={percent}
          initial={{ y: 14, opacity: 0, filter: 'blur(2px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: -14, opacity: 0, filter: 'blur(2px)' }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        >
          {percent}%
        </motion.b>
      </AnimatePresence>
    </span>
  );
}

/** Soft ring of light that expands once when the bonus goes up. */
function RingGlow({ pulse, color }: { pulse: number; color: string }) {
  if (!pulse) return null;
  return (
    <motion.span
      key={pulse}
      className="ring48__glow"
      style={{ borderColor: color, boxShadow: `0 0 12px ${color}` }}
      initial={{ scale: 0.85, opacity: 0.9 }}
      animate={{ scale: 1.45, opacity: 0 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
    />
  );
}

function Ring({ percent, value, color, pulse = 0 }: { percent: number; value: number; color: string; pulse?: number }) {
  return (
    <span className="ring48">
      <RingGlow pulse={pulse} color={color} />
      <svg width={48} height={48} viewBox="0 0 48 48" aria-hidden>
        <circle cx={24} cy={24} r={R} className="ring48__track" />
        <g transform="rotate(-90 24 24)">
          <motion.circle
            cx={24}
            cy={24}
            r={R}
            className="ring48__value"
            stroke={color}
            strokeDasharray={C}
            initial={false}
            animate={{ strokeDashoffset: C * (1 - value) }}
            transition={{ type: 'spring', stiffness: 120, damping: 22 }}
          />
        </g>
      </svg>
      <RingLabel percent={percent} />
    </span>
  );
}

function TierRing({ km, percent, tiers, pulse = 0 }: { km: number; percent: number; tiers: { km: number }[]; pulse?: number }) {
  const gap = 0.045 * C;
  const seg = C / 3 - gap;
  return (
    <span className="ring48">
      <RingGlow pulse={pulse} color="#40E7AD" />
      <svg width={48} height={48} viewBox="0 0 48 48" aria-hidden>
        {tiers.map((t, i) => {
          const from = i === 0 ? 0 : tiers[i - 1].km;
          const frac = Math.max(0, Math.min(1, (km - from) / (t.km - from)));
          const rot = -90 + i * 120 + (gap / C) * 180;
          return (
            <g key={t.km} transform={`rotate(${rot} 24 24)`}>
              <circle cx={24} cy={24} r={R} className="ring48__track" strokeDasharray={`${seg} ${C}`} />
              <motion.circle
                cx={24}
                cy={24}
                r={R}
                className="ring48__value"
                stroke="#40E7AD"
                initial={false}
                animate={{ strokeDasharray: `${seg * frac} ${C}`, opacity: frac > 0 ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 140, damping: 24 }}
              />
            </g>
          );
        })}
      </svg>
      <RingLabel percent={percent} />
    </span>
  );
}

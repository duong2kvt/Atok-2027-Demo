import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import { useEffect } from 'react';
import checkLine from '../../../assets/icon-check-line.svg';
import gradAssets from '../../../assets/stat-gradient-assets.svg';
import gradAvatar from '../../../assets/stat-gradient-avatar.svg';
import gradDistance from '../../../assets/stat-gradient-distance.svg';
import { AtokToken } from '../../../components/AtokToken';
import { AnimatedNumber } from '../../../components/primitives';
import { formatAtok2 as formatAtok, formatKm } from '../../../lib/format';
import { avatarPercent, distancePercent, distanceReward, firstReward, segmentFill, todayTotal } from '../engine';
import { useDailyReward } from '../store';

/**
 * Daily reward card – Demo 02, Figma "Demo Home 02" (3332:82175), UI update 11/12:
 * 1st Check-in 3315:52929 · Waiting 3318:66318 · 2nd Active 3315:54791 · 3rd Active 3323:67225,
 * components "Mark" 3315:52002, "Stat containner" 3315:55843, "Check-in button" 3602:81781.
 * Centred header, dark marks/lines with token amounts, badges on every stat tile and a
 * glossy black Check-in button that turns into a light "Next Check-in 03 | 59 | 59" pill.
 */
export function DailyRewardCardV2() {
  const { now, state, phase, rules, checkIn, openPage, heldStats, statPulse } = useDailyReward();
  // While a bonus notification is playing the tiles keep the old value; they switch (with a
  // pulse) when the notification reveals the new bonus.
  const avatarLevel = heldStats.avatarLevel ?? state.avatarLevel;
  const distanceKm = heldStats.distanceKm ?? state.distanceKm;
  const n = state.checkIns.length;

  const enabled = phase.kind === 'ready';
  const amounts = [
    formatAtok(n >= 1 ? state.checkIns[0].amount : firstReward({ ...state, avatarLevel }, rules)),
    formatAtok(n >= 2 ? state.checkIns[1].amount : rules.base),
    // 3rd = BDR × distance bonus %, known as soon as a distance tier is reached
    n >= 3
      ? formatAtok(state.checkIns[2].amount)
      : distancePercent(distanceKm, rules) > 0
        ? formatAtok(distanceReward(distanceKm, rules))
        : '???',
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
            <AtokToken size={16} spinning={false} />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={a}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {a}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </div>

      <div className="dr3__row">
        <StatTile kind="assets" onClick={() => openPage('assets')}>
          <span className="stat__value">
            <AtokToken size={20} spinning={false} />
            {formatAtok(rules.base)}
          </span>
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
        <CheckinButton phase={phase} now={now} enabled={enabled} onCheckIn={checkIn} tierKm={rules.distanceTiers[0].km} />
      </div>
    </section>
  );
}

/* ---------------- Check-in progress (Figma "Mark" 3315:52002) ---------------- */

type MarkState = 'disabled' | 'active' | 'completed';

function Mark({ state, col }: { state: MarkState; col: number }) {
  return (
    <span className={`mark mark--${state}`} style={{ gridColumn: col }}>
      <AnimatePresence initial={false}>
        {state === 'completed' && (
          <motion.span
            key="done"
            className="mark__done"
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.3, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          >
            <img src={checkLine} width={12} height={12} alt="" />
          </motion.span>
        )}
      </AnimatePresence>
      {state === 'active' && (
        <motion.span
          className="mark__ping"
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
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
  pulse = 0,
  children,
}: {
  kind: 'assets' | 'avatar' | 'distance';
  onClick: () => void;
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
      <StatBadge kind={kind} />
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
      <RingGlow pulse={pulse} color="#00CC85" />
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
                stroke="#00CC85"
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

/* ---------------- Stat badges (red flame / blue & green double chevron) ---------------- */

const BADGE: Record<'assets' | 'avatar' | 'distance', { fill: string; fold: string }> = {
  assets: { fill: '#E8263D', fold: '#940020' },
  avatar: { fill: '#0F73FF', fold: '#002559' },
  distance: { fill: '#00C993', fold: '#004835' },
};

function StatBadge({ kind }: { kind: 'assets' | 'avatar' | 'distance' }) {
  const c = BADGE[kind];
  return (
    <svg className="stat__badge" width={24} height={24} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M24 0V18.667H4V0H24Z" fill={c.fill} />
      <path d="M14 24L24 18.666H4L14 24Z" fill={c.fill} />
      <path d="M4 4H0L4 0V4Z" fill={c.fold} />
      {kind === 'assets' ? (
        <path
          d="M14.53 4.59C14.71 4.57 14.88 4.64 15.01 4.77C15.01 4.77 16.05 5.9 17.1 7.32C18.15 8.77 19.25 10.6 19.25 12.11C19.25 15.03 16.91 17.42 14 17.42C11.09 17.42 8.75 15.03 8.75 12.11C8.75 11.22 8.76 9.05 10.62 6.57L10.66 6.52C10.76 6.41 10.89 6.35 11.04 6.34C11.21 6.32 11.38 6.38 11.5 6.5L12.44 7.45L14.09 4.85L14.13 4.8C14.23 4.68 14.37 4.6 14.53 4.59ZM14.42 11.5C14.2 11.23 13.8 11.23 13.58 11.5C13.07 12.16 12.25 13.32 12.25 14.12C12.25 15.3 13.03 16.25 14 16.25C14.97 16.25 15.75 15.3 15.75 14.12C15.75 13.32 14.93 12.16 14.42 11.5Z"
          fill="#fff"
        />
      ) : (
        <path
          d="M10.5 9.6L14 6.6L17.5 9.6M10.5 13.6L14 10.6L17.5 13.6"
          stroke="#fff"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/* ---------------- Check-in button (Figma "Check-in button" 3602:81781) ---------------- */

function CheckinButton({
  phase,
  now,
  enabled,
  onCheckIn,
  tierKm,
}: {
  phase: ReturnType<typeof useDailyReward>['phase'];
  now: number;
  enabled: boolean;
  onCheckIn: () => void;
  tierKm: number;
}) {
  let mode: 'ready' | 'timer' | 'text' = 'ready';
  let label = 'Check-in';
  let ms = 0;
  if (phase.kind === 'cooldown') {
    mode = 'timer';
    label = 'Next Check-in';
    ms = phase.unlockAt - now;
  } else if (phase.kind === 'done') {
    mode = 'timer';
    label = 'New rewards in';
    ms = phase.resetAt - now;
  } else if (phase.kind === 'distance') {
    mode = 'text';
    label = `Reach ${tierKm} Km to check-in`;
  }

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {mode === 'ready' ? (
        <motion.button
          key="ready"
          type="button"
          className="cib cib--ready"
          disabled={!enabled}
          onClick={onCheckIn}
          whileTap={{ scale: 0.97 }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        >
          <span className="cib__glow" aria-hidden />
          <span className="cib__label">Check-in</span>
        </motion.button>
      ) : (
        <motion.div
          key={mode + label}
          className="cib cib--wait"
          role="status"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        >
          <span className="cib__label">{label}</span>
          {mode === 'timer' && <Timer ms={ms} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Timer({ ms }: { ms: number }) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map((v) => String(v).padStart(2, '0'));
  return (
    <span className="cib__timer" aria-label={`${parts[0]}:${parts[1]}:${parts[2]}`}>
      <span className="cib__timer-blob" aria-hidden />
      {parts.map((p, i) => (
        <span key={i} className="cib__timer-part">
          {i > 0 && <i aria-hidden />}
          <b>{p}</b>
        </span>
      ))}
    </span>
  );
}

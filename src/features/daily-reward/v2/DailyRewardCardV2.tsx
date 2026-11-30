import { AnimatePresence, motion } from 'motion/react';
import userIcon from '../../../assets/icon-user-solid.svg';
import runIcon from '../../../assets/icon-running-solid.svg';
import checkLine from '../../../assets/icon-check-line.svg';
import { AnimatedNumber, Button } from '../../../components/primitives';
import { formatAtok, formatDuration, formatKm } from '../../../lib/format';
import { avatarPercent, distancePercent, milestoneProgress, todayTotal } from '../engine';
import { useDailyReward } from '../store';

/** Daily reward card – Demo 02 (Figma 3193:61669 / 3131:53173 / 3131:54541 / 3131:48200 / 3193:64599). */
export function DailyRewardCardV2() {
  const { now, state, phase, upcoming, rules, checkIn, openPage } = useDailyReward();
  const n = state.checkIns.length;
  const amount = phase.kind === 'done' ? todayTotal(state) : upcoming;
  const progress = milestoneProgress(state, phase, now);

  let label = 'Check-in';
  let enabled = false;
  if (phase.kind === 'ready') enabled = true;
  else if (phase.kind === 'cooldown') label = `Next Check-in: ${formatDuration(phase.unlockAt - now)}`;
  else if (phase.kind === 'distance') label = `Reach ${rules.distanceTiers[0].km} Km to check-in`;
  else label = `New rewards in ${formatDuration(phase.resetAt - now)}`;
  const labelKey = label.startsWith('Next') ? 'next' : label.startsWith('New') ? 'new' : label;

  return (
    <section className="dr2" aria-label="Daily reward">
      <div className="dr2__mid">
        <div className="dr2__card">
          <div className="dr2__top">
            <div className="dr2__content">
              <p className="dr2__label">{phase.kind === 'done' ? 'Today you received' : 'Daily reward'}</p>
              <p className="dr2__amount">
                <AnimatedNumber value={amount} format={formatAtok} />
              </p>
            </div>
            <MilestoneProgress done={n} progress={progress} />
          </div>

          <div className="dr2__row">
            <motion.button className="dr2-tile dr2-tile--avatar" whileTap={{ scale: 0.97 }} onClick={() => openPage('avatar')}>
              <span className="dr2-tile__title">
                <img src={userIcon} width={16} height={16} alt="" />
                Avatar
              </span>
              <span className="dr2-tile__body">
                <span className="dr2-tile__metric">
                  <strong>{state.avatarLevel}</strong>
                  <small>Level</small>
                </span>
                <AvatarRing level={state.avatarLevel} percent={avatarPercent(state.avatarLevel)} used={n >= 1} />
              </span>
            </motion.button>

            <motion.button className="dr2-tile dr2-tile--distance" whileTap={{ scale: 0.97 }} onClick={() => openPage('distance')}>
              <span className="dr2-tile__title">
                <img src={runIcon} width={16} height={16} alt="" />
                Distance
              </span>
              <span className="dr2-tile__body">
                <span className="dr2-tile__metric">
                  <strong>{formatKm(state.distanceKm)}</strong>
                  <small>Km</small>
                </span>
                <DistanceRing km={state.distanceKm} percent={distancePercent(state.distanceKm, rules)} tiers={rules.distanceTiers} />
              </span>
            </motion.button>
          </div>
        </div>
      </div>

      <div className="dr2__bottom">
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

/* ---------------- Progress (Figma component 3131:61384) ---------------- */

function MilestoneProgress({ done, progress }: { done: number; progress: number }) {
  return (
    <div className="milestones" role="img" aria-label={`${done} of 3 check-ins done`}>
      <div className="milestones__line">
        <motion.div
          className="milestones__fill"
          initial={false}
          animate={{ scaleX: progress }}
          transition={{ type: 'spring', stiffness: 120, damping: 24 }}
        />
      </div>
      {[0, 1, 2].map((i) => {
        const isDone = i < done;
        const isNext = i === done;
        return (
          <span key={i} className={`milestones__dot ${isDone ? 'is-done' : isNext ? 'is-next' : ''}`}>
            <AnimatePresence>
              {isDone && (
                <motion.img
                  src={checkLine}
                  width={12}
                  height={12}
                  alt=""
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                />
              )}
            </AnimatePresence>
          </span>
        );
      })}
    </div>
  );
}

/* ---------------- Rings ---------------- */

const R = 18.8; // radius of a 2.4px stroke inside a 40px box
const C = 2 * Math.PI * R;

function AvatarRing({ level, percent, used }: { level: number; percent: number; used: boolean }) {
  return (
    <span className={`ring ${used ? 'is-used' : ''}`}>
      <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden>
        <circle cx={20} cy={20} r={R} className="ring__track" />
        <motion.circle
          cx={20}
          cy={20}
          r={R}
          className="ring__value ring__value--avatar"
          strokeDasharray={C}
          initial={false}
          animate={{ strokeDashoffset: C * (1 - level / 100) }}
          transition={{ type: 'spring', stiffness: 120, damping: 22 }}
        />
      </svg>
      <b>{percent}%</b>
    </span>
  );
}

function DistanceRing({ km, percent, tiers }: { km: number; percent: number; tiers: { km: number }[] }) {
  // Three 120° segments with a small gap, one per tier.
  const gap = 0.045 * C;
  const seg = C / 3 - gap;
  return (
    <span className="ring">
      <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden>
        {tiers.map((t, i) => {
          const from = i === 0 ? 0 : tiers[i - 1].km;
          const frac = Math.max(0, Math.min(1, (km - from) / (t.km - from)));
          const rot = -90 + i * 120 + (gap / C) * 180;
          return (
            <g key={t.km} transform={`rotate(${rot} 20 20)`}>
              <circle cx={20} cy={20} r={R} className="ring__track" strokeDasharray={`${seg} ${C}`} />
              <motion.circle
                cx={20}
                cy={20}
                r={R}
                className="ring__value ring__value--distance"
                initial={false}
                animate={{ strokeDasharray: `${seg * frac} ${C}`, opacity: frac > 0 ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 140, damping: 24 }}
              />
            </g>
          );
        })}
      </svg>
      <b>{percent}%</b>
    </span>
  );
}

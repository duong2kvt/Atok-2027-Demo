import { motion } from 'motion/react';
import chevronLeft from '../../../assets/icon-chevron-left.svg';
import avatar1 from '../../../assets/sheet-avatar-1.webp';
import avatar2 from '../../../assets/sheet-avatar-2.webp';
import avatar3 from '../../../assets/sheet-avatar-3.webp';
import girl from '../../../assets/distance-girl.webp';
import bdrNft from '../../../assets/bdr-nft.webp';
import { Button, HomeIndicator, StatusBar } from '../../../components/primitives';
import { formatKm } from '../../../lib/format';
import { AVATAR_TIERS, BDR_TIERS } from '../config';
import { distanceTierIndex } from '../engine';
import { useDailyReward } from '../store';

/** Full-screen bonus explainer pages – Demo 02 (Figma 3193:78124 & 3193:91797). */
const TITLES = { assets: 'Basic daily rewards', avatar: 'Avatar bonus', distance: 'Distance bonus' } as const;

export function BonusPage({ kind }: { kind: 'assets' | 'avatar' | 'distance' }) {
  const { now, closePage, showToast } = useDailyReward();
  return (
    <div className="bonus-page">
      <header className="bonus-page__top">
        <StatusBar now={now} />
        <div className="bonus-page__nav">
          <motion.button className="glass-btn" aria-label="Back" whileTap={{ scale: 0.92 }} onClick={closePage}>
            <img src={chevronLeft} width={24} height={24} alt="" />
          </motion.button>
          <h1>{TITLES[kind]}</h1>
          <span className="bonus-page__nav-spacer" />
        </div>
      </header>

      <div className="bonus-page__scroll">
        {kind === 'assets' ? <AssetsContent /> : kind === 'avatar' ? <AvatarContent /> : <DistanceContent />}
      </div>

      <footer className="bonus-page__footer">
        {kind === 'avatar' && (
          <div className="bonus-page__actions">
            <Button onClick={() => showToast('Opening Avatar questions… (out of demo scope)')}>Answer daily questions</Button>
          </div>
        )}
        {kind === 'assets' && (
          <div className="bonus-page__actions">
            <Button onClick={() => showToast('Opening Store… (out of demo scope)')}>Go to store</Button>
          </div>
        )}
        <HomeIndicator />
      </footer>
    </div>
  );
}

function AssetsContent() {
  return (
    <>
      <div className="bonus-page__hero">
        <motion.img
          className="ill-bdr"
          src={bdrNft}
          alt=""
          initial={{ opacity: 0, y: 14, rotate: -4 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20, delay: 0.15 }}
        />
      </div>
      <div className="bonus-page__list">
        <section>
          <h2>Basic daily rewards (BDR)</h2>
          <p>
            Owning Digital Editions unlocks BDR! Your total BDR is the sum of all individual basic rewards from Digital
            Editions you owned.
          </p>
        </section>
        <section>
          <h2>Tips</h2>
          <p>Collect more Digital Editions to increase your total Basic daily rewards!</p>
          <BonusTable head={['DE level', 'BDR (ATOK)']} rows={BDR_TIERS.map((t) => [String(t.de), t.atok])} current={-1} light />
        </section>
      </div>
    </>
  );
}

function AvatarContent() {
  const { state } = useDailyReward();
  let current = 0;
  AVATAR_TIERS.forEach((t, i) => {
    if (state.avatarLevel >= t.level) current = i;
  });
  const cards = [
    { src: avatar1, box: { left: 7.52, top: 74.58, width: 55.5, height: 61.68 }, w: 47.33, h: 54.71, r: -9.34 },
    { src: avatar2, box: { left: 18.88, top: 10.74, width: 65.41, height: 74.5 }, w: 61.59, h: 71.19, r: -3.19 },
    { src: avatar3, box: { left: 55.86, top: 40.14, width: 98.08, height: 110.67 }, w: 88.88, h: 102.71, r: 5.43 },
  ];
  return (
    <>
      <div className="bonus-page__hero">
        <div className="ill-avatar">
          {cards.map((c, i) => (
            <motion.div
              key={i}
              className="ill-avatar__slot"
              style={c.box}
              initial={{ opacity: 0, y: 14, rotate: c.r * 2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.15 + i * 0.07 }}
            >
              <img src={c.src} alt="" style={{ width: c.w, height: c.h, transform: `rotate(${c.r}deg)` }} />
            </motion.div>
          ))}
        </div>
      </div>
      <div className="bonus-page__list">
        <section>
          <h2>What is an Avatar?</h2>
          <p>
            Each successfully created account will receive a Level 1 Avatar. Complete three random questions daily to level
            up your Avatar and earn more ATOK.
          </p>
        </section>
        <section>
          <h2>Tips</h2>
          <p>Your Avatar level determines the bonus (%) applied to your First check-in.</p>
          <BonusTable
            head={['Avatar level', 'Bonus (%)']}
            rows={AVATAR_TIERS.map((t) => [String(t.level), String(t.percent)])}
            current={current}
          />
        </section>
      </div>
    </>
  );
}

function DistanceContent() {
  const { state, rules } = useDailyReward();
  const tiers = rules.distanceTiers;
  const rows: [string, string][] = [
    [`Under ${tiers[0].km}km`, '0'],
    ...tiers.slice(1).map((t, i) => [`Under ${t.km}km`, String(tiers[i].percent)] as [string, string]),
    [`From ${tiers[tiers.length - 1].km}km and above`, String(tiers[tiers.length - 1].percent)],
  ];
  const current = distanceTierIndex(state.distanceKm, rules) + 1;
  return (
    <>
      <div className="bonus-page__hero">
        <motion.div
          className="ill-girl"
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.15 }}
        >
          <img src={girl} alt="" />
        </motion.div>
      </div>
      <div className="bonus-page__list">
        <section>
          <h2>Distance traveled</h2>
          <p>
            Your distance is counted from the moment you open ATOK each day (from 07:00). The bonus is paid out together
            with your 3rd check-in. Today: <b className="bonus-page__today">{formatKm(state.distanceKm)} km</b>
          </p>
        </section>
        <section>
          <h2>Tips</h2>
          <p>
            ATOK uses your step data to track your physical activity. Allow access to your activity &amp; fitness data to track
            your distance.
          </p>
          <BonusTable head={['Distance traveled', 'Bonus (%)']} rows={rows} current={current} wideFirst />
        </section>
      </div>
    </>
  );
}

function BonusTable({
  head,
  rows,
  current,
  wideFirst = false,
  light = false,
}: {
  head: [string, string];
  rows: string[][];
  current: number;
  wideFirst?: boolean;
  light?: boolean;
}) {
  return (
    <div className="btable-wrap">
      <table className={`btable ${wideFirst ? 'btable--wide' : ''} ${light ? 'btable--light' : ''}`}>
        <thead>
          <tr>
            <th>{head[0]}</th>
            <th>{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={i === current ? 'is-current' : ''}>
              <td>
                {i === current && (
                  <motion.span
                    className="current-badge"
                    layoutId="current-badge"
                    initial={{ x: -8, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                  >
                    Current
                  </motion.span>
                )}
                {i === current && <span className="current-badge-fold" />}
                {r[0]}
              </td>
              <td>{r[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

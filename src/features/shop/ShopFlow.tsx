import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import deLogo from '../../assets/shop/de-logo.svg';
import posterImg from '../../assets/shop/shop-poster.webp';
import { AtokToken } from '../../components/AtokToken';
import { HomeIndicator, StatusBar } from '../../components/primitives';
import { formatAtok, formatBalance } from '../../lib/format';
import { useDailyReward, type ShopRoute } from '../daily-reward/store';
import { ShopIntro } from './ShopIntro';
import { DE_LEVELS, PROMO_PCT, fmt2, fmtInt, lvName, redeemQuote, type DeLevel } from './data';
import {
  DeSymbol,
  IcAlertOctagon,
  IcCheckCircle,
  IcChevronLeft,
  IcChevronRight,
  IcClose,
  IcCopy,
  IcDownload,
  IcHot,
  IcLifeBuoy,
  IcLock,
  IcMarkerPin,
  IcMessageDots,
  IcPlayCircle,
  IcShare,
  IcTag,
  IcUsers,
} from './icons';

/**
 * Digital Edition store – Figma section "Shop" (2465:40713):
 * Intro 2438:34215 → Shop 2457:37220 (+ Scroll 2721:21159) → Details 2721:20337 →
 * Review redemption 2457:38876 (Insufficient balance 3129:31307 + More ATOK 3129:31720) →
 * Confirm biometrics 2465:40284 / Confirm PIN 2465:39894 → Loading 2465:40430 →
 * Result 2465:40567 (+ BDR Dynamic 3652:105067, see BdrIsland).
 */
export function ShopFlow() {
  const { shopStack } = useDailyReward();
  const top = shopStack.length - 1;
  return (
    <AnimatePresence initial={false}>
      {shopStack.map((r, i) => (
        <motion.div
          key={`${i}-${r.name}`}
          className="shop-layer"
          style={{ zIndex: 24 + i }}
          initial={r.name === 'intro' ? { opacity: 0, x: 0 } : { x: '100%' }}
          animate={{ opacity: 1, x: i === top ? 0 : '-22%' }}
          exit={r.name === 'intro' ? { opacity: 0 } : { x: '100%' }}
          transition={
            r.name === 'intro'
              ? { opacity: { duration: 0.35, ease: 'easeOut' }, x: { type: 'spring', stiffness: 360, damping: 38 } }
              : { type: 'spring', stiffness: 360, damping: 38 }
          }
        >
          <Route route={r} />
          {i !== top && <span className="shop-layer__dim" />}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

function Route({ route }: { route: ShopRoute }) {
  switch (route.name) {
    case 'intro':
      return <Intro />;
    case 'list':
      return <ShopList />;
    case 'detail':
      return <Detail lv={DE_LEVELS[route.level - 1]} />;
    case 'review':
      return <Review lv={DE_LEVELS[route.level - 1]} />;
    case 'pin':
      return <Pin lv={DE_LEVELS[route.level - 1]} />;
    case 'result':
      return <Result lv={DE_LEVELS[route.level - 1]} txId={route.txId} at={route.at} />;
  }
}

/* ---------------------------------------------------------------- chrome */

function NavBtn({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <motion.button type="button" className="shop-navbtn" onClick={onClick} aria-label={label} whileTap={{ scale: 0.92 }}>
      {children}
    </motion.button>
  );
}

function TopNav({ close = false, title, showTitle = false, dark = false }: { close?: boolean; title?: string; showTitle?: boolean; dark?: boolean }) {
  const { now, shopBack, closeShop } = useDailyReward();
  return (
    <div className={`shop-nav ${dark ? 'shop-nav--dark' : ''} ${showTitle ? 'is-scrolled' : ''}`}>
      <StatusBar now={now} />
      <div className="shop-nav__bar">
        {close ? (
          <NavBtn onClick={closeShop} label="Close">
            <IcClose />
          </NavBtn>
        ) : (
          <NavBtn onClick={shopBack} label="Back">
            <IcChevronLeft />
          </NavBtn>
        )}
        {title && (
          <motion.span className="shop-nav__title" initial={false} animate={{ opacity: showTitle ? 1 : 0, y: showTitle ? 0 : 6 }}>
            {title}
          </motion.span>
        )}
      </div>
    </div>
  );
}

function PrimaryBtn({ children, onClick, disabled, icon }: { children: ReactNode; onClick?: () => void; disabled?: boolean; icon?: ReactNode }) {
  return (
    <motion.button
      type="button"
      className={`shop-btn ${disabled ? 'is-disabled' : ''}`}
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: 0.97 }}
    >
      {icon}
      <span>{children}</span>
    </motion.button>
  );
}

/* ---------------------------------------------------------------- 1 · intro */

function Intro() {
  const { shopPush } = useDailyReward();
  return (
    <div className="shop-screen shop-intro">
      <ShopIntro onExplore={() => shopPush({ name: 'list' })}>
        <TopNav dark />
        <HomeIndicator className="shop-home-ind shop-home-ind--dark" />
      </ShopIntro>
    </div>
  );
}

/* ---------------------------------------------------------------- 2 · list */

function ShopList() {
  const { shopPush, shopRemaining } = useDailyReward();
  const [scrolled, setScrolled] = useState(false);
  return (
    <div className="shop-screen">
      <div className="shop-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 44)}>
        <div className="shop-spacer" />
        <h1 className="shop-h1">Digital Edition</h1>
        <div className="de-grid">
          {DE_LEVELS.map((lv, i) => (
            <motion.button
              type="button"
              key={lv.level}
              className="de-card"
              onClick={() => shopPush({ name: 'detail', level: lv.level })}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
              whileTap={{ scale: 0.97 }}
            >
              <span className="de-card__img">
                <img src={lv.img} alt="" />
              </span>
              <span className="de-card__info">
                <b>{lvName(lv.level)}</b>
                <span className="de-red">Remaining {fmtInt(shopRemaining(lv.level))}</span>
                <span className="de-price">{fmt2(lv.price)} ATOK</span>
                <span className="de-usd">${fmtInt(lv.usd)}</span>
              </span>
            </motion.button>
          ))}
        </div>
        <div className="shop-poster">
          <p>This deflationary mechanism enhances scarcity and long-term growth potential for both the Digital Editions and the ATOK ecosystem.</p>
          <img className="shop-poster__img" src={posterImg} alt="" />
          <img className="shop-poster__logo" src={deLogo} width={148} height={56} alt="ATOK Digital Edition" />
        </div>
        <HomeIndicator className="shop-home-ind" />
      </div>
      <TopNav title="Digital Edition" showTitle={scrolled} />
    </div>
  );
}

/* ---------------------------------------------------------------- 3 · detail */

function Detail({ lv }: { lv: DeLevel }) {
  const { shopPush, shopRemaining, showToast } = useDailyReward();
  return (
    <div className="shop-screen">
      <div className="shop-scroll shop-scroll--detail">
        <div className="de-hero">
          <span className="de-hero__mark">
            <DeSymbol width={350} color="#121212" />
          </span>
          <motion.img
            src={lv.hero}
            alt=""
            initial={{ scale: 0.86, opacity: 0, rotate: -4 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 18 }}
          />
        </div>
        <div className="de-head">
          <h1>{lvName(lv.level)}</h1>
          <span className="de-red de-red--14">Remaining {fmtInt(shopRemaining(lv.level))}</span>
          <span className="de-headprice">
            <AtokToken size={24} spinning={false} />
            <b>{fmt2(lv.price)} ATOK</b>
            <span className="de-usd">${fmtInt(lv.usd)}</span>
          </span>
        </div>
        <div className="de-attrs">
          <div className="de-attrs__head">
            <h2>Attributes</h2>
            <button type="button" onClick={() => showToast('Learn more – out of demo scope')}>
              Learn more
            </button>
          </div>
          <Attr icon={<IcHot />} bg="rgba(255,29,0,0.11)" label="Base Daily Reward" value={`${formatBalance(lv.bdr)} ATOK`} />
          <Attr icon={<IcUsers />} bg="rgba(2,63,255,0.10)" label="Referral Multiplier" value={`x${lv.referral}`} divider />
          <Attr icon={<IcTag />} bg="rgba(1,191,93,0.17)" label="Discount" value={`${lv.discountPct}%`} divider />
        </div>
      </div>
      <div className="shop-footer shop-footer--glass">
        <PrimaryBtn onClick={() => shopPush({ name: 'review', level: lv.level })}>Redeem for {fmt2(lv.price)} ATOK</PrimaryBtn>
        <HomeIndicator className="shop-home-ind" />
      </div>
      <TopNav />
    </div>
  );
}

function Attr({ icon, bg, label, value, divider }: { icon: ReactNode; bg: string; label: string; value: string; divider?: boolean }) {
  return (
    <>
      {divider && <span className="de-attrs__div" />}
      <div className="de-attr">
        <span className="dock" style={{ background: bg }}>
          {icon}
        </span>
        <span className="de-attr__txt">
          <span>{label}</span>
          <b>{value}</b>
        </span>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- 4 · review */

function ItemCard({ lv }: { lv: DeLevel }) {
  return (
    <div className="de-item">
      <span className="de-item__img">
        <img src={lv.img} alt="" />
      </span>
      <span className="de-item__txt">
        <span>Digital Edition</span>
        <b>{lvName(lv.level)}</b>
      </span>
      <span className="de-item__price">{fmt2(lv.price)} ATOK</span>
    </div>
  );
}

type AuthStep = null | 'faceid' | 'loading';

function Review({ lv }: { lv: DeLevel }) {
  const { state, authMode, shopPush, redeem } = useDailyReward();
  const q = redeemQuote(lv);
  const insufficient = state.balance < q.total;
  const [step, setStep] = useState<AuthStep>(null);
  const [sheet, setSheet] = useState(false);

  const confirm = () => {
    if (authMode === 'pin') {
      shopPush({ name: 'pin', level: lv.level });
      return;
    }
    setStep('faceid');
    window.setTimeout(() => setStep('loading'), 1500);
    window.setTimeout(() => {
      setStep(null);
      redeem(lv.level);
    }, 2600);
  };

  return (
    <div className="shop-screen">
      <div className="shop-scroll">
        <div className="shop-spacer" />
        <h1 className="shop-h1">Review redemption</h1>
        <div className="shop-pad">
          <ItemCard lv={lv} />
        </div>
        <dl className="shop-dl">
          <Row k="Fee" v={`${formatAtok(q.fee)} ATOK`} />
          <Row k={`Discount ${PROMO_PCT}%`} v={`${fmtInt(q.discount)} ATOK`} />
          <Row k="Total amount" v={`${fmt2(q.total)} ATOK`} emphasis />
        </dl>
        <AnimatePresence>
          {insufficient && (
            <motion.div
              className="shop-inline"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <IcAlertOctagon />
              <div>
                <b>Insufficient balance</b>
                <p>Your balance doesn’t cover the amount and fee. Reduce the amount to continue.</p>
                <motion.button type="button" className="shop-tertiary" whileTap={{ scale: 0.95 }} onClick={() => setSheet(true)}>
                  More ATOK
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="shop-footer">
        <div className="shop-balance">
          <span>Balance</span>
          <b>{formatBalance(state.balance)} ATOK</b>
        </div>
        <PrimaryBtn disabled={insufficient || step !== null} onClick={confirm} icon={<IcLock />}>
          Confirm
        </PrimaryBtn>
        <HomeIndicator className="shop-home-ind" />
      </div>
      <TopNav />
      <AuthOverlay step={step} />
      <MoreAtokSheet open={sheet} onClose={() => setSheet(false)} />
    </div>
  );
}

function Row({ k, v, emphasis }: { k: string; v: ReactNode; emphasis?: boolean }) {
  return (
    <div className={`shop-dl__row ${emphasis ? 'is-em' : ''}`}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

/* Face ID (2465:40284) and loading (2465:40430) overlays */
function AuthOverlay({ step }: { step: AuthStep }) {
  return (
    <AnimatePresence>
      {step && (
        <motion.div className="shop-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <AnimatePresence>
            {step === 'faceid' ? (
              <motion.div
                key="faceid"
                className="faceid"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              >
                <FaceIdGlyph />
                <span>Face ID</span>
              </motion.div>
            ) : (
              <motion.div
                key="loading"
                className="shop-loader"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Spinner />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Face ID: corner brackets + face that "scans" then morphs into a check. */
function FaceIdGlyph() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setOk(true), 900);
    return () => window.clearTimeout(id);
  }, []);
  const c = ok ? '#1A8537' : '#121212';
  return (
    <svg width={72} height={72} viewBox="0 0 72 72" fill="none" aria-hidden>
      {[
        'M6 22V14a8 8 0 0 1 8-8h8',
        'M50 6h8a8 8 0 0 1 8 8v8',
        'M66 50v8a8 8 0 0 1-8 8h-8',
        'M22 66h-8a8 8 0 0 1-8-8v-8',
      ].map((d, i) => (
        <motion.path
          key={i}
          d={d}
          stroke={c}
          strokeWidth={4}
          strokeLinecap="round"
          animate={ok ? { scale: [1, 0.9, 1] } : { opacity: [1, 0.55, 1] }}
          transition={ok ? { duration: 0.3 } : { duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
          style={{ originX: '36px', originY: '36px' }}
        />
      ))}
      <AnimatePresence mode="wait">
        {ok ? (
          <motion.path
            key="ok"
            d="M22 37l10 10 18-20"
            stroke={c}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        ) : (
          <motion.g key="face" exit={{ opacity: 0, scale: 0.6 }} style={{ originX: '36px', originY: '36px' }}>
            <path d="M26 26v5M46 26v5M36 28v12h-3" stroke={c} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M27 48c5 4 13 4 18 0" stroke={c} strokeWidth={4} strokeLinecap="round" />
            <motion.rect
              x={8}
              width={56}
              height={3}
              rx={1.5}
              fill="#0F73FF"
              opacity={0.55}
              animate={{ y: [12, 58, 12] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="spinner" width={40} height={40} viewBox="0 0 40 40" aria-hidden>
      <circle cx={20} cy={20} r={17.5} stroke="rgba(2,2,2,0.07)" strokeWidth={3} fill="none" />
      <circle cx={20} cy={20} r={17.5} stroke="#121212" strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray="30 200" />
    </svg>
  );
}

/* More ATOK bottom sheet (3129:31720) */
function MoreAtokSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { closeShop, closePage, showToast } = useDailyReward();
  const items = [
    {
      icon: <IcMarkerPin />,
      title: 'Daily check-in',
      sub: 'Check-in and move to receive rewards',
      go: () => {
        onClose();
        closeShop();
        closePage();
      },
    },
    { icon: <IcPlayCircle />, title: 'Mission', sub: 'Receive ATOK for completing tasks', go: () => showToast('Mission – out of demo scope') },
    { icon: <IcMessageDots />, title: 'Chat', sub: 'Connect with friends and earn rewards together', go: () => showToast('Chat – out of demo scope') },
  ];
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="shop-sheet-bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="more-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <span className="more-sheet__grab" />
            <div className="more-sheet__head">
              <h2>More ATOK</h2>
              <NavBtn onClick={onClose} label="Close">
                <IcClose />
              </NavBtn>
            </div>
            <div className="more-sheet__list">
              {items.map((it) => (
                <motion.button type="button" key={it.title} className="more-item" onClick={it.go} whileTap={{ scale: 0.98 }}>
                  <span className="dock dock--48">{it.icon}</span>
                  <span className="more-item__txt">
                    <b>{it.title}</b>
                    <span>{it.sub}</span>
                  </span>
                  <IcChevronRight />
                </motion.button>
              ))}
            </div>
            <HomeIndicator className="shop-home-ind" />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------------------------------------- 5 · PIN */

const KEYS: [string, string][] = [
  ['1', ''],
  ['2', 'ABC'],
  ['3', 'DEF'],
  ['4', 'GHI'],
  ['5', 'JKL'],
  ['6', 'MNO'],
  ['7', 'PQRS'],
  ['8', 'TUV'],
  ['9', 'WXYZ'],
];

function Pin({ lv }: { lv: DeLevel }) {
  const { redeem } = useDailyReward();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const pinRef = useRef(pin);
  pinRef.current = pin;

  const press = (d: string) => {
    if (loading) return;
    if (d === 'del') return setPin((p) => p.slice(0, -1));
    if (pinRef.current.length >= 6) return;
    const next = pinRef.current + d;
    setPin(next);
    if (next.length === 6) {
      window.setTimeout(() => setLoading(true), 250);
      window.setTimeout(() => redeem(lv.level), 1350);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  return (
    <div className="shop-screen">
      <div className="shop-scroll shop-scroll--static">
        <div className="shop-spacer" />
        <div className="pin-head">
          <h1>Enter PIN</h1>
          <p>kot***@gmail.com</p>
        </div>
        <div className="pin-cells" aria-label={`${pin.length} of 6 digits`}>
          {Array.from({ length: 6 }, (_, i) => {
            const st = i < pin.length ? 'filled' : i === pin.length ? 'focus' : 'empty';
            return (
              <span key={i} className={`pin-cell pin-cell--${st}`}>
                <motion.i key={st} initial={{ scale: st === 'filled' ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 20 }} />
              </span>
            );
          })}
        </div>
        <button type="button" className="pin-forgot">
          Forgot PIN?
        </button>
      </div>
      <div className="ios-kb">
        <div className="ios-kb__grid">
          {KEYS.map(([n, l]) => (
            <motion.button type="button" key={n} className="ios-key" onClick={() => press(n)} whileTap={{ backgroundColor: '#b9bcc4' }}>
              <span>{n}</span>
              <small>{l || ' '}</small>
            </motion.button>
          ))}
          <span className="ios-key ios-key--sym">+ ∗ #</span>
          <motion.button type="button" className="ios-key ios-key--one" onClick={() => press('0')} whileTap={{ backgroundColor: '#b9bcc4' }}>
            <span>0</span>
          </motion.button>
          <motion.button type="button" className="ios-key ios-key--del" onClick={() => press('del')} whileTap={{ scale: 0.92 }} aria-label="Delete">
            <svg width={24} height={18} viewBox="0 0 24 18" fill="none" aria-hidden>
              <path d="M8 1h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8L1 9l7-8Z" stroke="#000" strokeWidth={1.6} strokeLinejoin="round" />
              <path d="M11.5 5.5l7 7M18.5 5.5l-7 7" stroke="#000" strokeWidth={1.6} strokeLinecap="round" />
            </svg>
          </motion.button>
        </div>
        <span className="ios-kb__ind" />
      </div>
      <TopNav />
      <AuthOverlay step={loading ? 'loading' : null} />
    </div>
  );
}

/* ---------------------------------------------------------------- 6 · result */

function fmtWhen(ms: number) {
  const d = new Date(ms);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${date} - ${time}`;
}

function Result({ lv, txId, at }: { lv: DeLevel; txId: string; at: number }) {
  const { showToast } = useDailyReward();
  const actions = [
    { icon: <IcShare />, label: 'Share' },
    { icon: <IcDownload />, label: 'Save image' },
    { icon: <IcLifeBuoy />, label: 'Support' },
  ];
  return (
    <div className="shop-screen">
      <div className="shop-scroll">
        <div className="shop-spacer" />
        <div className="res-head">
          <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.1 }}>
            <IcCheckCircle />
          </motion.span>
          <p>Redemption successful</p>
          <ItemCard lv={lv} />
        </div>
        <dl className="shop-dl">
          <Row k="Fee" v="0 ATOK" />
          <span className="shop-dl__rule" />
          <Row k="Requested on" v={fmtWhen(at)} />
          <div className="shop-dl__row">
            <dt>Transaction ID</dt>
            <dd className="res-tx">
              {txId}
              <button
                type="button"
                aria-label="Copy transaction ID"
                onClick={() => {
                  void navigator.clipboard?.writeText(txId).catch(() => {});
                  showToast('Transaction ID copied');
                }}
              >
                <IcCopy />
              </button>
            </dd>
          </div>
        </dl>
      </div>
      <div className="shop-footer shop-footer--glass res-actions">
        <div className="res-actions__row">
          {actions.map((a) => (
            <button type="button" key={a.label} onClick={() => showToast(`${a.label} – out of demo scope`)}>
              <span>{a.icon}</span>
              <small>{a.label}</small>
            </button>
          ))}
        </div>
        <HomeIndicator className="shop-home-ind" />
      </div>
      <TopNav close />
    </div>
  );
}

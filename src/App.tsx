import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { DemoPanel } from './demo/DemoPanel';
import { BonusSheet } from './features/daily-reward/BonusSheet';
import { RewardScreen } from './features/daily-reward/RewardScreen';
import { BonusPage } from './features/daily-reward/v2/BonusPage';
import { PersonalMissionPopup } from './features/daily-reward/v2/PersonalMissionPopup';
import { DailyRewardProvider, useDailyReward } from './features/daily-reward/store';
import { HomeScreen } from './screens/HomeScreen';

export default function App() {
  return (
    <DailyRewardProvider>
      <Stage />
    </DailyRewardProvider>
  );
}

const DEVICE_W = 390;
const DEVICE_H = 844;

/** Presentation stage: demo controls beside the phone on desktop, a floating menu on phones. */
function Stage() {
  const isMobile = useIsMobile();
  const scale = useDeviceScale(isMobile);

  return (
    <div className={`stage ${isMobile ? 'stage--mobile' : ''}`}>
      {!isMobile && (
        <div className="stage__panel">
          <DemoPanel />
        </div>
      )}
      <div className="stage__device-area">
        <div className="device" style={{ width: DEVICE_W * scale, height: DEVICE_H * scale }}>
          <div className="device__screen" style={{ transform: `scale(${scale})` }}>
            <PhoneApp />
          </div>
        </div>
      </div>
      {isMobile && <MobileDemoMenu />}
    </div>
  );
}

/** Phones only: a draggable floating button that opens the demo controls as a bottom sheet. */
function MobileDemoMenu() {
  const [open, setOpen] = useState(false);
  const { fastForward, autoWalk } = useDailyReward();
  const bounds = useRef<HTMLDivElement>(null);
  const busy = fastForward > 0 || autoWalk;
  const sheetDrag = useDragControls();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <div ref={bounds} className="demo-fab-bounds" aria-hidden />
      <motion.button
        type="button"
        className="demo-fab"
        aria-label="Mở bảng điều khiển demo"
        drag
        dragConstraints={bounds}
        dragElastic={0.12}
        dragMomentum={false}
        whileTap={{ scale: 0.9 }}
        animate={{ scale: open ? 0 : 1, opacity: open ? 0 : 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        onTap={() => setOpen(true)}
        style={{ pointerEvents: open ? 'none' : 'auto' }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="7" r="2.2" stroke="currentColor" strokeWidth="2" />
          <circle cx="10" cy="17" r="2.2" stroke="currentColor" strokeWidth="2" />
        </svg>
        {busy && <span className="demo-fab__dot" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="backdrop"
              className="demo-sheet__backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              key="sheet"
              className="demo-sheet"
              role="dialog"
              aria-label="Bảng điều khiển demo"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              dragControls={sheetDrag}
              dragListener={false}
              onDragEnd={(_, info) => {
                if (info.offset.y > 120 || info.velocity.y > 600) setOpen(false);
              }}
            >
              <SheetHeader onClose={() => setOpen(false)} onGrab={(e) => sheetDrag.start(e)} />
              <div className="demo-sheet__body">
                <DemoPanel />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function SheetHeader({ onClose, onGrab }: { onClose: () => void; onGrab: (e: React.PointerEvent) => void }) {
  return (
    <div className="demo-sheet__header" onPointerDown={onGrab}>
      <span className="demo-sheet__grabber" />
      <span className="demo-sheet__title">Bảng điều khiển demo</span>
      <button
        type="button"
        className="demo-sheet__close"
        aria-label="Đóng"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}

const MOBILE_QUERY = '(max-width: 719px), (pointer: coarse) and (max-height: 500px)';

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return mobile;
}

function PhoneApp() {
  const { screen, toast, page, demo } = useDailyReward();
  return (
    <div className="phone">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={demo}
          className="phone__layer phone__layer--home"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.22 }}
        >
          <HomeScreen />
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {page && (
          <motion.div
            key={page}
            className="phone__layer phone__layer--page"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 38 }}
          >
            <BonusPage kind={page} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {screen === 'reward' && (
          <motion.div
            key="reward"
            className="phone__layer"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
          >
            <RewardScreen />
          </motion.div>
        )}
      </AnimatePresence>
      <BonusSheet />
      <PersonalMissionPopup />
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: -16, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -16, x: '-50%' }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Fit the 390×844 device into the viewport (full-bleed on real phones). */
function useDeviceScale(mobile: boolean) {
  const compute = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (mobile) return Math.min(w / DEVICE_W, h / DEVICE_H);
    return Math.min(1, (h - 48) / DEVICE_H, (w - 460) / DEVICE_W);
  };
  const [scale, setScale] = useState(compute);
  useEffect(() => {
    const onResize = () => setScale(compute());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobile]);
  return scale;
}

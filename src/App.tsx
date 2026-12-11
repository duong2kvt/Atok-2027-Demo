import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { DemoPanel } from './demo/DemoPanel';
import { BonusSheet } from './features/daily-reward/BonusSheet';
import { RewardScreen } from './features/daily-reward/RewardScreen';
import { BonusPage } from './features/daily-reward/v2/BonusPage';
import { PersonalMissionPopup } from './features/daily-reward/v2/PersonalMissionPopup';
import { RewardIsland } from './features/daily-reward/v2/RewardIsland';
import { DistanceIsland } from './features/daily-reward/v2/DistanceIsland';
import { AvatarIsland } from './features/daily-reward/v2/AvatarIsland';
import { DailyRewardProvider, useDailyReward } from './features/daily-reward/store';
import { HomeScreen } from './screens/HomeScreen';
import { ShopFlow } from './features/shop/ShopFlow';
import { BdrIsland } from './features/shop/BdrIsland';
import { IslandShortcut } from './demo/IslandShortcut';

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
  const { scale, height, fill } = useDeviceScale(isMobile);
  const { demo, islandShortcut } = useDailyReward();
  const showIsl = demo === 'd2' && islandShortcut;
  useAppChrome(isMobile);

  return (
    <div className={`stage ${isMobile ? 'stage--mobile' : ''} ${fill ? 'stage--fill' : ''}`}>
      {!isMobile && (
        <div className="stage__panel">
          <DemoPanel />
        </div>
      )}
      <div className="stage__device-area">
        <div className="device" style={{ width: DEVICE_W * scale, height: height * scale }}>
          <div
            className="device__screen"
            style={{ transform: `scale(${scale})`, ['--phone-h' as string]: `${height}px` }}
          >
            <PhoneApp />
          </div>
          {showIsl && !isMobile && <IslandShortcut mobile={false} />}
        </div>
      </div>
      {showIsl && isMobile && <IslandShortcut mobile />}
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
  const fs = useFullscreen();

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
              {fs.supported && (
                <button type="button" className="demo-sheet__fs" onClick={fs.toggle}>
                  {fs.on ? '⤡ Thoát toàn màn hình' : '⤢ Toàn màn hình (như app thật)'}
                </button>
              )}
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

/**
 * Phones: make the page feel like an installed app – no pull-to-refresh / overscroll,
 * no double-tap zoom, status-bar colour matching the app, and (Android) real full screen
 * on the first tap, hiding the browser and system bars.
 */
function useAppChrome(mobile: boolean) {
  useEffect(() => {
    document.documentElement.classList.toggle('is-app', mobile);
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', mobile ? '#ffffff' : '#0e0e10');
    if (!mobile) return;
    const onFirstTap = () => {
      if (sessionStorage.getItem('atok.fs.off') === '1') return;
      void enterFullscreen();
    };
    window.addEventListener('pointerup', onFirstTap, { once: true });
    return () => window.removeEventListener('pointerup', onFirstTap);
  }, [mobile]);
}

export const fullscreenSupported = () =>
  typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;

export async function enterFullscreen() {
  if (!fullscreenSupported() || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    // keep portrait like a phone app (Android Chrome; ignored elsewhere)
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })
      .lock?.('portrait')
      .catch(() => {});
  } catch {
    /* not allowed (e.g. inside an iframe) – stay in the browser */
  }
}

function useFullscreen() {
  const [on, setOn] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const f = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) {
      sessionStorage.setItem('atok.fs.off', '1');
      void document.exitFullscreen();
    } else {
      sessionStorage.removeItem('atok.fs.off');
      void enterFullscreen();
    }
  };
  return { on, toggle, supported: fullscreenSupported() };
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
  const { screen, toast, page, demo, rewardUi, distanceNoti, avatarNoti, bdrNoti, rewardPreview } = useDailyReward();
  const island = demo === 'd2' && rewardUi === 'island';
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
      <ShopFlow />
      <AnimatePresence>
        {screen === 'reward' && !island && (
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
      {screen === 'reward' && island && <RewardIsland />}
      <AnimatePresence>
        {distanceNoti && screen !== 'reward' && <DistanceIsland key={distanceNoti.id} noti={distanceNoti} />}
      </AnimatePresence>
      {avatarNoti && screen !== 'reward' && !distanceNoti && <AvatarIsland key={avatarNoti.id} noti={avatarNoti} />}
      {bdrNoti && <BdrIsland key={bdrNoti.id} noti={bdrNoti} />}
      {rewardPreview && screen !== 'reward' && <RewardIsland key={rewardPreview.id} preview={rewardPreview} />}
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

/**
 * Fit the device into the viewport.
 * Desktop: the 390×844 device, scaled down to fit beside the panel.
 * Phones: behave like a native app – the screen is scaled to the viewport WIDTH and its
 * height stretches to fill the whole viewport (no letterboxing on tall 20:9 phones such as
 * the Redmi Note 13), following the browser bars as they show / hide.
 */
function useDeviceScale(mobile: boolean) {
  const compute = () => {
    const vv = window.visualViewport;
    const w = vv?.width ?? window.innerWidth;
    const h = window.innerHeight;
    if (mobile) {
      const scale = w / DEVICE_W;
      const height = h / scale;
      // very short viewports (landscape phone): fall back to the fixed device, centred
      if (height < 640) {
        const s = Math.min(w / DEVICE_W, h / DEVICE_H);
        return { scale: s, height: DEVICE_H, fill: false };
      }
      return { scale, height, fill: true };
    }
    return { scale: Math.min(1, (h - 48) / DEVICE_H, (w - 460) / DEVICE_W), height: DEVICE_H, fill: false };
  };
  const [size, setSize] = useState(compute);
  useEffect(() => {
    const onResize = () => setSize(compute());
    onResize();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobile]);
  return size;
}

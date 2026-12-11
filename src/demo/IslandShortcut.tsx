import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { useDailyReward } from '../features/daily-reward/store';

/**
 * Dynamic-Island shortcut (Demo 02): replays the island notifications with one tap, so they can
 * be previewed on a phone without opening the demo panel each time. Replays change no data.
 * Shown/hidden from the demo panel ("Nút tắt Dynamic Island"); the choice is remembered.
 *  - desktop: a small toolbar beside the phone
 *  - phones: a draggable floating button that opens the list
 */
export function IslandShortcut({ mobile }: { mobile: boolean }) {
  const d = useDailyReward();
  const [open, setOpen] = useState(false);
  const bounds = useRef<HTMLDivElement>(null);
  const busy =
    !!d.rewardPreview || !!d.distanceNoti || !!d.avatarNoti || !!d.bdrNoti || d.screen === 'reward' || d.shopStack.length > 0;

  const items = [
    { key: 'reward', icon: '🪙', label: 'Check-in', run: d.previewRewardIsland },
    { key: 'distance', icon: '🔓', label: 'Distance', run: d.previewDistanceNoti },
    { key: 'avatar', icon: '⭐', label: 'Avatar', run: d.replayAvatarNoti },
    { key: 'bdr', icon: '🔥', label: 'BDR', run: d.previewBdrNoti },
  ];
  const run = (fn: () => void) => {
    if (busy) return;
    // islands sit under pop-ups / sheets – clear the stage first
    if (d.page) d.closePage();
    if (d.popup) d.closePopup();
    d.closeSheet();
    fn();
    if (mobile) setOpen(false);
  };

  if (!mobile) {
    return (
      <div className="isl-bar" role="toolbar" aria-label="Xem nhanh Dynamic Island">
        <span className="isl-bar__title">Dynamic Island</span>
        {items.map((it) => (
          <motion.button
            key={it.key}
            type="button"
            className="isl-btn"
            disabled={busy}
            onClick={() => run(it.run)}
            whileTap={busy ? undefined : { scale: 0.92 }}
            title={`Xem thông báo ${it.label}`}
          >
            <span className="isl-btn__icon">{it.icon}</span>
            <span className="isl-btn__label">{it.label}</span>
          </motion.button>
        ))}
        <button type="button" className="isl-bar__hide" onClick={() => d.setIslandShortcut(false)} title="Ẩn (bật lại trong bảng điều khiển)">
          Ẩn
        </button>
      </div>
    );
  }

  return (
    <>
      <div ref={bounds} className="demo-fab-bounds" aria-hidden />
      <motion.div
        className="isl-fab"
        drag
        dragConstraints={bounds}
        dragElastic={0.12}
        dragMomentum={false}
      >
        <AnimatePresence>
          {open && (
            <motion.div
              className="isl-menu"
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 480, damping: 32 }}
            >
              {items.map((it) => (
                <button key={it.key} type="button" className="isl-btn" disabled={busy} onClick={() => run(it.run)}>
                  <span className="isl-btn__icon">{it.icon}</span>
                  <span className="isl-btn__label">{it.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          className={`isl-fab__btn ${open ? 'is-open' : ''}`}
          aria-label={open ? 'Đóng xem nhanh Dynamic Island' : 'Xem nhanh Dynamic Island'}
          aria-expanded={open}
          whileTap={{ scale: 0.9 }}
          onTap={() => setOpen((o) => !o)}
        >
          {open ? '✕' : <span className="isl-fab__pill" />}
        </motion.button>
      </motion.div>
    </>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import hero from '../../../assets/pm-hero.webp';
import { useDailyReward } from '../store';

/** "Personal Mission" pop-up shown after collecting a reward – Demo 02 (Figma 3332:82270). */
export function PersonalMissionPopup() {
  const { popup, closePopup, showToast } = useDailyReward();

  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closePopup();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popup, closePopup]);

  return (
    <AnimatePresence>
      {popup && (
        <motion.div
          className="pm-overlay"
          key="pm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="pm-card"
            role="dialog"
            aria-modal="true"
            aria-label="Personal Mission – Bonus ATOK"
            initial={{ opacity: 0, scale: 0.86, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          >
            <div className="pm-card__hero">
              <motion.img
                src={hero}
                alt=""
                initial={{ scale: 1.08 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <div className="pm-card__actions">
              <motion.button
                className="pm-card__cta"
                whileTap={{ scale: 0.96 }}
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ scale: { duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.8 } }}
                onClick={() => {
                  closePopup();
                  showToast('Opening Personal mission ads… (out of demo scope)');
                }}
              >
                <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden>
                  <rect x={2} y={4.5} width={20} height={15} rx={4.5} fill="#fff" />
                  <path d="M10 9.2v5.6c0 .5.5.8.9.5l4.3-2.8a.6.6 0 0 0 0-1l-4.3-2.8c-.4-.3-.9 0-.9.5Z" fill="#E82840" />
                </svg>
                More ATOK
              </motion.button>
              <button className="pm-card__later" onClick={closePopup}>
                Not now
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

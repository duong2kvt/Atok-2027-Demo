import { animate, motion, type MotionValue, useMotionTemplate, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import darkImg from '../../assets/shop/intro-dark.webp';
import litImg from '../../assets/shop/intro-lit.webp';
import fridgeVideo from '../../assets/shop/intro-fridge.mp4';
import { DeSymbol } from './icons';

/**
 * Intro motion (Figma "Intro" 2438:34215) – storyboard from the user (11/12):
 * tap "Go to store" → the screen goes dark → the fridge (camera sits INSIDE it) is opened:
 * the light flickers on, the door swings open and reveals the girl reaching for the scooter →
 * the DE logo, copy and "Explore" appear one after another.
 *
 * Frames: `intro-dark` (door closed, light off) and `intro-lit` (= the Figma poster, extended
 * to 9:16) were made with Nano Banana in Figma Weave. `intro-fridge.mp4` is the AI video made
 * from those two frames (Dreamina Video 1.0, first + last frame), trimmed to start where the door cracks open:
 * the girl peeks in, the light turns on and she reaches for the scooter. It plays at
 * VIDEO_RATE; if it can't play, the two-frame light/door reveal below is used instead.
 *
 * Tap anywhere to skip to the end.
 */
const INTRO_VIDEO: string | null = fridgeVideo;
const VIDEO_RATE = 1;
const VIDEO_LEN = 2.85; // trimmed: starts as the door cracks open (source 2.3 s → end)
const VIDEO_CONTENT_AT = 0.35 + VIDEO_LEN / VIDEO_RATE - 0.6; // content starts as the light is fully on

const T = {
  black: 0.35, // layer fades to black
  darkIn: 0.45, // dark fridge fades in
  flicker: 1.25, // light flickers on
  door: 1.55, // door swings open (reveal left → right)
  doorDur: 0.75,
  content: 2.25, // logo, copy, button
};

export function ShopIntro({ onExplore, children }: { onExplore: () => void; children?: React.ReactNode }) {
  const [skip, setSkip] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const useVideo = !!INTRO_VIDEO && !videoFailed;
  const videoRef = useRef<HTMLVideoElement>(null);
  const contentAt = useVideo ? VIDEO_CONTENT_AT : T.content;

  // AI video: start after the fade to dark; skipping jumps to its last frame
  useEffect(() => {
    if (!useVideo) return;
    const v = videoRef.current;
    if (!v) return;
    if (skip) {
      v.pause();
      if (Number.isFinite(v.duration)) v.currentTime = Math.max(0, v.duration - 0.05);
      return;
    }
    v.playbackRate = VIDEO_RATE;
    const id = window.setTimeout(() => {
      v.playbackRate = VIDEO_RATE;
      v.play().catch(() => setVideoFailed(true));
    }, T.black * 1000);
    return () => window.clearTimeout(id);
  }, [useVideo, skip]);
  const darkO = useMotionValue(0);
  const litO = useMotionValue(0);
  const zoom = useMotionValue(1.09);
  const door = useMotionValue(-30); // % – the gradient edge of the opening door
  const flash = useMotionValue(0);
  const bright = useMotionValue(1);
  const darkFilter = useMotionTemplate`brightness(${bright})`;
  const runs = useRef<{ stop: () => void }[]>([]);

  const mask = useMotionTemplate`linear-gradient(90deg, #000 ${door}%, transparent ${useTransform(door, (v) => v + 28)}%)`;
  const streakX = useTransform(door, (v) => `${v + 8}%`);
  const streakO = useTransform(door, [-30, 0, 80, 100], [0, 1, 0.9, 0]);

  useEffect(() => {
    if (useVideo) return;
    if (skip) {
      runs.current.forEach((r) => r.stop());
      darkO.set(1);
      litO.set(1);
      zoom.set(1);
      door.set(100);
      flash.set(0);
      bright.set(2.4);
      return;
    }
    // each segment starts on its own timer – a new animate() on a value stops the running one
    const timers: number[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const at = (t: number, mv: MotionValue<number>, to: number | number[], opts: any) =>
      timers.push(window.setTimeout(() => runs.current.push(animate(mv, to, opts)), t * 1000));
    at(T.darkIn, darkO, 1, { duration: 0.8, ease: 'easeOut' });
    at(T.darkIn, zoom, [1.09, 1.04], { duration: 1.1, ease: 'easeOut' });
    // the fridge light flickers on (lit frame shows through the still-closed door)
    at(T.flicker, bright, [1, 2.1, 1.15, 2.6, 1.6, 2.4], { duration: 0.42, times: [0, 0.2, 0.38, 0.6, 0.78, 1] });
    at(T.door, litO, 1, { duration: 0.01 });
    // door swings open: the opening sweeps from the free (left) edge to the hinge (right)
    at(T.door, door, [-2, 100], { duration: T.doorDur, ease: [0.55, 0.05, 0.25, 1] });
    at(T.door + 0.15, flash, [0, 0.38, 0], { duration: 0.7, times: [0, 0.3, 1] });
    at(T.door, zoom, [1.04, 1], { duration: 1.3, ease: [0.22, 1, 0.36, 1] });
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      runs.current.forEach((r) => r.stop());
    };
  }, [useVideo, skip, darkO, litO, zoom, door, flash, bright]);

  const d = (t: number) => (skip ? 0 : t);
  const up = (delay: number) => ({
    initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: skip ? 0.2 : 0.6, delay: d(delay), ease: [0.22, 1, 0.36, 1] as const },
  });
  const words = 'ATOK Digital Edition is an exclusive series with 10 levels, each having a limited supply.'.split(' ');

  return (
    <div className="shop-intro__stage" onPointerDown={() => setSkip(true)}>
      <div className="shop-intro__poster">
        {useVideo ? (
          <div className="shop-intro__frames">
            <video
              ref={videoRef}
              src={INTRO_VIDEO!}
              muted
              playsInline
              preload="auto"
              onError={() => setVideoFailed(true)}
            />
          </div>
        ) : (
          <motion.div className="shop-intro__frames" style={{ scale: zoom }}>
            <motion.img src={darkImg} alt="" style={{ opacity: darkO, filter: darkFilter }} />
            <motion.img
              src={litImg}
              alt=""
              style={{ opacity: litO, WebkitMaskImage: mask, maskImage: mask }}
            />
            <motion.span className="shop-intro__streak" style={{ left: streakX, opacity: streakO }} />
            <motion.span className="shop-intro__flash" style={{ opacity: flash }} />
          </motion.div>
        )}
        <span className="shop-intro__fade" />
      </div>
      <div className="shop-intro__info">
        <motion.span {...up(contentAt)} style={{ display: 'grid' }}>
          <DeSymbol />
        </motion.span>
        <p>
          {words.map((w, i) => (
            <motion.span
              key={i}
              className="shop-intro__word"
              initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: skip ? 0.2 : 0.45, delay: d(contentAt + 0.25 + i * 0.035), ease: 'easeOut' }}
            >
              {w}{' '}
            </motion.span>
          ))}
        </p>
        <motion.button
          type="button"
          className="shop-pillbtn"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20, delay: d(contentAt + 0.85) }}
          whileTap={{ scale: 0.95 }}
          onClick={onExplore}
        >
          Explore
        </motion.button>
      </div>
      <motion.div
        className="shop-intro__chrome"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: d(contentAt + 0.6) }}
      >
        {children}
      </motion.div>
    </div>
  );
}

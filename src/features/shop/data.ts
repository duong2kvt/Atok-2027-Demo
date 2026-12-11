import lv01 from '../../assets/shop/de-lv01.webp';
import lv02 from '../../assets/shop/de-lv02.webp';
import lv03 from '../../assets/shop/de-lv03.webp';
import lv04 from '../../assets/shop/de-lv04.webp';
import lv05 from '../../assets/shop/de-lv05.webp';
import lv06 from '../../assets/shop/de-lv06.webp';
import lv07 from '../../assets/shop/de-lv07.webp';
import lv08 from '../../assets/shop/de-lv08.webp';
import lv09 from '../../assets/shop/de-lv09.webp';
import lv10 from '../../assets/shop/de-lv10.webp';
import lv10Hero from '../../assets/shop/de-lv10-hero.webp';

/**
 * Digital Edition store – Figma section "Shop" (2465:40713).
 * Prices / USD / remaining come from the Shop frame (2457:37220). Level 10's attributes come
 * from "Details - Shop" (2721:20337): BDR 193.9394 ATOK, referral ×0.8, discount 16%.
 * Prices double every level, so the other levels' attributes are scaled from Level 10
 * (BDR halves per level below, referral ×0.08·L, discount 1.6·L %) – demo assumption.
 */
export type DeLevel = {
  level: number;
  img: string;
  hero: string;
  price: number; // ATOK
  usd: number;
  remaining: number;
  bdr: number; // Base Daily Reward added when owned
  referral: number;
  discountPct: number;
};

const IMGS = [lv01, lv02, lv03, lv04, lv05, lv06, lv07, lv08, lv09, lv10];
const PRICES = [14285.71, 28571.43, 57142.86, 114285.71, 228571.43, 457142.86, 914285.71, 1828571.43, 3657142.86, 7314285.71];
const REMAINING = [51200, 25600, 12800, 6400, 3200, 1600, 800, 400, 200, 100];

const round4 = (v: number) => Math.round(v * 1e4) / 1e4;

export const DE_LEVELS: DeLevel[] = IMGS.map((img, i) => {
  const level = i + 1;
  return {
    level,
    img,
    hero: level === 10 ? lv10Hero : img,
    price: PRICES[i],
    usd: 100 * 2 ** i,
    remaining: REMAINING[i],
    bdr: round4(193.9394 / 2 ** (10 - level)),
    referral: Math.round(0.08 * level * 100) / 100,
    discountPct: Math.round(1.6 * level * 10) / 10,
  };
});

/** Review redemption (Figma 2457:38876): fee 0, promo "Discount 20%" capped at 1,000 ATOK. */
export const REDEEM_FEE = 0;
export const PROMO_PCT = 20;
export const PROMO_CAP = 1000;
export function redeemQuote(lv: DeLevel) {
  const discount = Math.min(round2(lv.price * (PROMO_PCT / 100)), PROMO_CAP);
  const total = round2(lv.price + REDEEM_FEE - discount);
  return { fee: REDEEM_FEE, discount, total };
}
function round2(v: number) {
  return Math.round(v * 100) / 100;
}

export const LOW_BALANCE = 290.8826; // Figma "Insufficient balance" frame

export const fmt2 = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtInt = (v: number) => v.toLocaleString('en-US');
export const lvName = (l: number) => `Level ${String(l).padStart(2, '0')}`;

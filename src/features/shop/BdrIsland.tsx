import { Odometer } from '../../components/Odometer';
import { formatBalance } from '../../lib/format';
import { IslandDrop } from '../daily-reward/v2/RewardIsland';
import { useDailyReward, type BdrNoti } from '../daily-reward/store';
import { IcHot } from './icons';

/**
 * "BDR Dynamic" (Figma 3652:105067) – after redeeming a Digital Edition the Base Daily Reward
 * goes up: same island → drop → pill motion, the pill rolls the old BDR to the new one,
 * right column "BDR / +193.9394".
 */
export function BdrIsland({ noti }: { noti: BdrNoti }) {
  const { closeBdrNoti } = useDailyReward();
  return (
    <IslandDrop
      icon={
        <span className="bdr__dock">
          <IcHot />
        </span>
      }
      main={(play) => (
        <span className="ai__main">
          <Odometer from={noti.from} to={noti.to} format={formatBalance} decimals={4} play={play} duration={0.7} stagger={0.04} />
          <span> ATOK</span>
        </span>
      )}
      label="BDR"
      value={`+${formatBalance(noti.delta)}`}
      ariaLabel={`Base daily reward up: ${formatBalance(noti.from)} → ${formatBalance(noti.to)} ATOK`}
      onDone={closeBdrNoti}
    />
  );
}

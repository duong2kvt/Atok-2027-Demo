import avatarImg from '../../../assets/avatar-bonus.webp';
import { Odometer } from '../../../components/Odometer';
import { useDailyReward, type AvatarNoti } from '../store';
import { IslandDrop } from './RewardIsland';

/**
 * "Avatar bonus – Atok Dynamic" (Figma section 3394:69463, frame 3391:67505).
 * Same island → drop → pill motion as the check-in reward, carrying the avatar instead of
 * the token. The pill shows the OLD bonus ("8% Bonus") and rolls it to the new one
 * ("9% Bonus"); right column "Avatar / Lv. 90". The Avatar stat tile switches to the new
 * value at the same moment.
 */
const pct = (v: number) => `${Math.round(v)}%`;

export function AvatarIsland({ noti }: { noti: AvatarNoti }) {
  const { closeAvatarNoti, releaseStat } = useDailyReward();
  return (
    <IslandDrop
      icon={
        <span className="ai__avatar">
          <img src={avatarImg} width={30} height={30} alt="" />
        </span>
      }
      main={(play) => (
        <span className="ai__main">
          <Odometer from={noti.fromPct} to={noti.toPct} format={pct} decimals={0} play={play} duration={0.55} stagger={0.08} />
          <span> Bonus</span>
        </span>
      )}
      label="Avatar"
      value={`Lv. ${noti.toLevel}`}
      ariaLabel={`Avatar bonus up: ${noti.fromPct}% → ${noti.toPct}% (level ${noti.toLevel})`}
      onChange={() => releaseStat('avatar')}
      onDone={closeAvatarNoti}
    />
  );
}

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import atokSymbol from '../assets/atok-symbol.svg';
import { RULES, type DemoId } from '../features/daily-reward/config';
import { avatarPercent, distanceReward, firstReward, nextResetAt } from '../features/daily-reward/engine';
import { useDailyReward, type Preset } from '../features/daily-reward/store';
import { formatAtok, formatClock, formatDateTime, formatDuration, formatKm } from '../lib/format';

type StepStatus = 'done' | 'ready' | 'waiting' | 'locked';

/** Auto fast-forward speeds: simulated time per real second. */
const FF_SPEEDS = [
  { speed: 60, label: '1 phút/s' },
  { speed: 600, label: '10 phút/s' },
  { speed: 2400, label: '40 phút/s' },
];

const RULE_NOTES: Record<DemoId, string[]> = {
  d1: [
    'Daily reward bắt đầu lúc 07:00 và reset lúc 07:00 sáng hôm sau.',
    '3 lần check-in mỗi ngày. Sau lần 1 phải đợi 4 tiếng mới tới lần 2.',
    'Lần 3 tính theo quãng đường đi được SAU lần 2: 4 km = 1%, 8 km = 2%, 12 km = 3%. Mở khi đủ 4 km.',
    'Nút Bonus mở bottom sheet tương ứng với lần check-in hiện tại.',
  ],
  d2: [
    'Daily reward bắt đầu lúc 07:00 và reset lúc 07:00 sáng hôm sau. Số lớn trên card là tổng ATOK đã nhận trong ngày.',
    'Thanh check-in progress thể hiện 3 mốc và quá trình chờ 4 tiếng giữa các mốc. Mốc 3 hiện "???" cho tới khi nhận.',
    'Lần 1 = Avatar bonus (% theo level Avatar × 1.81). Lần 2 = Basic daily reward 1.81 ATOK (2 Digital Editions).',
    'Quãng đường được tính ngay khi vào app (từ 07:00), nhưng chỉ nhận thưởng ở lần 3: 4 km = 1%, 8 km = 2%, 12 km = 3%.',
    'Lần 3 cần đợi đủ 4 tiếng sau lần 2 và đi tối thiểu 4 km.',
    'Chạm vào ô Assets / Avatar / Distance để mở trang giải thích bonus.',
    'Nhận thưởng (mới): thông báo kiểu Dynamic Island – giọt mực rơi từ đảo xuống, giãn thành thanh đen, số dư chạy như đồng hồ đo rồi tự thu về (chạm vào thanh để đóng sớm). Chọn "Toàn màn hình (cũ)" ở trên để dùng lại màn pháo giấy.',
    'Sau khi nhận thưởng sẽ hiện pop-up Personal Mission (bấm Not now để tắt).',
    'Khi đi qua mốc 4 / 8 / 12 km sẽ hiện thông báo mở khóa bonus (kiểu Dynamic Island): mũi tên chạy tới mốc, mốc sáng lên và ổ khóa bật mở.',
    'Khi Avatar lên mốc bonus mới (vd. Lv 80 → 90: 8% → 9%) sẽ hiện thông báo Avatar bonus: số % cũ chạy sang số mới. Ô Avatar / Distance trên card cập nhật đúng lúc thông báo hiện số mới.',
  ],
};

const isMobileUi = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 719px), (pointer: coarse) and (max-height: 500px)').matches;

export function DemoPanel() {
  const d = useDailyReward();
  const { now, state, phase, rules, demo } = d;
  const n = state.checkIns.length;
  const [ffSpeed, setFfSpeed] = useState(600);

  // Keyboard shortcuts for presenting: N = skip wait, D = +1 km, R = reset, 1/2 = switch demo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'n') d.skipWait();
      if (k === 'f') d.setFastForward(d.fastForward ? 0 : ffSpeed);
      if (k === 'd') d.addDistance(1);
      if (k === 'r') d.reset();
      if (k === '1') d.setDemo('d1');
      if (k === '2') d.setDemo('d2');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [d, ffSpeed]);

  const meta =
    demo === 'd1'
      ? [
          { title: '1st check-in · Avatar bonus', reward: `${formatAtok(firstReward(state, rules))} ATOK` },
          { title: '2nd check-in · Basic daily reward', reward: `${formatAtok(rules.base)} ATOK` },
          { title: '3rd check-in · Distance bonus', reward: '1% / 2% / 3%' },
        ]
      : [
          {
            title: '1st check-in · Avatar bonus',
            reward: `${avatarPercent(state.avatarLevel)}% = ${formatAtok(firstReward(state, rules))}`,
          },
          { title: '2nd check-in · Basic daily reward', reward: `${formatAtok(rules.base)} ATOK` },
          { title: '3rd check-in · Distance bonus', reward: '1% / 2% / 3%' },
        ];

  const steps = meta.map((m, i) => {
    const done = n > i;
    const isCurrent = n === i;
    let status: StepStatus = done ? 'done' : 'locked';
    let note = done ? `Đã nhận +${formatAtok(state.checkIns[i].amount)} ATOK` : 'Chưa mở';
    if (isCurrent && phase.kind === 'ready') {
      status = 'ready';
      note = 'Sẵn sàng – bấm Check-in trên app';
    } else if (isCurrent && phase.kind === 'cooldown') {
      status = 'waiting';
      note = `Mở sau ${formatDuration(phase.unlockAt - now)}`;
    } else if (isCurrent && phase.kind === 'distance') {
      status = 'waiting';
      note = `Đã đi ${formatKm(state.distanceKm)} / ${rules.distanceTiers[0].km} km`;
    }
    return { ...m, status, note };
  });

  let skipLabel = 'Không có thời gian chờ';
  let skipHint = 'Check-in đang mở trên app.';
  let canSkip = false;
  if (phase.kind === 'cooldown') {
    skipLabel = 'Bỏ qua thời gian chờ 4 tiếng';
    skipHint = `Tua nhanh ${formatDuration(phase.unlockAt - now)} tới lần check-in tiếp theo.`;
    canSkip = true;
  } else if (phase.kind === 'distance' && phase.unlockAt) {
    skipLabel = 'Bỏ qua thời gian chờ 4 tiếng';
    skipHint = `Lần 3 mở khi đi đủ ${rules.distanceTiers[0].km} km – dùng mô phỏng di chuyển bên dưới.`;
    canSkip = true;
  } else if (phase.kind === 'distance') {
    skipHint = `Đã hết thời gian chờ. Lần 3 mở khi đi đủ ${rules.distanceTiers[0].km} km – dùng mô phỏng di chuyển bên dưới.`;
  } else if (phase.kind === 'done') {
    skipLabel = 'Sang ngày mới (07:00)';
    skipHint = `Đã nhận đủ 3 lần. Daily reward reset sau ${formatDuration(phase.resetAt - now)}.`;
    canSkip = true;
  }

  const walkLabel =
    rules.distanceTracking === 'afterSecond' ? 'Mô phỏng di chuyển (sau lần 2)' : 'Mô phỏng di chuyển (tính từ 07:00)';

  return (
    <aside className="panel" aria-label="Demo controls">
      <header className="panel__head">
        <img src={atokSymbol} width={36} height={36} alt="" />
        <div>
          <p className="panel__eyebrow">Atok App 2027 · Feature demo</p>
          <h1>Daily reward</h1>
        </div>
      </header>

      <div className="segmented" role="tablist" aria-label="Chọn bản demo">
        {(Object.keys(RULES) as DemoId[]).map((id, i) => (
          <button
            key={id}
            role="tab"
            aria-selected={demo === id}
            className={`segmented__item ${demo === id ? 'is-active' : ''}`}
            onClick={() => d.setDemo(id)}
          >
            {demo === id && (
              <motion.span className="segmented__thumb" layoutId="segmented-thumb" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
            )}
            <span className="segmented__label">
              {RULES[id].label}
              <kbd>{i + 1}</kbd>
            </span>
          </button>
        ))}
      </div>

      {demo === 'd2' && (
        <div className="reward-ui">
          <span className="panel__label">Màn nhận thưởng</span>
          <div className="reward-ui__options">
            {(
              [
                ['island', 'Dynamic Island (mới)'],
                ['screen', 'Toàn màn hình (cũ)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                className={`chip ${d.rewardUi === id ? 'is-active' : ''}`}
                onClick={() => d.setRewardUi(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="panel__label" style={{ marginTop: 10 }}>
            Nút tắt xem nhanh Dynamic Island
          </span>
          <div className="reward-ui__options">
            {(
              [
                [true, 'Hiện'],
                [false, 'Ẩn'],
              ] as const
            ).map(([on, label]) => (
              <button key={label} className={`chip ${d.islandShortcut === on ? 'is-active' : ''}`} onClick={() => d.setIslandShortcut(on)}>
                {label}
              </button>
            ))}
          </div>
          <p className="panel__hint">
            {isMobileUi() ? 'Nút tròn có hình "đảo" nổi trên màn hình' : 'Thanh nhỏ cạnh điện thoại'}: chạm để xem lại thông báo Check-in / Distance / Avatar /
            BDR mà không đổi dữ liệu.
          </p>
        </div>
      )}

      <div className="panel__clock">
        <div>
          <span className="panel__label">Giờ giả lập</span>
          <strong>{formatDateTime(now)}</strong>
        </div>
        <div>
          <span className="panel__label">Reset lúc 07:00 sau</span>
          <strong>{formatClock(nextResetAt(state) - now)}</strong>
        </div>
      </div>

      <section className="panel__section">
        <h2>Tiến trình trong ngày</h2>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i} className={`step step--${s.status}`}>
              <span className="step__dot">{s.status === 'done' ? '✓' : i + 1}</span>
              <div className="step__text">
                <p className="step__title">
                  {s.title}
                  <span className="step__reward">{s.reward}</span>
                </p>
                <p className="step__note">{s.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel__section">
        <h2>Điều khiển demo</h2>
        <motion.button
          className="panel-btn panel-btn--primary"
          disabled={!canSkip}
          onClick={d.skipWait}
          whileTap={canSkip ? { scale: 0.97 } : undefined}
        >
          <span className="panel-btn__icon">⏩</span>
          {skipLabel}
          <kbd>N</kbd>
        </motion.button>
        <p className="panel__hint">{skipHint}</p>

        <div className={`ff ${canSkip ? '' : 'is-disabled'}`}>
          <div className="ff__head">
            <span className="panel__label">Tua nhanh tự động</span>
            {d.fastForward > 0 && <span className="ff__live">● Đang tua ×{d.fastForward}</span>}
          </div>
          <div className="ff__row">
            <button
              className={`panel-btn ff__toggle ${d.fastForward ? 'is-on' : ''}`}
              disabled={!canSkip}
              onClick={() => d.setFastForward(d.fastForward ? 0 : ffSpeed)}
            >
              {d.fastForward ? '❚❚ Dừng' : '▶ Tua'}
              <kbd>F</kbd>
            </button>
            {FF_SPEEDS.map((s) => (
              <button
                key={s.speed}
                className={`chip ff__speed ${ffSpeed === s.speed ? 'is-active' : ''}`}
                onClick={() => {
                  setFfSpeed(s.speed);
                  if (d.fastForward) d.setFastForward(s.speed);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`walk ${d.tracking ? '' : 'is-disabled'}`}>
          <div className="walk__head">
            <span className="panel__label">{walkLabel}</span>
            <strong>{formatKm(state.distanceKm)} km</strong>
          </div>
          <div className="walk__meter">
            {rules.distanceTiers.map((t) => (
              <span key={t.km} className={state.distanceKm >= t.km ? 'is-on' : ''}>
                {t.km} km · {t.percent}% = {formatAtok(distanceReward(t.km, rules))}
              </span>
            ))}
          </div>
          <div className="walk__actions">
            <button className="panel-btn" disabled={!d.tracking} onClick={() => d.addDistance(1)}>
              +1 km <kbd>D</kbd>
            </button>
            <button className="panel-btn" disabled={!d.tracking} onClick={() => d.addDistance(4)}>
              +4 km
            </button>
            <button
              className={`panel-btn ${d.autoWalk ? 'is-on' : ''}`}
              disabled={!d.tracking}
              onClick={() => d.setAutoWalk(!d.autoWalk)}
            >
              {d.autoWalk ? '⏸ Dừng' : '🏃 Tự động đi'}
            </button>
          </div>
          {demo === 'd2' && (
            <>
              <p className="walk__hint">Đi qua mốc 4 / 8 / 12 km sẽ bật thông báo "mở khóa bonus" kiểu Dynamic Island.</p>
              <button className="panel-btn walk__preview" onClick={d.previewDistanceNoti}>
                🔓 Xem thông báo mở khóa mốc
              </button>
            </>
          )}
        </div>

        {demo === 'd2' && (
          <div className="walk">
            <div className="walk__head">
              <span className="panel__label">Avatar level (bonus lần 1)</span>
              <strong>
                Lv {state.avatarLevel} · {avatarPercent(state.avatarLevel)}%
              </strong>
            </div>
            <input
              className="range"
              type="range"
              min={1}
              max={100}
              step={1}
              value={state.avatarLevel}
              disabled={n > 0}
              onChange={(e) => d.setAvatarLevel(Number(e.target.value))}
              aria-label="Avatar level"
            />
            <p className="panel__hint">{n > 0 ? 'Đã check-in lần 1 – level được chốt cho hôm nay.' : 'Kéo để xem bonus lần 1 thay đổi theo level.'}</p>
            <p className="walk__hint">Kéo level lên qua một mốc (vd. 80 → 90) sẽ bật thông báo Avatar bonus kiểu Dynamic Island.</p>
            <button className="panel-btn walk__preview" onClick={d.previewAvatarNoti}>
              ⭐ {n > 0 || avatarPercent(state.avatarLevel) >= 12 ? 'Xem thông báo Avatar bonus' : 'Lên mốc Avatar tiếp theo'}
            </button>
          </div>
        )}
      </section>

      {demo === 'd2' && (
        <section className="panel__section">
          <h2>Cửa hàng Digital Edition</h2>
          <motion.button className="panel-btn panel-btn--primary" onClick={d.openShop} whileTap={{ scale: 0.97 }}>
            <span className="panel-btn__icon">🛒</span>
            Mở cửa hàng
          </motion.button>
          <p className="panel__hint">
            Trong app: Bonus → Basic daily rewards → Go to store. Đang sở hữu {d.ownedDE.length} DE · BDR {rules.base.toFixed(4)} ATOK.
          </p>
          <div className="reward-ui">
            <span className="panel__label">Xác thực khi Confirm</span>
            <div className="reward-ui__options">
              {(
                [
                  ['faceid', 'Face ID'],
                  ['pin', 'Nhập PIN'],
                ] as const
              ).map(([id, label]) => (
                <button key={id} className={`chip ${d.authMode === id ? 'is-active' : ''}`} onClick={() => d.setAuthMode(id)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="chips" style={{ marginTop: 10 }}>
            <button className={`chip ${d.lowBalance ? 'is-active' : ''}`} onClick={() => d.setLowBalance(!d.lowBalance)}>
              {d.lowBalance ? '✓ ' : ''}Số dư thấp (290.8826)
            </button>
            <button className="chip" onClick={d.resetShop}>
              ↺ Reset cửa hàng
            </button>
          </div>
        </section>
      )}

      <section className="panel__section">
        <h2>Nhảy nhanh tới trạng thái</h2>
        <div className="chips">
          {(
            [
              ['first', '1st check-in'],
              ['second', '2nd check-in'],
              ['third', '3rd check-in'],
              ['done', 'Hoàn thành'],
            ] as [Preset, string][]
          ).map(([p, label]) => (
            <button key={p} className="chip" onClick={() => d.jumpTo(p)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel__section">
        <h2>Logic {RULES[demo].label}</h2>
        <ul className="rules">
          {RULE_NOTES[demo].map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <button className="panel__reset" onClick={d.reset}>
        ↺ Reset {RULES[demo].label} <kbd>R</kbd>
      </button>
    </aside>
  );
}

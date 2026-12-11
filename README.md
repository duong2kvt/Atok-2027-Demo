**Live demo:** https://duong2kvt.github.io/Atok-2027-Demo/

**Standalone HTML:** https://duong2kvt.github.io/Atok-2027-Demo/Atok-Daily-Reward-Demo.html

## Deploy trên cloud

GitHub Actions tự cài dependency từ lockfile, kiểm tra TypeScript, build và deploy lên GitHub Pages khi nhánh main thay đổi. Workflow: .github/workflows/deploy-pages.yml. Đây là bản demo dùng dữ liệu và thời gian giả lập, chưa có ví hoặc phần thưởng thật.

# Atok App 2027 · Daily reward — Interactive demo (Demo 01 + Demo 02)

Bản demo tương tác (production-like) của tính năng **Daily reward / Check-in**, dựng từ Figma
`Atok App | 2027 → Home-Daily reward → Demo - 01`.

## Mở nhanh (không cần cài gì)

Mở file **`Atok-Daily-Reward-Demo.html`** bằng Chrome / Edge / Safari (double-click). Toàn bộ ảnh, font,
animation đã được đóng gói trong 1 file.

## Chạy source

```bash
npm install
npm run dev              # http://localhost:5173  (mở được cả trên điện thoại cùng mạng LAN)
npm run build            # build production vào dist/
npm run build:standalone # build lại file 1-trang trong dist-standalone/index.html
```

## Cách trình bày

| Khu vực | Mô tả |
| --- | --- |
| Điện thoại (phải) | App thật: Check-in → màn nhận thưởng (motion từ Figma) → Collect → số dư tăng, nút chuyển sang đếm ngược. Nút **Bonus** mở bottom sheet tương ứng từng lần check-in (kéo xuống / chạm nền để đóng). |
| Bảng điều khiển (trái) | **⏩ Bỏ qua thời gian chờ** (phím `N`), **Tua nhanh tự động** 1 phút/s · 10 phút/s · 40 phút/s (phím `F`, thanh progress chạy theo và tự dừng khi tới lượt check-in), **Mô phỏng di chuyển** +1 km (`D`) / +4 km / tự động đi, **Nhảy nhanh** tới từng trạng thái, **Reset** (`R`). Có tóm tắt logic của từng bản demo. |

Trên điện thoại (màn hẹp < 720px hoặc điện thoại xoay ngang), demo chạy **như một app thật**: màn hình giãn theo đúng chiều rộng và chiều cao của máy (không còn viền trắng trên máy dài 20:9 như Redmi Note 13), tự co giãn khi thanh địa chỉ trình duyệt ẩn/hiện, chặn kéo-để-tải-lại và phóng to, ẩn thanh home giả của iOS. Trên Android, lần chạm đầu tiên sẽ bật **toàn màn hình** (ẩn thanh trình duyệt + thanh hệ thống); có nút bật/tắt trong bảng điều khiển. Bảng điều khiển thu gọn thành **nút menu nổi** (góc phải dưới, kéo thả để đổi vị trí; chấm xanh = đang tua/tự đi), chạm để mở bottom sheet, đóng bằng ✕, chạm nền tối hoặc vuốt thanh tiêu đề xuống. Trên desktop vẫn hiển thị panel bên trái như cũ.

Mẹo: mở file `Atok-Daily-Reward-Demo.html` trực tiếp (hoặc qua `npm run dev` trong cùng mạng LAN) để có trải nghiệm toàn màn hình tốt nhất; trang artifact trên claude.ai có thể chặn chế độ toàn màn hình.

Trạng thái được lưu trong trình duyệt (localStorage) nên refresh không mất tiến trình; bấm Reset để làm lại từ 07:00.

## Chuyển giữa 2 bản demo

Segmented **Demo 01 / Demo 02** ở đầu bảng điều khiển (phím `1` / `2`). Mỗi bản giữ trạng thái và đồng hồ riêng.

### Demo 02 (Figma `Demo Home 02`, node 3332:82175 – bản cập nhật 02/12)

- Card mới trên nền xám: **ATOK collected today** (tổng đã nhận trong ngày), thanh **check-in progress** 3 mốc kèm số thưởng từng mốc (mốc 3 hiện `???` tới khi nhận), đường nối giữa các mốc chạy dần trong 4 tiếng chờ.
- 3 ô chỉ số: **Assets** (BDR 1.81 ATOK từ 2 Digital Editions), **Avatar** (% theo level), **Distance** (km + vòng 3 nấc). Chạm từng ô → trang giải thích (Basic daily rewards / Avatar bonus / Distance bonus) với nhãn **Current**.
- Lần 1 = Avatar bonus: % level × 1.81 (Level 80 → 8% = 0.1448). Lần 2 = 1.81 ATOK. Lần 3 = Distance bonus 1/2/3% × 1.81 tại 4/8/12 km.
- Quãng đường tính ngay từ 07:00, chỉ trả thưởng ở lần 3; lần 3 cần đợi đủ 4 tiếng sau lần 2 và đi tối thiểu 4 km.
- **Nhận thưởng (Demo 02, mới 07/12 – Figma 3387:66587)**: thông báo kiểu **Dynamic Island** (`src/features/daily-reward/v2/RewardIsland.tsx`). Một "đảo" đen hiện dưới thanh trạng thái → giọt mực (blob, hiệu ứng gooey bằng SVG filter) chảy ra, đứt và rơi xuống mang theo token → chạm đích thì nén lại rồi giãn ngang thành thanh 350×56 → hiện "1st Check-in / +0.1448", số dư hiện mờ dần rồi **chạy số kiểu đồng hồ đo** từ số dư cũ sang số dư mới (`src/components/Odometer.tsx`) → giữ ~1.5s rồi thu ngược về đảo và cộng thưởng (cả chuỗi ≈ 3.8s, đã rút gọn 07/12 từ ≈ 6.4s). Chạm vào thanh để đóng sớm.
- **Thông báo mở khóa mốc Distance bonus (Demo 02, 07/12 – Figma section 3391:67504)**: `src/features/daily-reward/v2/DistanceIsland.tsx`. Khi quãng đường đi qua mốc 4 / 8 / 12 km (bấm +1 km / +4 km / Tự động đi), "đảo" dưới thanh trạng thái giãn thành thẻ đen 350×120 → mũi tên vị trí chạy từ **điểm xuất phát** của chặng (0 km, hoặc mốc trước đó) dọc thanh tiến trình, phần xanh lấp theo, hình người **đi bộ tại chỗ** (chân/tay chuyển động, `src/components/Walker.tsx`) → tới mốc thì mốc sáng lên (gợn sóng) và ổ khóa mở theo video ổ khóa v2 (quai nhấc lên rồi lật 180° quanh chân phải sang bên phải như xoay 3D, thân khóa lùi nhẹ sang trái, lỗ khóa xoay như vặn chìa – `src/components/UnlockLock.tsx`) → giữ ~1.5s rồi thu về đảo (chạm để đóng sớm). Nút **"🔓 Xem thông báo mở khóa mốc"** trong bảng điều khiển để xem lại bất cứ lúc nào.
- **Thông báo Avatar bonus lên mốc (Demo 02, 07/12 – Figma section 3394:69463)**: `src/features/daily-reward/v2/AvatarIsland.tsx`, dùng chung khung chuyển động với màn nhận thưởng (`IslandDrop` trong `RewardIsland.tsx`): đảo → giọt mang ảnh avatar rơi xuống → giãn thành thanh 350×56 → "8% Bonus" chạy số sang "9% Bonus", bên phải "Avatar / Lv. 90". Kéo thanh Avatar level qua một mốc (vd. 80 → 90) hoặc bấm **"⭐ Lên mốc Avatar tiếp theo"** (sau khi đã check-in lần 1, nút này chỉ phát lại thông báo).
- **Đồng bộ ô Avatar / Distance trên card**: khi thông báo bonus đang chạy, hai ô này giữ giá trị cũ; đúng lúc thông báo hiện bonus mới (số % bắt đầu chạy / ổ khóa mở) thì ô cập nhật: vòng tròn progress lấp tới giá trị mới, số % cuộn lên, vòng sáng lan ra và ô nảy nhẹ.
- **Cập nhật UI card Daily reward (11/12 – Figma "Demo Home 02" 3332:82175)**: tiêu đề + số ATOK căn giữa; thanh check-in mới (mốc 20px: viền xám / viền đen khi tới lượt / đĩa đen bóng có dấu ✓ khi xong, đường nối đen), số thưởng dưới mỗi mốc có icon token; 3 ô Assets / Avatar / Distance đều có badge (đỏ – lửa, xanh dương & xanh lá – mũi tên kép), ô Assets có icon token; nút **Check-in** đen bóng, khi chờ chuyển thành thanh sáng **"Next Check-in 03 | 59 | 59"** (hết lượt trong ngày: "New rewards in …").
- **Số thưởng lần 3** không còn để "???" khi đã có bonus Distance: hiển thị = BDR (1.81) × % Distance hiện tại (vd. 1% → 0.0181, 2% → 0.0362). Chỉ hiện "???" khi chưa đạt mốc 4 km.
- **Số trên card Demo 02 (11/12)**: tối đa 2 chữ số thập phân (0.3872 → 0.39, 198.7797 → 198.78, 1.81 giữ nguyên). Số dư và các thông báo Dynamic Island vẫn giữ 4 số như Figma.
- **Nút tắt xem nhanh Dynamic Island (11/12)** – `src/demo/IslandShortcut.tsx`: bật/tắt trong bảng điều khiển ("Nút tắt xem nhanh Dynamic Island: Hiện / Ẩn", nhớ lựa chọn). Desktop: thanh nhỏ cạnh điện thoại; điện thoại: nút tròn hình "đảo" kéo thả được, chạm để mở 4 lựa chọn **Check-in / Distance / Avatar / BDR**. Chỉ phát lại thông báo, không đổi dữ liệu (không cộng số dư, không đổi level/km).
- Màn nhận thưởng toàn màn hình **cũ** (có pháo giấy, `RewardScreen.tsx`) vẫn giữ nguyên code; bật lại bằng lựa chọn **"Màn nhận thưởng → Toàn màn hình (cũ)"** trong bảng điều khiển (Demo 02). Pháo giấy dùng mảnh giấy cong từ Figma "Confetti 2" (node 3332:83200).
- Sau khi bấm **Collect** sẽ hiện pop-up **Personal Mission** (Bonus ATOK). **Not now** để tắt; **More ATOK** chỉ là demo UI.
- Bảng điều khiển có thanh kéo **Avatar level** để xem bonus lần 1 thay đổi.

### Cửa hàng Digital Edition (Demo 02, 11/12 – Figma section "Shop" 2465:40713)

- Mở từ **Bonus → Basic daily rewards → Go to store** (trang Assets hoặc bottom-sheet), hoặc nút **"🛒 Mở cửa hàng"** trong bảng điều khiển.
- **Motion Intro (11/12)** – `src/features/shop/ShopIntro.tsx`: bấm Go to store → màn tối → **video AI** `intro-fridge.mp4` (Dreamina Video 1.0, khung đầu = tủ đóng tối, khung cuối = poster; cắt bỏ 2.3s đầu tối/thừa, bắt đầu ngay lúc cửa tủ hé mở): cửa tủ hé mở, nhân vật ló vào, đèn bật sáng, nhân vật với lấy chiếc xe → logo DE, câu chữ (hiện từng từ) và nút Explore lần lượt hiện ra (chạm để bỏ qua). Nếu trình duyệt không phát được video thì tự dùng bản motion 2 khung ảnh `intro-dark.webp` / `intro-lit.webp` (tạo bằng Nano Banana trong Figma Weave). Video quay sẵn để trình bày: `Atok-Shop-Intro.mp4`.
- Luồng: **Intro** (Explore) → **Digital Edition** (lưới 10 level, cuộn thì tiêu đề hiện trên thanh nav) → **Chi tiết level** (Attributes: Base Daily Reward / Referral Multiplier / Discount) → **Review redemption** (Fee 0, Discount 20% tối đa 1,000 ATOK, Total, Balance) → **Confirm** → **Face ID** hoặc **Nhập PIN** (bàn phím số iOS, gõ đủ 6 số; bàn phím máy tính cũng dùng được) → Loading → **Redemption successful** (copy Transaction ID; Share / Save image / Support chỉ là demo UI).
- Sau khi mua: trừ số dư, "Remaining" của level giảm 1, ô **Assets** tăng BDR + số Digital Editions, và hiện thông báo Dynamic Island **BDR** (Figma 3652:105067) chạy số BDR cũ → mới.
- **Không đủ số dư**: bật **"Số dư thấp (290.8826)"** trong bảng điều khiển → Review hiện "Insufficient balance", nút Confirm bị khóa, **More ATOK** mở bottom-sheet (Daily check-in quay về Home; Mission / Chat là demo UI). Tắt lại để khôi phục số dư.
- **Reset cửa hàng** xóa các DE đã mua (lưu trong `localStorage` `atok.shop.v1`).
- Giả định demo: Figma chỉ có thông số Level 10 (BDR 193.9394, ×0.8, 16%); level 1–9 suy ra theo giá gấp đôi mỗi level (BDR giảm một nửa mỗi level, Referral ×0.08·L, Discount 1.6·L%). Total = giá − 1,000 (Figma ghi 7,314,185.71 – lệch phép tính). Code: `src/features/shop/` (`data.ts` số liệu, `ShopFlow.tsx` màn hình, `BdrIsland.tsx`), CSS `src/styles/shop.css`.

## Logic Demo 01 (theo note trong Figma)

- Daily reward bắt đầu lúc **07:00**, reset lúc 07:00 sáng hôm sau (đồng hồ ở góc card là thời gian còn lại).
- 3 lần check-in/ngày:
  1. **1st** — Avatar bonus · 0.1584 ATOK → chờ **4 tiếng**.
  2. **2nd** — Basic daily reward · 1.98 ATOK → bắt đầu đo quãng đường.
  3. **3rd** — Distance bonus: 4 km = 1%, 8 km = 2%, 12 km = 3% (× 1.98 ATOK). Mở khi đi đủ 4 km.

Mọi con số/quy tắc của cả 2 bản nằm ở `src/features/daily-reward/config.ts` (`RULES.d1`, `RULES.d2`).
`thirdRequiresCooldown` — Demo 01 đang để `false` (đúng design: lần 3 mở khi đủ 4 km), Demo 02 để `true`.

## Cấu trúc

```
src/
  features/daily-reward/
    config.ts          # số liệu & quy tắc
    engine.ts          # logic thuần (phase, phần thưởng, reset ngày) – dễ port sang backend
    store.tsx          # state + đồng hồ giả lập + điều khiển demo
    DailyRewardCard.tsx, RewardScreen.tsx, BonusSheet.tsx   # Demo 01
    v2/DailyRewardCardV2.tsx, v2/BonusPage.tsx              # Demo 02
  screens/HomeScreen.tsx
  components/          # StatusBar, Button, AnimatedNumber, AtokToken (motion xoay token)
  demo/DemoPanel.tsx   # bảng điều khiển cho buổi trình bày
  assets/              # asset xuất từ Figma
```

Stack: React 18 + TypeScript + Vite + Motion (motion.dev).

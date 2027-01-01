# implementation_plan.md — Realm Guardian (Bản điều chỉnh ưu tiên)

> **Trọng tâm hiện tại:** **Hub (Trạm Gác + Tutorial Zone) → UI người chơi trong Hub → 3 Class (Kiếm / Thương / Nỏ)**
> Boss 2–4, kinh tế/crafting thật, save và closed test được dời xuống sau khi 3 trọng tâm trên chạy mượt.
> Đã hoàn tất 13/14 mục nền tảng M0 Core từ bản kế hoạch trước (chỉ thiếu input `interact` phím F và gộp Tutorial Zone vào Hub).

## 1. Thứ tự ưu tiên mới

```
P0 (Xong)  M0 Core: Movement, Input 8 hướng, Combat core, Break Bar, Boss 1 greybox
   │
P1 (Ngay)  Hub (Trạm Gác) & TrainingZone (C1–C3, Rương, Dummy bật/tắt, 3 Marker2D để dành)
   │
P2 (Tiếp)  UI người chơi trong Hub (HUD, Rương 2 tab, Loadout/Form, Quest, Thợ rèn, Bestiary, Esc)
   │
P3 (Tiếp)  3 Class (SkillCooldown, ArrowAmmo, Thương, Nỏ, Passive, tách 2 lớp sprite)
   │
P4 (Sau)   Boss 2–4, Kinh tế, Crafting thật, SaveSystem JSON & Loot
   │
P5 (Cuối)  Pixel Art, VFX, Audio & Closed Test (20–50 người)
```

## 2. Xung đột tài liệu cần xử lý (R-08)

| Mã | Chủ đề | Giải pháp đề xuất |
|---|---|---|
| CF-01 | M0-13b tách Tutorial Stage riêng vs gộp vào Hub | Gộp `M0-13b` vào scene `Hub` qua `TrainingZone (Area2D)` |
| CF-02 | Hub tắt combat vs Dummy tập đánh/parry | Bật `combat_enabled` chỉ khi người chơi ở trong `TrainingZone` |
| CF-03 | Thiếu input action `interact` (phím F) | Thêm `interact` ở `H-01` |
| CF-04 | CD gộp Rương + Loadout vs 2 bản vẽ PNG tách Rương 2 tab | Theo PNG mới nhất: Rương 2 tab (`Material` / `Equipment`) + nút `Loadout · <Vũ khí>` |
| CF-05 | CD §6.1 tiêu đề ghi 16 px nhưng giá trị & plan là 32 px | Dùng `unit_to_px = 32.0` (Q-64 đã chốt), sửa ghi chú tiêu đề |
| CF-06 | `ClassData.sprite_frames` đơn vs tách 2 lớp | Tách `body_sprite_frames` (chung) + `weapon_sprite_frames` (riêng) |

## 3. Danh sách task chi tiết

### P0 — M0 Core (đã xong)
- [x] M0-01..M0-13: Khởi tạo Godot 4.7, Enums, Autoload (EventBus/GameState/SaveSystem), Player Resource, Combat Core, Player movement/input/heal, Class 1 (trừ Skill), Break Bar, Khung Boss, Boss 1, Arena greybox + DebugOverlay.
- [~] M0-13b: Đã gộp vào H-03 & H-04 (không làm scene riêng).

### P1 — Hub (Trạm Gác) & Sân tập Tutorial (Ưu tiên 1)
**Câu hỏi cổng:** `T-04`, `T-17`, `R-37` (duyệt tạo class `TrainingZone`, `TrainingDummy`, `TrainingChest`).

- [ ] **H-01** Bổ sung input action `interact` (phím F) & nền scene Hub rộng cuộn ngang (`Camera2D`), dùng lại `Player.tscn` với cờ `combat_enabled` theo vùng.
- [ ] **H-02** Dựng bố cục Trạm Gác trái → phải: `Sự kiện (Marker2D)` · `Cửa hàng (Marker2D)` · `Spawn` · `Rương + Biển phím` · `TrainingZone` · `Thợ rèn` · `Buff trước quest (Marker2D)` · `Bảng Quest / Bestiary` · `Cổng Vết Nứt`.
- [ ] **H-03** Dựng `TrainingChest` (F mở/đóng Rương), `DummySwitch` (F bật/tắt, mặc định TẮT), `TrainingDummy` (dùng lại Hurtbox/Hitbox + `BossSkillData` telegraph 0.7s / active 0.3s / recovery 1.2s; HP người chơi ≥ 1). Rời khu tự TẮT dummy và hồi đầy HP/Energy.
- [ ] **H-04** Dựng đường tập C1 (1.5u = 48px), C2 (3.0u = 96px), C3 (giếng 2 tường cao 8.0u = 256px). Cả 3 class qua được không cần Dash / Nhảy kép (R-35). Chặn bởi: `T-04`.
- [ ] **H-05** Nối chuyển cảnh Hub ↔ Arena Boss 1 greybox và trả về đúng điểm spawn Hub.

### P2 — UI người chơi trong Hub (Ưu tiên 2)
**Câu hỏi cổng:** `T-17`, `Q-35`. Phong cách theo 2 bản vẽ PNG Rương: nền `#161b22`, viền `#8b949e`, nhấn `#e5a93c`.

- [ ] **U-01** HUD người chơi 2 chế độ: Hub thường (HP/Energy gọn + Vàng + Vũ khí + gợi ý `[F]`) và TrainingZone (HP, Energy, Skill + CD, sạc tên, trạng thái Dummy). Chặn bởi: `Q-35`.
- [ ] **U-02** UI Rương 2 tab (`Material` lưới 8×4 + chi tiết T/Đ/H; `Equipment` 6 ô đang trang bị + lọc + lưới 6×2 + nút `Loadout · <Vũ khí>`).
- [ ] **U-03** UI Loadout & Chọn Form kiểu Monster Hunter (tab Kiếm / Thương / Nỏ, nhớ Form riêng từng loại vũ khí, khóa trong arena). Chặn bởi: `T-19`.
- [ ] **U-04** UI Bảng Quest (4 boss, lần đầu miễn phí, nút `Mở Loadout` / `Nhận quest`). Chặn bởi: `Q-54`, `Q-55`, `Q-59`.
- [ ] **U-05** UI Thợ rèn 3 tab (`Chế tạo` / `Nâng cấp` / `Mua nguyên liệu`) với dữ liệu khung & lời thoại mẫu.
- [ ] **U-06** UI Bestiary 4 cấp (`UNMET`, `ENCOUNTERED`, `SEEN_MOVES`, `DEFEATED`).
- [ ] **U-07** Overlay tạm dừng (`Esc`), chuẩn hóa prompt `[F]` và biển “Sắp mở”.

### P3 — Hoàn thiện 3 Class (Ưu tiên 3)
**Câu hỏi cổng:** `T-01`, `T-02`, `T-03`, `T-18`.

- [ ] **C-01** `SkillCooldown`, `ArrowAmmo` và bổ sung Skill F1/F2 (parry 12f) cho Class 1 (Kiếm). Chặn bởi: `Q-35`, `Q-42`.
- [ ] **C-02** Class 2 — Thương (`SpearData`, `class_spear.tres`, khuyết Dash, pogo chéo 45°, Charge F1/F2 & Skill F1/F2). Chặn bởi: `T-03`, `Q-39`.
- [ ] **C-03** Class 3 — Nỏ (`ArcherData`, `class_archer.tres`, HP ×0.7, khuyết Charge, Heal Instant, Skill F1 KICKUP). Chặn bởi: `T-01`, `Q-13`, `Q-14`.
- [ ] **C-04** Passive Shadow Step (Class 1) và Đầu Thương (Class 2). Chặn bởi: `T-02`, `T-03`.
- [ ] **C-05** Tách 2 lớp sprite trên `ClassData` (`body_sprite_frames` dùng chung + `weapon_sprite_frames` riêng theo vũ khí).
- [ ] **C-06** Kiểm thử 3 Class trên Dummy, đường C1–C3, đổi Loadout/Form và đánh Boss 1 greybox.

### P4 — Boss 2–4, Kinh tế, Crafting & Save thật (Sau ưu tiên)
- [ ] **B-01** Boss 2 — Pháp Sư Quạ (Minion, tắt Break Bar). Chặn bởi: `Q-47`, `Q-19`, `Q-58`.
- [ ] **B-02** Boss 3 (bay) & Boss 4 (dịch chuyển + platform). Chặn bởi: `Q-20`, `T-06`.
- [ ] **B-03** Resource 32 món trang bị, `DataIndex` & `SaveSystem` JSON ghi an toàn. Chặn bởi: `Q-24`, `Q-26`, `T-11`, `Q-65`.
- [ ] **B-04** `QuestManager`, `LootService`, `CraftingService` nối vào UI U-04..U-06. Chặn bởi: `T-10`, `Q-27`, `Q-54`, `Q-55`.

### P5 — Pixel Art, VFX, Audio & Closed Test
- [ ] **A-01** Kiểm kê `res://assets` & thay sprite/UI/tileset thật.
- [ ] **A-02** VFX telegraph (vàng/đỏ/xanh), tín hiệu Break Bar ẩn, SFX & nhạc.
- [ ] **A-03** Telemetry, xuất build & closed test 20–50 người.

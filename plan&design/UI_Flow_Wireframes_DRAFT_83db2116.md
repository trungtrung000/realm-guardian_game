# Realm Guardian – Luồng game & Wireframe (DRAFT)

Nhãn: [GDD]/[SD] đã có trong tài liệu; [ĐX] đề xuất chờ duyệt; TODO chưa chốt. Bổ sung cho GDD 2.4, 11.3 và SD 15.2. Bố cục mọi wireframe là [ĐX].

## 1. Luồng game

```mermaid
flowchart TD
  A[Mở game] --> B[Menu chính - ĐX]
  B --> C[Spawn ở Hub - ĐX điểm cố định]
  C --> D[Bảng quest]
  D --> E{Lần vào thứ 2 trở đi?}
  E -- Có, đủ Vàng --> F[Trừ phí]
  E -- Có, thiếu Vàng --> X[TODO Q-59]
  E -- Không --> G[Loadout]
  F --> G
  G --> H[Arena]
  H -- Thắng --> I[Kết quả: nguyên liệu, Vàng]
  H -- Chết hoặc hết giờ --> J[Kết quả thua - ĐX]
  J -- Đánh lại --> E
  J -- Về Hub --> C
  I --> C
  C --> K[Thợ rèn]
  K --> C
  C --> L[Bestiary / Rương]
  L --> C
```

## 2. HUD trong trận [GDD 11.1]

```
┌────────────────────────────────────────────┐
│ HP     ██████████░░░                       │
│ Energy ██████░░░░░░░                       │
│ [Skill F1/F2 + CD]   Sạc tên: TODO (Q-35)  │
│                                            │
│        (không có HP boss, Break Bar)       │
└────────────────────────────────────────────┘
```

## 3. Menu chính [ĐX]

```
REALM GUARDIAN
  > Tiếp tục
    Game mới
    Thoát
```

## 4. Bảng quest

```
┌ QUEST ─────────────┬───────────────────────┐
│ > Golem Đất        │ Realm: Element        │
│   Pháp Sư Quạ 🔒   │ Phí: TODO (Q-55)      │
│   Drone 🔒         │ Thưởng: TODO (Q-55)   │
│   Fly Eyes 🔒      │ Thời gian: TODO (Q-54)│
│                    │ [Nhận quest]  [Đóng]  │
└────────────────────┴───────────────────────┘
```

## 5. Loadout

```
┌ VŨ KHÍ: [Kiếm] [Thương] [Nỏ] ──────────────┐
│ Trang bị            │ Form                 │
│ Vũ khí  [______]    │ Input 1: (F1) (F2)   │
│ Đầu     [______]    │ Input 2: (F1) (F2)   │
│ Thân    [______]    │──────────────────────│
│ Tay     [______]    │ Boss (theo Bestiary) │
│ Chân    [______]    │                      │
│ Charm   [______]    │ [Quay lại] [Vào trận]│
└─────────────────────┴──────────────────────┘
```

## 6. Kết quả

```
THẮNG                         THUA [ĐX]
Nguyên liệu: ...              Lý do: hết HP / hết giờ
Vàng: +___                    [Đánh lại - phí ___]
[Về Hub]                      [Về Hub]
```

## 7. Thợ rèn

```
┌ [Chế tạo] [Nâng cấp] [Mua nguyên liệu] ────┐
│ Danh sách món   │ Chỉ số trước → sau       │
│ > ...           │ Nguyên liệu: có / cần    │
│                 │ Vàng: ___    [Xác nhận]  │
└─────────────────┴──────────────────────────┘
```

## 8. Bestiary [SD 14.2]

```
┌ Danh sách ──┬ Tên / Realm ─────────────────┐
│ > Boss 1    │ Mô tả (mức "Đã gặp")         │
│   ???       │ Đòn đã thấy: ...             │
│   ???       │ Nguyên liệu, gợi ý (Đã hạ)   │
└─────────────┴──────────────────────────────┘
```

## 9. Rương (Hub)

Nội dung UI: TODO. Draft Class Design đang gộp Rương với Loadout; cần chốt (T-17).

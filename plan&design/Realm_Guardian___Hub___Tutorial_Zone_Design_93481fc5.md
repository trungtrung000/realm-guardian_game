# Realm Guardian – Thiết kế Tutorial Zone trong Hub

Bản đề xuất v0.1 • 11/12/2026 • Chưa duyệt

Nhãn: **\[Yêu cầu\]** do bạn nêu; **\[ĐX\]** đề xuất, cần duyệt; **TODO** chưa chốt.

## 1. Kết quả kiểm tra

GDD v1.9, SD v0.2 và implementation\_plan.md **chưa có tutorial zone**. Class Design (CD) không có trong project nên chưa kiểm tra được.

Yêu cầu này mâu thuẫn với tài liệu hiện tại. Theo R-08, yêu cầu trực tiếp của bạn được ưu tiên.

| Tài liệu đang ghi | Yêu cầu mới | Xử lý \[ĐX\] |
| --- | --- | --- |
| GDD 10.1: prototype không có phòng luyện tập | Có khu tutorial | Là một góc của Hub, không phải scene riêng |
| GDD 10.1, SD 11.2: Hub không có combat; plan M2-08: combat\_enabled = false | Dummy đánh được, có thể tấn công | Chỉ bật combat khi người chơi ở trong khu tập |

## 2. Bố cục

&#91;embedded content: sơ đồ toàn Hub · các khu và chỗ để dành\]

Hub được chia sẵn chỗ cho tính năng sau \[Yêu cầu\]. Vị trí từng khu là \[ĐX\].

| Chỗ để dành | Vị trí \[ĐX\] | Còn phải thiết kế |
| --- | --- | --- |
| Cửa hàng | Bên trái | Bán gì, giá bằng Vàng |
| Sự kiện | Ngoài cùng bên trái | Loại sự kiện, thời gian, phần thưởng |
| Buff trước quest | Giữa thợ rèn và bảng quest, trên đường đi nhận quest | Loại buff, giá, thời hạn, có cộng dồn không |

- Prototype chỉ chừa đất trống hoặc biển "Sắp mở", không viết logic. GDD 10.1 ghi chưa có cửa hàng vật phẩm; buff và sự kiện chưa có trong tài liệu.
- Mỗi chỗ để dành là một Marker2D trong scene Hub, sau này gắn scene con vào mà không phải xếp lại map.
- GDD 10.1 đang ghi Hub "nhỏ, 1 khu vực". Bản này vẫn là 1 scene, nhưng rộng hơn và camera cần cuộn ngang.

&#91;embedded content: bản vẽ thử khu tutorial · nhìn ngang\]

Người chơi đi từ trái sang phải. Không khu nào bắt buộc, và thợ rèn cùng bảng quest không bị chặn.

## 3. Rương \[Yêu cầu: 1 rương\]

- Đứng trong vùng của rương, trên mặt đất, nhấn **F** để tương tác và mở UI rương \[Yêu cầu\]. Cần thêm input action `interact` (phím F) vào danh sách ở SD 4.1 và M0-01.
- Gợi ý "\[F\] Mở rương" hiện khi người chơi đứng trong vùng \[ĐX\].
- Khi UI mở, nhân vật đứng yên và không nhận input combat. Nhấn F hoặc Esc để đóng \[ĐX\].
- Có bảng chỉ dẫn phím đặt cạnh rương \[ĐX\].
- **Nội dung UI rương: TODO.** Nếu rương cho thưởng một lần thì save phải lưu trạng thái đã mở, tức là thêm một trường vào schema.

## 4. Dummy \[Yêu cầu: 1 dummy, bật/tắt tấn công\]

| Mục | Thiết kế \[ĐX\] |
| --- | --- |
| Công tắc | Đứng cạnh, nhấn F để đổi BẬT / TẮT; đèn trên công tắc báo trạng thái |
| Mặc định | TẮT mỗi lần vào Hub, không lưu vào save |
| HP | Không chết; số sát thương chỉ hiện khi bật debug (đã chốt trong GDD) |
| Khi TẮT | Đứng yên, nhận đòn, dùng để tập đánh và pogo |
| Khi BẬT | Lặp một đòn cận chiến, parry được |
| Thời gian đòn | Mượn số nháp “Đập 1 tay” của Golem: telegraph 0.7s, active 0.3s, recovery 1.2s |
| Sát thương | Tier Vừa; HP người chơi không xuống dưới 1 |
| Rời khu tập | Dummy tự TẮT, HP và Energy người chơi hồi đầy |
| Break Bar | Không có trong bản này |

## 5. Khu nhảy và bám tường \[Yêu cầu\]

Số liệu theo đơn vị unit; quy đổi sang pixel là TODO(Q-64). Kích thước địa hình là \[ĐX\], cần playtest.

| Trạm | Địa hình | Tập gì |
| --- | --- | --- |
| C1 | Bục cao 1.5 unit | Nhấn nhanh Space (nhảy thấp) |
| C2 | Bục cao 3 unit | Giữ Space (nhảy cao, tối đa nháp 3.5) |
| C3 | Giếng hai tường, cao 8 unit | Bám tường, trượt, wall jump lên đích |

- Bề rộng giếng: TODO(T-04), vì chưa biết số nào trong “5 / 3 unit” là lực ngang.
- Cả 3 class phải qua được C1–C3 mà không cần Dash hay Nhảy kép, theo tinh thần R-35.
- Tường bám được dùng quy ước hình ảnh riêng (SD 11.1). Ngã xuống không mất HP.

## 6. Gợi ý triển khai

```
Hub
└─ TrainingZone (Area2D: bật/tắt combat_enabled)
   ├─ Chest (Area2D)
   ├─ DummySwitch (Area2D)
   ├─ TrainingDummy (Hurtbox, Hitbox)
   └─ MovementCourse (TileMapLayer)
```

- Dùng lại Hurtbox, Hitbox và Player. Thời gian đòn của dummy để trong một file .tres kiểu BossSkillData, không hardcode (R-17).
- Class mới (TrainingZone, TrainingDummy, TrainingChest) và thư mục mới cần bạn đồng ý trước khi code (R-37).

## 7. Task đề xuất: M2-11 Tutorial Zone

Làm sau M2-08 (Hub).

- Xong khi: mở được rương; bật/tắt được đòn của dummy; ra khỏi khu thì combat tắt; cả 3 class qua được C1–C3.
- Chặn bởi: nội dung rương, T-04, Q-64, T-17 (movement trong Hub).

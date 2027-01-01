# Realm Guardian – Art Style & VFX

Đề xuất v0.2 • 12/12/2026 • Chưa duyệt

Nhãn: **\[Yêu cầu\]** do bạn nêu; **\[GDD\]** / **\[SD\]** đã có trong tài liệu; **\[ĐX\]** đề xuất; **TODO** chưa chốt.

## 1. Quy tắc dùng asset \[Yêu cầu\]

1. Ưu tiên dùng asset có sẵn trong `res://assets`.
2. Nếu chưa đúng nhu cầu, chỉnh từ asset có sẵn: đổi màu, cắt ghép, phóng theo số nguyên. \[ĐX\]
3. Chỉ thiết kế mới khi không chỉnh được. Asset mới phải theo asset gốc về kích thước pixel, bảng màu, viền, hướng sáng và tốc độ animation.
4. Thiếu asset thì dùng greybox, ghi vào bảng ở mục 5, không tự lấy nguồn ngoài. \[ĐX\]
5. Kiểm tra giấy phép trước khi chỉnh sửa hoặc phát hành, và ghi vào bảng nguồn (GDD 12.3). \[ĐX\]

Lưu ý: instruction.md R-14 cấm AI agent tạo sprite và âm thanh. Agent chỉ viết mô tả asset cần làm, trừ khi bạn đổi R-14.

## 2. Art style đã có

- Pixel art, 2D nhìn ngang. \[GDD 12.1\]
- Render 1280×720, scale số nguyên, giữ pixel sắc nét. \[GDD 12.1\]
- Telegraph của boss luôn nổi bật so với nền; luôn đọc được dáng người chơi. \[GDD 12.1\]
- Frame animation khớp startup / active / recovery ở 60 fps. \[GDD 12.2\]
- Kích thước sprite nhân vật và boss: TODO.

| Khu vực | Bảng màu \[GDD 1.5\] |
| --- | --- |
| Element (Boss 1) | Màu rực, tự nhiên, ánh sáng ấm |
| Chaos (Boss 2) | Đỏ, đen, xám xương |
| Cyber (Boss 3) | Cyan, magenta, tím trên nền tối |
| Void (Boss 4) | Tối giản, đen trắng, tương phản mạnh |
| Hub | TODO |

### Nhân vật và animation kiểu Monster Hunter \[Yêu cầu\]

- Chỉ có một nhân vật. Cả 3 class dùng chung sprite thân và animation thân.
- Class thể hiện qua vũ khí: Kiếm, Thương, Nỏ có animation vũ khí riêng.
- Thân và vũ khí là hai lớp sprite, cùng điểm neo và số frame. \[ĐX\]
- Giáp có đổi ngoại hình nhân vật không: TODO.

| Animation | Lớp thân | Lớp vũ khí |
| --- | --- | --- |
| `idle`, `run`, `jump`, `dash`, bám tường, trúng đòn, chết, heal | Dùng chung | Theo từng vũ khí, khớp vị trí tay \[ĐX\] |
| Normal, Charge, Mid-air, Skill, Ultimate | Vài tư thế chung: chém, đâm, ngắm bắn \[ĐX\] | Riêng theo class và Form |

Class khuyết Dash hoặc Nhảy kép chỉ không dùng animation đó, không cần bộ thân riêng.

Ảnh hưởng tới code \[ĐX\]: `ClassData.sprite_frames` (Class Design draft 6.4, 12.1) tách thành một bộ thân dùng chung và một bộ cho mỗi vũ khí.

## 3. Thư mục asset \[SD 18.1\]

| Thư mục trong `res://assets` | Dùng cho |
| --- | --- |
| `sprites/Character`, `Monster`, `weapon`, `UI` | Nhân vật, boss và minion, vũ khí, giao diện |
| `effect` | VFX |
| `TilesSet.png` | Địa hình Hub và arena |
| `Background/space_background_pack` | Nền |
| `sound/BMG`, `sound/VFX sound` | Nhạc, SFX |

## 4. VFX cần có

Màu cảnh báo nháp \[GDD 8.5\]: vàng = đòn thường, đỏ = không thể đỡ, xanh = phản đòn được.

| Nhóm | VFX | Ưu tiên \[ĐX\] |
| --- | --- | --- |
| Đọc đòn boss | Telegraph, bóng báo đá rơi, vạch báo hướng húc | Cao |
| Đòn boss | Sóng chấn, đá rơi, đạn, vòng triệu hồi, dấu hiệu dịch chuyển | Cao |
| Break Bar ẩn | Vết nứt hoặc ánh sáng tăng dần, hiệu ứng Stagger | Cao |
| Đòn người chơi | Vệt chém, kiếm khí, xoáy thương, mũi tên, Ultimate | Cao |
| Phản hồi | Trúng đòn, pogo, parry, dash, heal | Vừa |

Hitbox rộng hơn VFX khoảng 10%. \[GDD 4.7, số nháp\]

## 5. Kiểm kê asset

TODO: chưa có danh sách file trong `res://assets`, nên chưa biết mục nào dùng được.

| Nhu cầu | File có sẵn | Cách xử lý (dùng / chỉnh / làm mới) | Giấy phép |
| --- | --- | --- | --- |
| Thân nhân vật (dùng chung 3 class) | TODO | TODO | TODO |
| Vũ khí và animation: Kiếm, Thương, Nỏ | TODO | TODO | TODO |
| 4 boss và minion | TODO | TODO | TODO |
| UI | TODO | TODO | TODO |
| Địa hình và nền | TODO | TODO | TODO |
| VFX | TODO | TODO | TODO |
| Nhạc và SFX | TODO | TODO | TODO |

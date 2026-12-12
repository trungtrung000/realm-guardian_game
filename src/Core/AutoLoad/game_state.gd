## GameState — autoload 2.
## Giữ toàn bộ dữ liệu tiến trình đang chơi (boss mở khoá, kho nguyên liệu,
## trang bị, loadout). Không chứa logic combat hay UI.
## Nguồn: CD 11.2, SD 3.1

extends Node


# Khai báo rỗng — sẽ điền đầy đủ ở M2-04.
# Mọi trường để kiểu rõ ràng sẵn cho các task sau (R-27).

## Số Vàng hiện có.
var gold: int = 0

## Kho nguyên liệu: id (StringName) → số lượng (int).
var materials: Dictionary = {}

## Danh sách id trang bị đang sở hữu.
var owned_equipment: Array[StringName] = []

## 3 loadout theo loại vũ khí (index = Enums.WeaponType).
## Loadout khởi đầu: TODO(T-19)
var loadouts: Array = []  # Array[WeaponLoadout] — khai báo sau khi WeaponLoadout có class_name

## Mức Bestiary từng boss: boss_id → Enums.BestiaryLevel (lưu JSON bằng tên).
var bestiary_levels: Dictionary = {}

## Danh sách id boss đã mở khoá.
var unlocked_bosses: Array[StringName] = []

## Id quest đang chạy; rỗng nếu không trong quest.
var active_quest_id: StringName = &""

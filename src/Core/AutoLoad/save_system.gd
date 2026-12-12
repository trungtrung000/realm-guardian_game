## SaveSystem — autoload 3.
## Đọc / ghi file save JSON. Ghi an toàn: ghi tạm rồi đổi tên (R-31).
## Schema JSON và logic đầy đủ sẽ làm ở M2-04.
## Nguồn: CD 11.4, SD 3.1

extends Node


const SAVE_PATH: String = "user://save.json"
const SAVE_TMP_PATH: String = "user://save.json.tmp"

## Version schema hiện tại — tăng khi thay đổi cấu trúc save.
const SCHEMA_VERSION: int = 1


## Ghi save hiện tại xuống đĩa (ghi tạm rồi rename, R-31).
## Logic đầy đủ sẽ làm ở M2-04.
func save() -> void:
	pass  # TODO(M2-04)


## Nạp save từ đĩa vào GameState.
## Trả true nếu thành công, false nếu không có file hoặc lỗi.
## Logic đầy đủ sẽ làm ở M2-04.
func load_save() -> bool:
	return false  # TODO(M2-04)


## Xoá file save (dùng khi reset game hoặc version không tương thích).
## Xử lý version khác: TODO(Q-65)
func delete_save() -> void:
	pass  # TODO(M2-04)

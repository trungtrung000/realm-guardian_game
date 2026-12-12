## PassiveData — thông số passive của class.
## Class 3 không có passive (passive_data = null trong ClassData).
## Nguồn: CD 6.1c, GDD 6.5–6.6

class_name PassiveData
extends Resource

@export var id: StringName = &""

# --- Class 1: Shadow Step ---
## Energy hồi khi perfect dodge thành công. [GDD 6.5]
## Định nghĩa cửa sổ perfect dodge: TODO(T-02)
@export var energy_gain_on_perfect_dodge: int = 15

# --- Class 2: Đầu Thương ---
## Khoảng cách tối đa để bonus Break Power kích hoạt (unit).
## TODO(T-03) — chưa chốt
@export var spear_tip_max_distance: float = 0.0  # TODO(T-03)
## Hệ số nhân Break Power khi trúng ở khoảng cách tối đa. [GDD 6.6]
@export var break_power_tip_bonus: float = 1.5

## InputProfile — xác định input nào có nhiều Form và input nào bị khuyết.
## Nguồn: CD 6.1b, SD 12.1, GDD 6.2

class_name InputProfile
extends Resource

## Input có nhiều Form (2–3 phần tử). [GDD 6.2]
## Class 1: [SKILL, ULTIMATE]; Class 2: [CHARGE, SKILL]; Class 3: [NORMAL, SKILL]
@export var switchable_inputs: Array[int] = []  # Array[Enums.InputSlot]

## Input bị khuyết hoàn toàn (đúng 1). [GDD 6.2]
## Class 3: CHARGE; Class 1 & 2 khuyết movement — xử lý qua has_dash/has_double_jump
## TODO(T-01): xác nhận Class 3 không có MID_AIR Form, Player chuyển sang Form Normal
@export var lost_input: int = -1  # -1 = không khuyết input chiến đấu (dùng cờ movement)

## Kiểu pogo của class. [SD 7.5]
@export var pogo_type: Enums.PogoType = Enums.PogoType.NONE

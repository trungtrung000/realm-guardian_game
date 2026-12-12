## FormData — một Form của một input slot.
## Cả 2 Form có sẵn từ đầu, không có điều kiện mở khoá. [GDD 5]
## Nguồn: CD 6.3, SD 12.1

class_name FormData
extends Resource

## Id Form (ví dụ &"skill_f1", &"skill_f2", &"ultimate_f1"). [SD 12.1]
@export var id: StringName = &""

## Input slot Form này thuộc về. [SD 12.1]
@export var input_slot: Enums.InputSlot = Enums.InputSlot.SKILL

## Danh sách đòn của Form này (thường 1 đòn, trừ combo).
@export var attacks: Array[PlayerAttackData] = []

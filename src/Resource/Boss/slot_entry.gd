## SlotEntry — một slot trong chu kỳ BehaviorFrame.
## Nguồn: CD 8.3, SD 10.2

class_name SlotEntry
extends Resource

## Loại slot. [SD 10.2]
@export var slot: Enums.BehaviorSlot = Enums.BehaviorSlot.CORE

## Danh sách skill trong pool của slot này.
@export var pool: Array[BossSkillData] = []

## Trọng số theo khoảng cách: "close", "mid", "far" → float. [SD 10.2]
## Key = tên DistanceBand (StringName), value = Array[float] (index khớp pool).
@export var weights: Dictionary = {}  # {"close": [1.0, 2.0], "mid": [...], "far": [...]}

## Cho phép lặp cùng skill ở slot này. [GDD 8.4]
@export var repeats_allowed: bool = true

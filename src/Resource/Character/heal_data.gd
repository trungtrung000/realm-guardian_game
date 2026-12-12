## HealData — thông số hồi máu của class.
## Nguồn: CD 6.1d, GDD 6.5–6.7

class_name HealData
extends Resource

## Kiểu Heal: FOCUS (giữ đứng yên) hoặc INSTANT (nhấn hồi ngay). [GDD 6.1]
@export var heal_type: Enums.HealType = Enums.HealType.FOCUS

## Thời gian kênh heal (giây) — dùng cho FOCUS; INSTANT dùng như thời gian animation. [GDD 6.5–6.7]
## Class 1: [1.2]s, Class 2: [1.0]s, Class 3: [0.3]s
@export var channel_seconds: float = 1.2

## Lượng HP hồi mỗi lần. [GDD 6.5–6.7]
## Class 1: [25], Class 2: [20], Class 3: [10]
@export var hp_restored: int = 25

## Chi phí Energy. [GDD 6.5–6.7]
## Class 1: [40], Class 2: [35], Class 3: [25]
@export var energy_cost: int = 40

## Có dùng được khi đang trên không không. [GDD 6.7]
## Class 1: false, Class 2: false, Class 3: true
@export var usable_in_air: bool = false

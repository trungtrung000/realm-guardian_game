## BossData — đặc tả boss (dữ liệu thiết kế, không phải runtime).
## Nguồn: CD 8.1, SD 10.1, 10.4

class_name BossData
extends Resource

@export_group("Identity")
## Id boss. [ĐX: "boss_1".."boss_4", P-03]
@export var id: StringName = &""
@export var display_name: String = ""
@export var realm: Enums.Realm = Enums.Realm.ELEMENT

@export_group("Scene")
@export var arena_scene: PackedScene = null
## Boss bay dùng MOTION_MODE_FLOATING. [SD 10.1]
@export var is_flying: bool = false

@export_group("Stats")
@export var max_hp: int = 1000
## Giảm sát thương nhận vào [0.0–0.7]. [GDD 4.8]
@export var damage_reduction: float = 0.0
## Hệ số điểm yếu. TODO(T-14)
@export var weakness_multiplier: float = 1.0  # TODO(T-14)
## Điều kiện áp dụng weakness. TODO(T-14)
@export var weakness_condition: StringName = &""  # TODO(T-14)

@export_group("Break Bar")
@export var break_config: BreakBarConfig = null

@export_group("Behavior")
@export var behavior: BehaviorFrame = null
@export var skills: Array[BossSkillData] = []

@export_group("Loot")
## 3–4 loại nguyên liệu. Số lượng / xác suất: TODO(T-10)
@export var drop_material_ids: Array[StringName] = []  # TODO(T-10)

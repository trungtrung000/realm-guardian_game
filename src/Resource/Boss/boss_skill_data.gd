## BossSkillData — đặc tả một đòn/skill của boss.
## Đơn vị thời gian: GIÂY (R-24).
## Dùng chung giữa nhiều boss; khác biệt qua data này (R-22).
## Nguồn: CD 8.4, SD 10.3

class_name BossSkillData
extends Resource

@export_group("Identity")
@export var id: StringName = &""
## Slot mặc định của đòn. [SD 10.3]
@export var slot: Enums.BehaviorSlot = Enums.BehaviorSlot.CORE

@export_group("Timing (giây)")
@export var telegraph_seconds: float = 0.5
@export var active_seconds: float = 0.3
@export var recovery_seconds: float = 0.5

@export_group("Damage")
@export var damage_tier: Enums.DamageTier = Enums.DamageTier.MEDIUM
## Đòn có armor — không bị Stagger ngắt. [SD 10.3]
@export var has_armor: bool = false
## Đòn HEAVY hoặc CRITICAL — không xếp 2 cái liên tiếp. [GDD 8.4]
@export var is_heavy: bool = false

@export_group("Projectile / Objects")
## Scene projectile sinh ra khi active. null nếu không có. [R-22]
@export var projectile_scene: PackedScene = null
@export var projectile_count: int = 1
## Loại di chuyển trong skill: "rush" | "jump_slam" | "teleport" | "none". [R-33]
@export var movement_script: StringName = &"none"
## FallingRock / Shockwave: Array[Dictionary] {type, count, ...}. TODO(T-15)
@export var objects: Array[Dictionary] = []  # TODO(T-15)

@export_group("VFX")
## VFX telegraph. TODO(Q-18)
@export var vfx_telegraph: PackedScene = null  # TODO(Q-18)
## VFX khi active. TODO(Q-18)
@export var vfx_active: PackedScene = null     # TODO(Q-18)

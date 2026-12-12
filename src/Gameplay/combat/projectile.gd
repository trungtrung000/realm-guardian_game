## Projectile — đạn / kiếm khí của người chơi hoặc boss.
## Area2D; layer PlayerProjectile hoặc EnemyProjectile tuỳ người tạo.
## Bị xoá bởi đòn clears_projectiles khi is_unblockable == false. [GDD 6.5]
## FallingRock và Shockwave KHÔNG kế thừa class này (R-23).
## Nguồn: CD 9.6, SD 7.7

class_name Projectile
extends Area2D

## Hướng + tốc độ bay (unit/s).
@export var velocity: Vector2 = Vector2.ZERO
## Thời gian sống tối đa (giây). 0 = sống mãi đến khi trúng.
@export var lifetime: float = 3.0
## Có tự dẫn đường theo player không (đạn homing Boss 3). [SD 10.4]
@export var is_homing: bool = false
## Không thể bị xoá bởi đòn clears_projectiles (màu đỏ). [GDD 6.5]
@export var is_unblockable: bool = false
## Xuyên qua nhiều mục tiêu — số lần tối đa (0 = không xuyên). [ĐX]
@export var pierce: int = 0

## Dữ liệu đòn — set bởi code spawn.
var attacker_id: StringName = &""
var damage_tier: Enums.DamageTier = Enums.DamageTier.LIGHT
var damage_multiplier: float = 1.0
var break_power: int = 0
var energy_gain: int = 0

var _elapsed: float = 0.0
var _pierce_count: int = 0

## Tham chiếu player (dùng cho homing). Set bởi Arena khi spawn.
var _player_ref: Node = null


func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _physics_process(delta: float) -> void:
	# Homing: hướng dần về player (R-33 không áp dụng vì đây là Projectile, không phải Boss)
	if is_homing and _player_ref != null and is_instance_valid(_player_ref):
		var dir: Vector2 = (_player_ref.global_position - global_position).normalized()
		velocity = velocity.lerp(dir * velocity.length(), delta * 3.0)

	global_position += velocity * delta * MovementParams.UNIT_TO_PX

	if lifetime > 0.0:
		_elapsed += delta
		if _elapsed >= lifetime:
			_return_to_pool()


func _on_area_entered(area: Area2D) -> void:
	# Bị xoá bởi đòn xoá projectile
	if area.has_method("get_hit_data"):
		var data: Dictionary = area.get_hit_data()
		if data.get("clears_projectiles", false) and not is_unblockable:
			_return_to_pool()
			return

	# Trúng hurtbox → gây damage qua hit_received
	if area is Hurtbox:
		_pierce_count += 1
		if pierce == 0 or _pierce_count >= pierce:
			_return_to_pool()


## Trả về pool (nếu có) hoặc xoá node.
func _return_to_pool() -> void:
	if get_parent() is ProjectilePool:
		(get_parent() as ProjectilePool).release(self)
	else:
		queue_free()


## Trả về Dictionary dữ liệu đòn cho Hurtbox.build_hit_info.
func get_hit_data() -> Dictionary:
	return {
		"attacker_id":        attacker_id,
		"damage_tier":        damage_tier,
		"damage_multiplier":  damage_multiplier,
		"break_power":        break_power,
		"energy_gain":        energy_gain,
		"knockback":          -velocity.normalized(),
		"clears_projectiles": false,
		"is_parry":           false,
	}


## Khởi động lại projectile (gọi bởi Pool khi tái dùng).
func reset(new_velocity: Vector2, new_lifetime: float) -> void:
	velocity = new_velocity
	lifetime = new_lifetime
	_elapsed = 0.0
	_pierce_count = 0
	visible = true
	set_deferred("monitoring", true)

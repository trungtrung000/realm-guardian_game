## Hitbox — vùng gây sát thương.
## Chỉ bật monitoring trong frame active của đòn (R-32).
## Bật/tắt bằng set_deferred("monitoring", ...) để tránh lỗi physics (R-32).
## Nguồn: CD 9.3, SD 7.1

class_name Hitbox
extends Area2D

## Dữ liệu đòn hiện tại — set trước khi bật hitbox.
var attacker_id: StringName = &""
var damage_tier: Enums.DamageTier = Enums.DamageTier.LIGHT
var damage_multiplier: float = 1.0
var break_power: int = 0
var energy_gain: int = 0
var knockback_direction: Vector2 = Vector2.ZERO  ## Hướng knockback (normalize); độ lớn từ MovementParams
var clears_projectiles: bool = false
var is_parry: bool = false


func _ready() -> void:
	monitoring = false  # Mặc định tắt; chỉ bật trong frame active (R-32)


## Bật hitbox — gọi ở đầu frame active. Reset danh sách đã trúng ở Hurtbox.
func enable() -> void:
	set_deferred("monitoring", true)


## Tắt hitbox — gọi ở cuối frame active.
func disable() -> void:
	set_deferred("monitoring", false)


## Trả về Dictionary dữ liệu đòn — Hurtbox gọi để build HitInfo.
func get_hit_data() -> Dictionary:
	return {
		"attacker_id":        attacker_id,
		"damage_tier":        damage_tier,
		"damage_multiplier":  damage_multiplier,
		"break_power":        break_power,
		"energy_gain":        energy_gain,
		"knockback":          knockback_direction,
		"clears_projectiles": clears_projectiles,
		"is_parry":           is_parry,
	}

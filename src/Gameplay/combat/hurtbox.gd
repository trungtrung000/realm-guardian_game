## Hurtbox — vùng nhận sát thương.
## Nhận area_entered từ EnemyHitbox / EnemyProjectile (player hurtbox)
## hoặc từ PlayerHitbox / PlayerProjectile (boss hurtbox).
## Phát signal hit_received bằng signal trực tiếp trong scene (R-19).
## Chống trúng lặp trong 1 lần bật hitbox: TODO(T-05)
## — hiện tại [ĐX]: mỗi Hitbox chỉ gây 1 lần damage / lần bật.
## Nguồn: CD 9.3, SD 7.1

class_name Hurtbox
extends Area2D

## Phát khi nhận đòn hợp lệ. Dùng signal trực tiếp; không qua EventBus (R-19).
signal hit_received(hit: HitInfo)

## Tắt hurtbox tạm thời (i-frame): set false để bỏ qua mọi va chạm.
var active: bool = true

## Danh sách Hitbox đã trúng trong frame active hiện tại — chống trùng (T-05 ĐX).
var _hit_sources: Array[Node] = []


func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _on_area_entered(area: Area2D) -> void:
	if not active:
		return

	# Chống trúng cùng Hitbox / Projectile nhiều lần trong 1 lần bật (T-05 ĐX)
	if area in _hit_sources:
		return
	_hit_sources.append(area)

	var hit: HitInfo = _build_hit_info(area)
	if hit != null:
		hit_received.emit(hit)


## Xoá danh sách nguồn đã trúng — gọi khi bắt đầu frame active mới.
func clear_hit_sources() -> void:
	_hit_sources.clear()


func _build_hit_info(area: Area2D) -> HitInfo:
	var hit := HitInfo.new()
	hit.source = area
	hit.hit_position = area.global_position

	# Lấy dữ liệu từ Hitbox hoặc Projectile
	if area.has_method("get_hit_data"):
		var data: Dictionary = area.get_hit_data()
		hit.attacker_id    = data.get("attacker_id", &"")
		hit.damage_tier    = data.get("damage_tier", Enums.DamageTier.LIGHT)
		hit.damage_multiplier = data.get("damage_multiplier", 1.0)
		hit.break_power    = data.get("break_power", 0)
		hit.energy_gain    = data.get("energy_gain", 0)
		hit.knockback      = data.get("knockback", Vector2.ZERO)
		hit.clears_projectiles = data.get("clears_projectiles", false)
		hit.is_parry       = data.get("is_parry", false)
	return hit

## FallingRock — đá rơi thẳng xuống từ trên trời.
## Area2D riêng; KHÔNG kế thừa Projectile, KHÔNG dùng ProjectilePool (R-23).
## Không bị đòn xoá projectile xoá. Parry và pogo không áp dụng (TODO T-15).
## Nguồn: CD 10.6, R-23

class_name FallingRock
extends Area2D

## Tốc độ rơi (px/s). [ĐX]
@export var fall_speed: float = 300.0
## Damage tier khi trúng player. [GDD]
@export var damage_tier: Enums.DamageTier = Enums.DamageTier.MEDIUM
## Tồn tại sau khi chạm đất không. TODO(T-15)
@export var persist_on_land: bool = false  # TODO(T-15)

var _active: bool = true


func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _physics_process(delta: float) -> void:
	if not _active:
		return
	position.y += fall_speed * delta


func _on_area_entered(area: Area2D) -> void:
	if not _active:
		return
	if area is Hurtbox:
		var hit := HitInfo.new()
		hit.source = self
		hit.damage_tier = damage_tier
		hit.hit_position = global_position
		(area as Hurtbox).hit_received.emit(hit)
		if not persist_on_land:
			_active = false
			queue_free()

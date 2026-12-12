## Shockwave — sóng chấn lan ngang mặt đất.
## Area2D riêng; KHÔNG kế thừa Projectile (R-23).
## Không bị xoá bởi đòn xoá projectile. Không đỡ được bằng parry.
## Né bằng nhảy hoặc Dash. Nguồn: CD 10.6, R-23

class_name Shockwave
extends Area2D

## Tốc độ lan (px/s). [ĐX]
@export var speed: float = 200.0
## Hướng lan: 1 = phải, -1 = trái. [ĐX]
@export var direction: int = 1
## Thời gian sống (giây). [ĐX]
@export var lifetime: float = 1.5
@export var damage_tier: Enums.DamageTier = Enums.DamageTier.LIGHT

var _elapsed: float = 0.0
var _hit_targets: Array[Node] = []


func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _physics_process(delta: float) -> void:
	position.x += speed * direction * delta
	_elapsed += delta
	if _elapsed >= lifetime:
		queue_free()


func _on_area_entered(area: Area2D) -> void:
	if area in _hit_targets:
		return
	if area is Hurtbox:
		_hit_targets.append(area)
		var hit := HitInfo.new()
		hit.source = self
		hit.damage_tier = damage_tier
		hit.hit_position = global_position
		(area as Hurtbox).hit_received.emit(hit)

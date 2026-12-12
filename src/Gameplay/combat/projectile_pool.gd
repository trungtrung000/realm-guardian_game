## ProjectilePool — pool tái dùng Projectile, tránh tạo/xoá node liên tục.
## Chỉ dùng cho Projectile. FallingRock và Shockwave không dùng pool (R-23).
## Nguồn: CD 9.6

class_name ProjectilePool
extends Node

## Scene projectile mà pool này quản lý.
@export var projectile_scene: PackedScene = null
## Số lượng pre-warm khi khởi động.
@export var initial_size: int = 8

var _pool: Array[Projectile] = []


func _ready() -> void:
	for i: int in initial_size:
		_add_instance()


## Lấy 1 projectile từ pool. Tạo mới nếu pool rỗng.
func acquire() -> Projectile:
	for p: Projectile in _pool:
		if not p.visible:
			p.visible = true
			p.set_deferred("monitoring", true)
			return p
	# Pool rỗng: tạo thêm
	return _add_instance()


## Trả projectile về pool.
func release(p: Projectile) -> void:
	p.visible = false
	p.set_deferred("monitoring", false)
	p.velocity = Vector2.ZERO


func _add_instance() -> Projectile:
	var p: Projectile = projectile_scene.instantiate() as Projectile
	p.visible = false
	add_child(p)
	_pool.append(p)
	return p

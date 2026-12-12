## RushSkill — boss lùi rồi lao nhanh về phía player (Boss 1 Core; tái dùng Boss 2).
## Vị trí tính bằng code, không hardcode animation (R-33).
## Nguồn: CD 10.3, SD 10.4

class_name RushSkill
extends BossSkill

var _target_pos: Vector2 = Vector2.ZERO
var _rush_speed: float = 0.0


func _on_active_start() -> void:
	super()
	if boss == null or boss.player_ref == null:
		return
	_target_pos = boss.player_ref.global_position
	# Tốc độ lao: đi qua màn hình trong active_seconds
	var dist: float = (boss.global_position - _target_pos).length()
	_rush_speed = dist / maxf(skill_data.active_seconds, 0.01)
	boss.animation_driven = false


func physics_step(delta: float) -> StringName:
	var next: StringName = super(delta)

	if _phase == &"active" and boss != null:
		var dir: Vector2 = (_target_pos - boss.global_position).normalized()
		boss.velocity = dir * _rush_speed
		boss.move_and_slide()

	if next != &"":
		boss.velocity = Vector2.ZERO
	return next

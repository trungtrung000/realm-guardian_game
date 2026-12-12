## JumpSlamSkill — boss nhảy cao rồi đập xuống vị trí player, tạo đá rơi.
## Vị trí tính bằng code (R-33).
## Nguồn: CD 10.3, SD 10.4

class_name JumpSlamSkill
extends BossSkill

var _slam_target: Vector2 = Vector2.ZERO


func _on_active_start() -> void:
	super()
	if boss != null and boss.player_ref != null:
		_slam_target = Vector2(boss.player_ref.global_position.x, boss.global_position.y)
	# Di chuyển đến vị trí slam trong active_seconds
	boss.animation_driven = false


func physics_step(delta: float) -> StringName:
	var next: StringName = super(delta)
	if _phase == &"active" and boss != null:
		var speed: float = (_slam_target - boss.global_position).length() / maxf(skill_data.active_seconds, 0.01)
		boss.velocity = (_slam_target - boss.global_position).normalized() * speed
		boss.move_and_slide()
	if next != &"":
		boss.velocity = Vector2.ZERO
		_spawn_objects()
	return next


func _spawn_objects() -> void:
	# Spawn FallingRock theo skill_data.objects; TODO(T-15) — số lượng/vị trí chưa chốt
	pass  # TODO(T-15)

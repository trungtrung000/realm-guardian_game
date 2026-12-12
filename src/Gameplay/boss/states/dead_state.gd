## DeadState — boss đã chết.
class_name DeadState
extends BossState

func enter() -> void:
	if boss != null:
		boss.animation_driven = true
		boss.velocity = Vector2.ZERO
		boss.set_physics_process(false)

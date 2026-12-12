## StaggerState — boss bị Stagger, chờ BreakBar kết thúc. [SD 9.1]
class_name StaggerState
extends BossState

func enter() -> void:
	if boss != null:
		boss.animation_driven = true
		boss.velocity = Vector2.ZERO


func exit() -> void:
	if boss != null:
		boss.animation_driven = false

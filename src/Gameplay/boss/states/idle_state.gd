## IdleState — boss đứng yên, chờ BehaviorRunner chọn skill.
class_name IdleState
extends BossState

func enter() -> void:
	if boss != null and boss.has_node("BehaviorRunner"):
		(boss.get_node("BehaviorRunner") as BehaviorRunner).advance()

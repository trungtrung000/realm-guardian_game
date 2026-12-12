## OpeningState — cửa sổ hở, boss không tấn công. [SD 10.2]
class_name OpeningState
extends BossState

var _timer: float = 0.0
var _duration: float = 2.0  # set bởi BehaviorRunner.opening_started


func enter() -> void:
	_timer = _duration


func physics_step(delta: float) -> StringName:
	_timer -= delta
	if _timer <= 0.0:
		return &"IdleState"
	return &""

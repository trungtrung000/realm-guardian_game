## BossState — base class cho mọi state của boss.
## Nguồn: CD 10.2, R-20

class_name BossState
extends Node

## Tham chiếu boss — set bởi BossStateMachine khi add_child.
var boss: Boss = null


## Gọi khi vào state này.
func enter() -> void:
	pass


## Gọi mỗi physics frame. Trả về id state kế tiếp (&"" = ở lại state hiện tại).
func physics_step(_delta: float) -> StringName:
	return &""


## Gọi khi rời state này.
func exit() -> void:
	pass

## BossStateMachine — quản lý chuyển đổi state của boss.
## Nguồn: CD 10.2, R-20

class_name BossStateMachine
extends Node

var current: BossState = null
var _states: Dictionary = {}  # StringName → BossState


func _ready() -> void:
	for child in get_children():
		if child is BossState:
			_states[StringName(child.name)] = child
			child.boss = get_parent() as Boss


## Chuyển sang state mới. Nếu id rỗng hoặc không tìm thấy thì bỏ qua.
func change_state(id: StringName) -> void:
	if id == &"" or not _states.has(id):
		return
	if current != null:
		current.exit()
	current = _states[id]
	current.enter()


func _physics_process(delta: float) -> void:
	if current == null:
		return
	var next: StringName = current.physics_step(delta)
	if next != &"":
		change_state(next)

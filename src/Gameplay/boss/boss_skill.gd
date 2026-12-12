## BossSkill — base class cho mọi skill node của boss (kế thừa BossState).
## Mỗi boss skill là một node state trong BossStateMachine.
## Nguồn: CD 10.2, 10.3, R-20, R-22

class_name BossSkill
extends BossState

@export var skill_data: BossSkillData = null

var _phase: StringName = &"telegraph"
var _timer: float = 0.0
var _hitbox: Hitbox = null


func enter() -> void:
	if skill_data == null:
		push_warning("BossSkill: skill_data chưa được gán!")
		return
	_phase = &"telegraph"
	_timer = skill_data.telegraph_seconds
	# Spawn VFX telegraph
	if skill_data.vfx_telegraph != null:
		var vfx: Node = skill_data.vfx_telegraph.instantiate()
		boss.add_child(vfx)
	_find_hitbox()


func physics_step(delta: float) -> StringName:
	if skill_data == null:
		return &"IdleState"

	_timer -= delta

	match _phase:
		&"telegraph":
			if _timer <= 0.0:
				_phase = &"active"
				_timer = skill_data.active_seconds
				_on_active_start()
		&"active":
			if _timer <= 0.0:
				_on_active_end()
				_phase = &"recovery"
				_timer = skill_data.recovery_seconds
		&"recovery":
			if _timer <= 0.0:
				return &"IdleState"

	return &""


func exit() -> void:
	_on_active_end()


## Override để xử lý di chuyển / spawn khi active bắt đầu.
func _on_active_start() -> void:
	if _hitbox != null:
		_hitbox.damage_tier = skill_data.damage_tier
		_hitbox.attacker_id = skill_data.id
		_hitbox.enable()
	# Spawn VFX active
	if skill_data.vfx_active != null:
		var vfx: Node = skill_data.vfx_active.instantiate()
		boss.add_child(vfx)


## Override để tắt hitbox khi active kết thúc.
func _on_active_end() -> void:
	if _hitbox != null:
		_hitbox.disable()


func _find_hitbox() -> void:
	if boss == null:
		return
	for child in boss.get_children():
		if child.name == "HitboxRoot":
			for sub in child.get_children():
				if sub is Hitbox:
					_hitbox = sub
					return
		if child is Hitbox:
			_hitbox = child
			return

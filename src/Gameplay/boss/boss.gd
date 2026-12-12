## Boss — controller boss dùng node state machine.
## Mỗi skill là một node state con của BossStateMachine (R-20).
## Trong state do animation lái: velocity = Vector2.ZERO, không move_and_slide (R-33).
## Nguồn: CD 10.1, SD 10, R-20, R-33

class_name Boss
extends CharacterBody2D

@export var boss_data: BossData = null

# --- Runtime stats ---
var hp: int = 0
var max_hp: int = 0

# --- Signals (trong scene, không qua EventBus) ---
signal hp_changed(new_hp: int, max_hp_val: int)
signal died(boss_id: StringName)

# --- Nodes ---
@onready var _state_machine: BossStateMachine = $BossStateMachine if has_node("BossStateMachine") else null
@onready var _behavior_runner: BehaviorRunner = $BehaviorRunner if has_node("BehaviorRunner") else null
@onready var _break_bar: BreakBar = $BreakBar if has_node("BreakBar") else null
@onready var _hurtbox: Hurtbox = $Hurtbox if has_node("Hurtbox") else null

## Tham chiếu player — set bởi Arena.
var player_ref: Node = null

## Có bị điều khiển bởi animation (velocity = 0, không move_and_slide). [R-33]
var animation_driven: bool = false


func _ready() -> void:
	if boss_data == null:
		push_warning("Boss: boss_data chưa được gán!")
		return

	max_hp = boss_data.max_hp
	hp = max_hp

	# Flying mode [SD 10.1]
	if boss_data.is_flying:
		motion_mode = CharacterBody2D.MOTION_MODE_FLOATING

	# Boss có chặn player về vật lý: TODO(T-07)

	if _hurtbox:
		_hurtbox.hit_received.connect(_on_hit_received)

	if _behavior_runner:
		_behavior_runner.frame_data = boss_data.behavior
		_behavior_runner._player_ref = player_ref
		_behavior_runner.skill_selected.connect(_on_skill_selected)
		_behavior_runner.opening_started.connect(_on_opening_started)

	if _break_bar:
		_break_bar.config = boss_data.break_config
		_break_bar.stagger_started.connect(_on_stagger_started)
		_break_bar.stagger_ended.connect(_on_stagger_ended)

	if _state_machine:
		_state_machine.change_state(&"IdleState")


func _physics_process(_delta: float) -> void:
	if animation_driven:
		velocity = Vector2.ZERO
		return
	move_and_slide()


func take_damage(hit: HitInfo) -> void:
	if hp <= 0:
		return

	# Hệ số stagger
	var stagger_mult: float = 1.0
	if _break_bar != null:
		stagger_mult = _break_bar.get_damage_multiplier()

	# Tính sát thương; weakness: TODO(T-14) → tạm 1.0
	var dmg: int = DamagePipeline.compute_player_damage(
		100,  # base_weapon_atk placeholder — Arena sẽ truyền đúng khi có WeaponLoadout
		hit.source.get("current_attack") if hit.source and hit.source.has_method("get") else null if false else _make_placeholder_attack(hit),
		0.0,                             # bonus_pct
		boss_data.weakness_multiplier,   # TODO(T-14)
		boss_data.damage_reduction,
		stagger_mult
	)
	hp = maxi(0, hp - dmg)
	hp_changed.emit(hp, max_hp)

	# Nạp Break Bar
	if _break_bar:
		var break_bonus: float = 0.0  # bonus từ charm/trang bị — sẽ bổ sung M2
		_break_bar.add(hit.break_power, break_bonus)

	if hp <= 0:
		_on_die()


## Tạo PlayerAttackData tạm để tính damage khi chưa có WeaponLoadout.
## Sẽ thay bằng dữ liệu thực khi M2-03 xong.
func _make_placeholder_attack(hit: HitInfo) -> PlayerAttackData:
	var atk := PlayerAttackData.new()
	atk.damage_multiplier = hit.damage_multiplier
	atk.break_power = hit.break_power
	return atk


func _on_die() -> void:
	hp = 0
	# Stagger ngắt mọi đòn [SD 9.1]
	if _state_machine:
		_state_machine.change_state(&"DeadState")
	died.emit(boss_data.id)
	# Phát signal toàn game qua EventBus (autoload)
	var eb: Node = get_node_or_null("/root/EventBus")
	if eb:
		eb.boss_defeated.emit(boss_data.id)


func _on_hit_received(hit: HitInfo) -> void:
	take_damage(hit)


func _on_skill_selected(skill_data: BossSkillData) -> void:
	if _state_machine:
		_state_machine.change_state(skill_data.id)


func _on_opening_started(_duration: float) -> void:
	if _state_machine:
		_state_machine.change_state(&"OpeningState")


func _on_stagger_started() -> void:
	# Stagger ngắt mọi đòn, kể cả đòn có armor [SD 9.1]
	if _state_machine:
		_state_machine.change_state(&"StaggerState")


func _on_stagger_ended() -> void:
	if _state_machine:
		_state_machine.change_state(&"IdleState")

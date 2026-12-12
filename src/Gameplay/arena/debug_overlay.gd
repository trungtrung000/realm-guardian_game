## DebugOverlay — hiển thị thông tin debug trong arena.
## Bật/tắt bằng F1. Damage number chỉ hiện khi overlay bật. [SD 17.1]
## Nguồn: CD 12.3, SD 17.1

class_name DebugOverlay
extends CanvasLayer

@export var player: Player = null
@export var boss: Boss = null

@onready var _label: Label = $Label if has_node("Label") else null

var _draw_hitboxes: bool = true


func _ready() -> void:
	layer = 128
	visible = false  # Tắt mặc định
	if _label == null:
		_label = Label.new()
		_label.position = Vector2(10, 10)
		add_child(_label)


func _process(_delta: float) -> void:
	if not visible:
		return
	_update_label()


func _update_label() -> void:
	if _label == null:
		return
	var lines: PackedStringArray = []

	if player != null:
		lines.append("=== PLAYER ===")
		lines.append("State: %s" % Enums.PlayerState.keys()[player.state])
		lines.append("HP: %d / %d" % [player.hp, player.max_hp])
		lines.append("Energy: %d / %d" % [player.energy, Player.MAX_ENERGY])
		lines.append("Vel: (%.1f, %.1f)" % [player.velocity.x, player.velocity.y])
		lines.append("Aim: %s" % str(player.aim_dir))

	if boss != null:
		lines.append("")
		lines.append("=== BOSS ===")
		lines.append("HP: %d / %d" % [boss.hp, boss.max_hp])
		var bb: BreakBar = boss.get_node_or_null("BreakBar") as BreakBar
		if bb != null:
			lines.append("BreakBar: %.1f / %.1f  [%s]" % [
				bb.value,
				bb.config.max_value if bb.config else 0.0,
				Enums.BreakState.keys()[bb.break_state]
			])
		var sm: BossStateMachine = boss.get_node_or_null("BossStateMachine") as BossStateMachine
		if sm and sm.current:
			lines.append("BossState: %s" % sm.current.name)
		var br: BehaviorRunner = boss.get_node_or_null("BehaviorRunner") as BehaviorRunner
		if br:
			lines.append("Seed: %d" % br.debug_seed)

	_label.text = "\n".join(lines)

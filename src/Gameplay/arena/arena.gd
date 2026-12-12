## Arena — scene chứa Player, Boss và môi trường chiến đấu.
## Spawn Player + Boss, kết nối tín hiệu, chuyển scene Hub ↔ Arena. [SD 11.1, 18]
## Nguồn: CD 10.7, R-35

class_name Arena
extends Node2D

@export var boss_data: BossData = null
@export var player_class_data: ClassData = null

@onready var _player_spawn: Marker2D = $PlayerSpawn if has_node("PlayerSpawn") else null
@onready var _boss_spawn: Marker2D = $BossSpawn if has_node("BossSpawn") else null
@onready var _debug_overlay: CanvasLayer = $DebugOverlay if has_node("DebugOverlay") else null

var _player: Player = null
var _boss: Boss = null

## Preload scene Player và Boss (đặt khi M0-13 scene xong)
@export var player_scene: PackedScene = null
@export var boss_scene: PackedScene = null


func _ready() -> void:
	_spawn_entities()
	_connect_signals()


func _spawn_entities() -> void:
	# Player
	if player_scene != null:
		_player = player_scene.instantiate() as Player
		_player.class_data = player_class_data
		if _player_spawn:
			_player.global_position = _player_spawn.global_position
		add_child(_player)

	# Boss
	if boss_scene != null:
		_boss = boss_scene.instantiate() as Boss
		_boss.boss_data = boss_data
		if _boss_spawn:
			_boss.global_position = _boss_spawn.global_position
		add_child(_boss)
		if _player != null:
			_boss.player_ref = _player
			# BehaviorRunner cũng cần ref
			var br: BehaviorRunner = _boss.get_node_or_null("BehaviorRunner") as BehaviorRunner
			if br:
				br._player_ref = _player


func _connect_signals() -> void:
	if _player:
		_player.died.connect(_on_player_died)
	if _boss:
		_boss.died.connect(_on_boss_died)


func _on_player_died() -> void:
	var eb: Node = get_node_or_null("/root/EventBus")
	if eb:
		eb.player_died.emit()
	# Quest failed — QuestManager nghe EventBus (M2-05)


func _on_boss_died(_boss_id: StringName) -> void:
	# boss_defeated đã phát từ Boss._on_die()
	pass


## Chuyển về Hub. [SD 18]
func return_to_hub() -> void:
	get_tree().change_scene_to_file("res://src/Core/MainGame/main_game.tscn")


func _unhandled_input(event: InputEvent) -> void:
	# Debug: F1 bật/tắt overlay
	if event is InputEventKey and (event as InputEventKey).physical_keycode == KEY_F1:
		if event.pressed and _debug_overlay:
			_debug_overlay.visible = not _debug_overlay.visible

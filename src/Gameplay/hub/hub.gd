## Hub — khu vực đi bộ không combat, chứa thợ rèn, bảng quest, rương đồ.
## Dùng lại Player.tscn với combat_enabled = false (SD 11.2).
## Movement trong Hub: TODO(T-17) — tạm dùng movement cơ bản đầy đủ.
## Nguồn: SD 11.2, plan M2-08 (làm sớm theo yêu cầu người dùng).

class_name Hub
extends Node2D

## Scene Player dùng chung.
@export var player_scene: PackedScene = null

## Các zone tương tác (NodePath tới Area2D con).
@export_node_path("Area2D") var blacksmith_zone: NodePath
@export_node_path("Area2D") var quest_board_zone: NodePath
@export_node_path("Area2D") var chest_zone: NodePath

## Scene mở khi tương tác bảng quest (vào tutorial rồi arena Boss 1).
@export var quest_board_target: String = "res://src/Gameplay/arena/tutorial_stage.tscn"

@onready var _hint_label: Label = get_node("HintLayer/HintPanel/HintLabel")

var _player: Player = null
var _near_zones: Array[StringName] = []  # id zone đang đứng gần

const ZONE_TEXTS: Dictionary = {
	&"blacksmith": "Thợ rèn — chế tạo / nâng cấp (mở ở M2).\nNhấn [E]",
	&"quest_board": "Bảng quest — vào săn boss.\nNhấn [E]",
	&"chest": "Rương đồ — nguyên liệu và trang bị (mở ở M1-05).\nNhấn [E]",
}


func _ready() -> void:
	_spawn_player()
	_wire_zone(blacksmith_zone, &"blacksmith")
	_wire_zone(quest_board_zone, &"quest_board")
	_wire_zone(chest_zone, &"chest")
	_show_hint("")


func _spawn_player() -> void:
	if player_scene == null:
		push_warning("Hub: player_scene chưa được gán!")
		return
	_player = player_scene.instantiate() as Player
	_player.combat_enabled = false
	var spawn: Marker2D = get_node_or_null("PlayerSpawn") as Marker2D
	if spawn:
		_player.global_position = spawn.global_position
	add_child(_player)


func _wire_zone(path: NodePath, zone_id: StringName) -> void:
	if path.is_empty():
		return
	var zone: Area2D = get_node_or_null(path) as Area2D
	if zone == null:
		return
	zone.set_meta(&"zone_id", zone_id)
	zone.area_entered.connect(_on_zone_entered.bind(zone))
	zone.area_exited.connect(_on_zone_exited.bind(zone))


func _on_zone_entered(_area: Area2D, zone: Area2D) -> void:
	var zone_id: StringName = zone.get_meta(&"zone_id", &"")
	if zone_id == &"" or zone_id in _near_zones:
		return
	_near_zones.append(zone_id)
	_show_hint(zone_id)


func _on_zone_exited(_area: Area2D, zone: Area2D) -> void:
	var zone_id: StringName = zone.get_meta(&"zone_id", &"")
	if zone_id in _near_zones:
		_near_zones.erase(zone_id)
	if _near_zones.is_empty():
		_show_hint(&"")
	else:
		_show_hint(_near_zones[-1])


func _show_hint(zone_id: StringName) -> void:
	if _hint_label == null:
		return
	if zone_id == &"":
		_hint_label.text = "Hub — di chuyển tự do. Lên bảng quest để bắt đầu."
	else:
		_hint_label.text = ZONE_TEXTS.get(zone_id, "")


func _unhandled_input(event: InputEvent) -> void:
	if not (event is InputEventKey) or not event.pressed:
		return
	if (event as InputEventKey).physical_keycode != KEY_E:
		return
	if _near_zones.is_empty():
		return
	match _near_zones[-1]:
		&"quest_board":
			get_tree().change_scene_to_file(quest_board_target)
		_:
			# blacksmith / chest: chưa có màn — chỉ nhấp nháy hint
			if _hint_label:
				_hint_label.text += "\n(chưa mở trong prototype bước này)"

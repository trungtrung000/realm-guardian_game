## TutorialStage — màn dạy cơ bản trước Arena Boss 1.
## 5 trigger zone theo thứ tự: Move → Jump → Dash → Attack → Heal.
## Mỗi zone hiện text hướng dẫn; hoàn thành tất cả → chuyển main_game.tscn.
## Nguồn: M0-13b, không có boss, không combat thật.

class_name TutorialStage
extends Node2D

## Scene chuyển sang sau khi hoàn thành tutorial.
@export var next_scene: String = "res://src/Core/MainGame/main_game.tscn"

## ClassData dùng cho Player trong tutorial.
@export var player_class_data: ClassData = null
@export var player_scene: PackedScene = null

## Vị trí spawn player (set trong editor qua Marker2D).
@onready var _player_spawn: Marker2D = $PlayerSpawn if has_node("PlayerSpawn") else null
@onready var _hint_label: Label = $HintLayer/HintPanel/HintLabel if has_node("HintLayer/HintPanel/HintLabel") else null
@onready var _progress_label: Label = $HintLayer/ProgressLabel if has_node("HintLayer/ProgressLabel") else null

var _player: Player = null
var _steps_done: Array[StringName] = []

## Thứ tự các bước tutorial.
const STEPS: Array[StringName] = [
	&"move", &"jump", &"dash", &"attack", &"heal"
]

const HINTS: Dictionary = {
	&"move":   "Di chuyển: nhấn [A] / [D] để chạy sang trái / phải.",
	&"jump":   "Nhảy: nhấn [Space]. Giữ lâu để nhảy cao hơn.",
	&"dash":   "Dash: nhấn [Shift] để lao nhanh. Dùng được trên không.",
	&"attack": "Tấn công: nhấn [J] = chém thường.\nGiữ [J] ≥ 1s rồi thả = kiếm khí Charge.",
	&"heal":   "Hồi máu: giữ [H] đứng yên 1.2s để hồi HP.",
}

const COMPLETE_MSG: String = "Hoàn thành! Chuẩn bị vào trận..."


func _ready() -> void:
	_spawn_player()
	_show_hint(STEPS[0])


func _spawn_player() -> void:
	if player_scene == null:
		push_warning("TutorialStage: player_scene chưa được gán!")
		return
	_player = player_scene.instantiate() as Player
	_player.class_data = player_class_data
	if _player_spawn:
		_player.global_position = _player_spawn.global_position
	add_child(_player)


## Gọi từ TutorialZone khi player bước vào và hoàn thành hành động.
func complete_step(step_id: StringName) -> void:
	if step_id in _steps_done:
		return
	_steps_done.append(step_id)

	var next_idx: int = _steps_done.size()
	_update_progress()

	if next_idx >= STEPS.size():
		_on_all_done()
	else:
		_show_hint(STEPS[next_idx])


func _show_hint(step_id: StringName) -> void:
	if _hint_label:
		_hint_label.text = HINTS.get(step_id, "")


func _update_progress() -> void:
	if _progress_label:
		_progress_label.text = "%d / %d hoàn thành" % [_steps_done.size(), STEPS.size()]


func _on_all_done() -> void:
	if _hint_label:
		_hint_label.text = COMPLETE_MSG
	await get_tree().create_timer(2.0).timeout
	get_tree().change_scene_to_file(next_scene)

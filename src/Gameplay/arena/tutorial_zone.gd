## TutorialZone — vùng trigger Area2D trong tutorial.
## Khi player bước vào và thực hiện hành động tương ứng thì gọi TutorialStage.complete_step().
## Nguồn: M0-13b

class_name TutorialZone
extends Area2D

## Id bước tutorial mà zone này kiểm tra.
@export_enum("move", "jump", "dash", "attack", "heal") var step_id: String = "move"
## Thời gian chờ player thực hiện hành động (giây) trước khi tự complete.
@export var auto_complete_seconds: float = 3.0

var _tutorial: TutorialStage = null
var _player_inside: bool = false
var _timer: float = 0.0
var _watching: bool = false


func _ready() -> void:
	area_entered.connect(_on_area_entered)
	area_exited.connect(_on_area_exited)
	# Tìm TutorialStage ở parent
	_tutorial = get_parent() as TutorialStage
	if _tutorial == null:
		_tutorial = get_tree().get_first_node_in_group("tutorial_stage") as TutorialStage


func _physics_process(delta: float) -> void:
	if not _watching or not _player_inside:
		return

	var step: StringName = StringName(step_id)

	# Kiểm tra hành động tương ứng
	var done: bool = false
	match step:
		&"move":
			done = Input.is_action_pressed("move_left") or Input.is_action_pressed("move_right")
		&"jump":
			done = Input.is_action_just_pressed("jump")
		&"dash":
			done = Input.is_action_just_pressed("dash")
		&"attack":
			done = Input.is_action_just_pressed("attack")
		&"heal":
			done = Input.is_action_just_pressed("heal")

	if done:
		_complete()
		return

	# Auto-complete sau timeout
	_timer += delta
	if _timer >= auto_complete_seconds:
		_complete()


func _on_area_entered(area: Area2D) -> void:
	# Nhận Hurtbox của player (layer PlayerHurtbox)
	if area is Hurtbox:
		_player_inside = true
		_watching = true
		_timer = 0.0


func _on_area_exited(area: Area2D) -> void:
	if area is Hurtbox:
		_player_inside = false


func _complete() -> void:
	_watching = false
	if _tutorial != null:
		_tutorial.complete_step(StringName(step_id))
	queue_free()

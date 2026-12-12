## BreakBar — quản lý thanh Break Bar và trạng thái Stagger của boss.
## Node con của Boss. Dùng signal trực tiếp trong scene (R-19).
## Nguồn: CD 10.5, SD 9.1, GDD 8.3

class_name BreakBar
extends Node

## Phát khi boss chuyển sang Stagger.
signal stagger_started()
## Phát khi Stagger kết thúc, chuyển sang IMMUNE.
signal stagger_ended()
## Phát mỗi khi tỉ lệ thanh thay đổi (0.0–1.0) — dùng cho VFX trên boss.
signal progress_changed(ratio: float)

@export var config: BreakBarConfig = null

var break_state: Enums.BreakState = Enums.BreakState.NORMAL
var value: float = 0.0           # giá trị hiện tại
var _stagger_timer: float = 0.0  # thời gian còn lại của Stagger
var _immunity_timer: float = 0.0 # thời gian còn lại của IMMUNE
var _decay_delay: float = 0.0    # đếm ngược trước khi decay


func _ready() -> void:
	if config == null:
		push_warning("BreakBar: config chưa được gán!")


func _physics_process(delta: float) -> void:
	if config == null or not config.enabled:
		return

	match break_state:
		Enums.BreakState.NORMAL:
			_tick_decay(delta)

		Enums.BreakState.STAGGERED:
			_stagger_timer -= delta
			if _stagger_timer <= 0.0:
				_end_stagger()

		Enums.BreakState.IMMUNE:
			_immunity_timer -= delta
			if _immunity_timer <= 0.0:
				break_state = Enums.BreakState.NORMAL
				_decay_delay = config.decay_delay_seconds


## Nạp Break Bar. Chỉ gọi khi đánh trúng boss (không phải minion). [SD 9.1]
func add(break_power: int, break_bonus_pct: float) -> void:
	if config == null or not config.enabled:
		return

	var efficiency: float = 1.0
	if break_state == Enums.BreakState.STAGGERED:
		efficiency = config.recharge_efficiency_during_stagger
	elif break_state == Enums.BreakState.IMMUNE:
		return  # Thanh bị khoá trong IMMUNE

	var gain: float = DamagePipeline.compute_break_gain(break_power, break_bonus_pct, efficiency)
	value = minf(value + gain, config.max_value)
	_decay_delay = config.decay_delay_seconds
	progress_changed.emit(value / config.max_value)

	if break_state == Enums.BreakState.NORMAL and value >= config.max_value:
		_start_stagger()
	elif break_state == Enums.BreakState.STAGGERED and value >= config.max_value:
		# Kéo dài Stagger
		_stagger_timer = minf(
			_stagger_timer + config.stagger_extension_seconds,
			config.stagger_max_seconds
		)
		value = config.max_value * 0.2  # giữ 20% sau khi kéo dài


## Trả về hệ số nhân sát thương hiện tại (1.0 bình thường; > 1.0 khi Stagger).
func get_damage_multiplier() -> float:
	if break_state == Enums.BreakState.STAGGERED:
		return config.stagger_damage_multiplier  # TODO(Q-11)
	return 1.0


func _start_stagger() -> void:
	break_state = Enums.BreakState.STAGGERED
	_stagger_timer = config.stagger_seconds
	value = config.max_value * 0.2  # giữ 20% lúc bắt đầu Stagger [SD 9.1]
	stagger_started.emit()
	progress_changed.emit(value / config.max_value)


func _end_stagger() -> void:
	break_state = Enums.BreakState.IMMUNE
	_immunity_timer = config.immunity_seconds
	# Thanh giữ phần đã nạp lúc Stagger [SD 9.1]
	stagger_ended.emit()
	progress_changed.emit(value / config.max_value)


func _tick_decay(delta: float) -> void:
	if config.decay_per_second <= 0.0:
		return  # TODO(Q-11): decay chưa chốt
	if _decay_delay > 0.0:
		_decay_delay -= delta
		return
	value = maxf(0.0, value - config.decay_per_second * delta)
	progress_changed.emit(value / config.max_value)

## BehaviorRunner — chạy chu kỳ hành vi boss theo BehaviorFrame.
## Chọn đòn ngẫu nhiên có trọng số; seed cố định để debug.
## Nguồn: CD 10.4, SD 10.2, GDD 8.4

class_name BehaviorRunner
extends Node

@export var frame_data: BehaviorFrame = null
## Seed cố định để debug (0 = random). [SD 10.2]
@export var debug_seed: int = 0

var _rng: RandomNumberGenerator = RandomNumberGenerator.new()
var _cycle_index: int = 0        # vị trí trong cycle hiện tại
var _cycles_done: int = 0        # số chu kỳ đã hoàn thành
var _last_skill_id: StringName = &""
var _last_heavy: bool = false
var _idle_timer: float = 0.0
var _player_ref: Node = null     # set bởi Boss/Arena

## Signal phát khi runner chọn skill tiếp theo.
signal skill_selected(skill_data: BossSkillData)
## Signal phát khi vào Opening (cửa sổ hở).
signal opening_started(duration: float)


func _ready() -> void:
	if debug_seed != 0:
		_rng.seed = debug_seed
	else:
		_rng.randomize()


## Gọi sau mỗi skill kết thúc để chọn skill tiếp theo.
func advance() -> void:
	if frame_data == null or frame_data.cycle.is_empty():
		return

	var entry: SlotEntry = frame_data.cycle[_cycle_index]

	if entry.slot == Enums.BehaviorSlot.OPENING:
		opening_started.emit(frame_data.opening_seconds)
		_next_index()
		return

	var chosen: BossSkillData = _pick_skill(entry)
	if chosen != null:
		_last_skill_id = chosen.id
		_last_heavy = chosen.is_heavy
		skill_selected.emit(chosen)
	_next_index()


func _next_index() -> void:
	_cycle_index += 1
	if _cycle_index >= frame_data.cycle.size():
		_cycle_index = 0
		_cycles_done += 1


func _pick_skill(entry: SlotEntry) -> BossSkillData:
	if entry.pool.is_empty():
		return null

	# Lấy band khoảng cách
	var band: StringName = _get_distance_band()

	# Build weights
	var base_weights: Array[float] = []
	if entry.weights.has(band):
		base_weights = entry.weights[band].duplicate()
	else:
		for _i: int in entry.pool.size():
			base_weights.append(1.0)

	# Điều chỉnh idle boost cho đòn FAR (T-09 ĐX)
	if _idle_timer >= frame_data.idle_boost_after_seconds and band != &"far":
		var far_weights: Array[float] = entry.weights.get(&"far", base_weights)
		for i: int in base_weights.size():
			base_weights[i] = lerpf(base_weights[i], far_weights[i], 0.5)

	# Lọc ứng viên
	var candidates: Array[BossSkillData] = []
	var cand_weights: Array[float] = []

	for i: int in entry.pool.size():
		var skill: BossSkillData = entry.pool[i]
		var w: float = base_weights[i] if i < base_weights.size() else 1.0

		# Không lặp > max_repeat lần
		if not entry.repeats_allowed and skill.id == _last_skill_id:
			continue
		# Không 2 đòn heavy liên tiếp
		if frame_data.no_heavy_back_to_back and _last_heavy and skill.is_heavy:
			continue

		candidates.append(skill)
		cand_weights.append(w)

	# T-09: nếu lọc hết → bỏ filter không lặp [ĐX]
	if candidates.is_empty():
		candidates = entry.pool.duplicate()
		cand_weights.clear()
		for i: int in candidates.size():
			cand_weights.append(base_weights[i] if i < base_weights.size() else 1.0)

	return WeightedPicker.pick(candidates, cand_weights, _rng) as BossSkillData


func _get_distance_band() -> StringName:
	if _player_ref == null or not is_instance_valid(_player_ref) or frame_data == null:
		return &"mid"
	if frame_data.distance_close <= 0.0 or frame_data.distance_far <= 0.0:
		return &"mid"  # TODO(Q-16): ngưỡng chưa chốt
	var dist: float = (get_parent().global_position - _player_ref.global_position).length()
	dist /= MovementParams.UNIT_TO_PX
	if dist <= frame_data.distance_close:
		return &"close"
	if dist >= frame_data.distance_far:
		return &"far"
	return &"mid"


func _physics_process(delta: float) -> void:
	if _player_ref == null or not is_instance_valid(_player_ref):
		return
	var vel: Vector2 = _player_ref.get("velocity") if _player_ref.has_method("get") else Vector2.ZERO
	if vel.length() < 10.0:
		_idle_timer += delta
	else:
		_idle_timer = 0.0

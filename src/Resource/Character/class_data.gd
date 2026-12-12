## ClassData — đặc tả đầy đủ một class (loại vũ khí).
## Toàn bộ khác biệt giữa các class nằm ở đây, không rẽ nhánh trong Player script (R-21).
## Nguồn: CD 6.4, SD 12.1, GDD 6.1

class_name ClassData
extends Resource

@export_group("Identity")
## Id class (&"sword", &"spear", &"archer"). [CD 6.4]
@export var id: StringName = &""
## Loại vũ khí xác định class. [GDD 6.1]
@export var weapon_type: Enums.WeaponType = Enums.WeaponType.SWORD

@export_group("Base Stats")
## Hệ số HP tối đa (Class 3: 0.7 đã chốt; Class 1 & 2: 1.0). [GDD 6.7]
@export var max_hp_ratio: float = 1.0
## Hệ số tốc độ chạy. [SD 6.1]; Class 1: [1.0], 2: [1.1], 3: [1.05]
@export var run_speed_ratio: float = 1.0
## Hệ số DEF. [GDD 6.6]; Class 1: [1.0], 2: [0.9], 3: [1.0]
@export var def_ratio: float = 1.0

@export_group("Movement Flags")
## Có Dash (và Air Dash) hay không. Class 2 không có. [GDD 6.1]
@export var has_dash: bool = true
## Có Nhảy kép hay không. Class 1 không có. [GDD 6.1]
@export var has_double_jump: bool = false
## Có bám tường hay không. Mọi class đều có. [GDD 6.1]
@export var has_wall_cling: bool = true
## Số frame i-frame Dash cộng thêm so với MovementParams.dash_iframe_end. [CD 6.1 ĐX]
## Class 1: [4] frame bonus; Class 2 không dùng Dash; Class 3: [0]
@export var dash_iframe_bonus_frames: int = 0

@export_group("Resources")
## Thông số di chuyển (dùng chung, khác biệt qua ratio). [CD 6.1]
@export var movement: MovementParams = null
## Thông số Heal. [CD 6.1d]
@export var heal_data: HealData = null
## Thông số passive. null nếu không có passive (Class 3). [CD 6.1c]
@export var passive_data: PassiveData = null
## Input profile — input có Form, input khuyết, pogo type. [CD 6.1b]
@export var input_profile: InputProfile = null

@export_group("Moveset")
## Đòn cố định (Normal, Mid-air, Charge nếu không có Form). [GDD 6.5]
@export var fixed_attacks: Array[PlayerAttackData] = []
## Danh sách Form có nhiều lựa chọn (Skill, Ultimate của Class 1–2; Normal, Skill của Class 3).
@export var forms: Array[FormData] = []

@export_group("Visuals")
## SpriteFrames cho Sprite2D của Player. Animation theo quy ước R-34.
@export var sprite_frames: SpriteFrames = null


# ---------------------------------------------------------------------------
# API
# ---------------------------------------------------------------------------

## Trả về PlayerAttackData theo slot và form_id.
## form_id = &"" → tìm trong fixed_attacks.
func get_attack(slot: Enums.InputSlot, form_id: StringName = &"") -> PlayerAttackData:
	if form_id == &"":
		for atk: PlayerAttackData in fixed_attacks:
			if atk.input_slot == slot:
				return atk
		return null
	for form: FormData in forms:
		if form.input_slot == slot and form.id == form_id:
			if form.attacks.size() > 0:
				return form.attacks[0]
	return null


## Trả về danh sách FormData của một input slot.
func get_forms_for(slot: Enums.InputSlot) -> Array[FormData]:
	var result: Array[FormData] = []
	for form: FormData in forms:
		if form.input_slot == slot:
			result.append(form)
	return result


## Kiểm tra tính hợp lệ của ClassData. Trả về mảng lỗi (rỗng = hợp lệ).
func validate() -> PackedStringArray:
	var errors: PackedStringArray = []

	if id == &"":
		errors.append("id trống")

	if movement == null:
		errors.append("movement == null")

	if heal_data == null:
		errors.append("heal_data == null")

	if input_profile == null:
		errors.append("input_profile == null")

	# Mọi đòn phải có active_frames > 0
	for atk: PlayerAttackData in fixed_attacks:
		if atk.active_frames <= 0:
			errors.append("fixed_attack '%s' có active_frames <= 0" % atk.id)

	for form: FormData in forms:
		for atk: PlayerAttackData in form.attacks:
			if atk.active_frames <= 0:
				errors.append("form '%s' attack '%s' có active_frames <= 0" % [form.id, atk.id])

	# Đòn Charge phải có charge_scaling
	for atk: PlayerAttackData in fixed_attacks:
		if atk.input_slot == Enums.InputSlot.CHARGE and atk.charge_scaling == null:
			errors.append("Charge attack '%s' thiếu charge_scaling" % atk.id)

	# Id đòn phải duy nhất
	var ids: Array[StringName] = []
	for atk: PlayerAttackData in fixed_attacks:
		if atk.id in ids:
			errors.append("id trùng: '%s'" % atk.id)
		else:
			ids.append(atk.id)
	for form: FormData in forms:
		for atk: PlayerAttackData in form.attacks:
			if atk.id in ids:
				errors.append("id trùng: '%s'" % atk.id)
			else:
				ids.append(atk.id)

	return errors

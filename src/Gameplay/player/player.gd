## Player — controller chung cho cả 3 class.
## Dùng enum PlayerState + match trong _physics_process (R-20).
## Khác biệt giữa class nằm hoàn toàn trong ClassData (R-21).
## Nguồn: CD 9.1, SD 5, 6, GDD 3, 6

class_name Player
extends CharacterBody2D

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
const PX: float = MovementParams.UNIT_TO_PX  # 32 px/unit

# ---------------------------------------------------------------------------
# Data
# ---------------------------------------------------------------------------
@export var class_data: ClassData = null

# ---------------------------------------------------------------------------
# State
# ---------------------------------------------------------------------------
var state: Enums.PlayerState = Enums.PlayerState.IDLE_RUN

## Form đang chọn theo từng InputSlot (slot → form_id).
var selected_forms: Dictionary = {}  # Dictionary[Enums.InputSlot, StringName]

# ---------------------------------------------------------------------------
# Stats
# ---------------------------------------------------------------------------
var max_hp: int = 100
var hp: int = 100
var energy: int = 0
const MAX_ENERGY: int = 100

# ---------------------------------------------------------------------------
# Movement internal
# ---------------------------------------------------------------------------
var _gravity_up: float = 0.0    # gravity khi đang bay lên (px/s²)
var _gravity_down: float = 0.0  # gravity khi rơi xuống (px/s²)
var _jump_vel: float = 0.0      # velocity Y khi nhảy (px/s, âm = lên)
var _run_speed: float = 0.0     # tốc độ chạy thực (px/s)

## Cờ còn lượt trên không
var _air_dash_available: bool = false
var _double_jump_available: bool = false

## Cooldown Dash
var _dash_cooldown_timer: float = 0.0
## Frame đếm trong state hiện tại
var _state_frame: int = 0
## Hướng nhìn: 1 = phải, -1 = trái
var facing: int = 1
## 8-direction aim (normalize, dùng cho đòn và pogo)
var aim_dir: Vector2 = Vector2.RIGHT

## Coyote time counter (frame)
var _coyote_frames: int = 0
## Jump buffer counter (frame)
var _jump_buffer: int = 0
## Input buffer: lưu action cuối (SD 4.2)
var _buffered_action: StringName = &""
var _buffered_action_timer: int = 0

## I-frame counter sau khi trúng đòn
var _invincibility_frames: int = 0

## Wall side: 1 = tường phải, -1 = tường trái, 0 = không bám
var _wall_side: int = 0
## Khoá di chuyển ngang sau wall jump
var _wall_jump_lock: int = 0

## Charge: thời gian giữ nút (giây)
var _charge_hold: float = 0.0
var _is_charging: bool = false

## Heal: thời gian kênh
var _heal_channel: float = 0.0

# ---------------------------------------------------------------------------
# Signals (dùng trong scene, không qua EventBus — R-19)
# ---------------------------------------------------------------------------
signal hp_changed(new_hp: int, max_hp: int)
signal energy_changed(new_energy: int)
signal died()
signal hit_landed(hit: HitInfo)   ## Đòn trúng mục tiêu — dùng để hồi Energy
signal pogo_triggered()           ## Pogo thành công — reset air actions

# ---------------------------------------------------------------------------
# Nodes (gán trong _ready)
# ---------------------------------------------------------------------------
@onready var _hurtbox: Hurtbox = $Hurtbox if has_node("Hurtbox") else null
@onready var _sprite: AnimatedSprite2D = $Visual if has_node("Visual") else null

## Hub dùng Player với combat tắt (SD 11.2). TODO(T-17): movement nào dùng trong Hub chưa chốt.
@export var combat_enabled: bool = true

# ---------------------------------------------------------------------------
# Ready
# ---------------------------------------------------------------------------
func _ready() -> void:
	if class_data == null:
		push_warning("Player: class_data chưa được gán!")
		return
	_init_stats()
	_init_movement_params()
	_init_forms()
	_find_hitbox()
	if _hurtbox:
		_hurtbox.hit_received.connect(_on_hit_received)

func _init_stats() -> void:
	max_hp = roundi(100.0 * class_data.max_hp_ratio)
	hp = max_hp
	energy = 0

func _init_movement_params() -> void:
	var mp: MovementParams = class_data.movement
	var run: float = mp.max_run_speed * class_data.run_speed_ratio * PX

	_run_speed = run

	# Tính gravity và jump velocity từ jump_height_max (kinematics: v² = 2gh)
	var h_max: float = mp.jump_height_max * PX
	var h_min: float = mp.jump_height_min * PX
	# Thời gian lên: giả sử ~0.4s (có thể tinh chỉnh qua playtest)
	# Dùng công thức: v = sqrt(2 * g * h), g = v²/(2h)
	_jump_vel = -sqrt(2.0 * 900.0 * h_max / PX) * PX  # ĐX: 900 px/s² gravity base
	var base_g: float = (_jump_vel * _jump_vel) / (2.0 * h_max)
	_gravity_up = base_g
	_gravity_down = base_g * mp.fall_gravity_multiplier

func _init_forms() -> void:
	if class_data.input_profile == null:
		return
	for slot: int in class_data.input_profile.switchable_inputs:
		var forms: Array[FormData] = class_data.get_forms_for(slot as Enums.InputSlot)
		if forms.size() > 0:
			selected_forms[slot] = forms[0].id

# ---------------------------------------------------------------------------
# Physics process
# ---------------------------------------------------------------------------
func _physics_process(delta: float) -> void:
	_update_aim()
	_tick_timers(delta)
	_read_input_buffer()

	match state:
		Enums.PlayerState.IDLE_RUN:   _state_idle_run(delta)
		Enums.PlayerState.JUMP_FALL:  _state_jump_fall(delta)
		Enums.PlayerState.DOUBLE_JUMP:_state_jump_fall(delta)
		Enums.PlayerState.DASH:       _state_dash(delta)
		Enums.PlayerState.WALL:       _state_wall(delta)
		Enums.PlayerState.HURT:       _state_hurt(delta)
		Enums.PlayerState.DEAD:       pass
		_:                            _state_idle_run(delta)

	# M0-08: Energy regen + Heal
	_tick_energy_regen(delta)
	if state not in [Enums.PlayerState.DEAD, Enums.PlayerState.HURT, Enums.PlayerState.DASH]:
		try_heal(delta)

	# M0-09: đòn tấn công
	_tick_attack(delta)

	move_and_slide()
	_post_move()

# ---------------------------------------------------------------------------
# Aim (8 hướng)
# ---------------------------------------------------------------------------
func _update_aim() -> void:
	var x: float = float(int(Input.is_action_pressed("move_right")) - int(Input.is_action_pressed("move_left")))
	var y: float = float(int(Input.is_action_pressed("aim_down")) - int(Input.is_action_pressed("aim_up")))
	if x != 0.0 or y != 0.0:
		aim_dir = Vector2(x, y).normalized()
	if x != 0.0:
		facing = int(sign(x))

# ---------------------------------------------------------------------------
# Timer ticks
# ---------------------------------------------------------------------------
func _tick_timers(delta: float) -> void:
	var mp: MovementParams = class_data.movement if class_data else null

	# Coyote time
	if is_on_floor():
		_coyote_frames = mp.coyote_frames if mp else 6
	elif _coyote_frames > 0:
		_coyote_frames -= 1

	# Jump buffer
	if Input.is_action_just_pressed("jump"):
		_jump_buffer = mp.jump_buffer_frames if mp else 6
	elif _jump_buffer > 0:
		_jump_buffer -= 1

	# Input buffer chung
	if _buffered_action_timer > 0:
		_buffered_action_timer -= 1
	else:
		_buffered_action = &""

	# Dash cooldown
	if _dash_cooldown_timer > 0.0:
		_dash_cooldown_timer -= delta

	# I-frame
	if _invincibility_frames > 0:
		_invincibility_frames -= 1

	# Wall jump lock
	if _wall_jump_lock > 0:
		_wall_jump_lock -= 1

	# State frame counter
	_state_frame += 1

func _read_input_buffer() -> void:
	var mp: MovementParams = class_data.movement if class_data else null
	var buf: int = mp.input_buffer_frames if mp else 8
	# Ưu tiên khi nhiều input cùng frame: TODO(Q-38) — tạm [ĐX] theo thứ tự dưới
	for action: StringName in [&"attack", &"skill", &"ultimate", &"heal", &"dash"]:
		if Input.is_action_just_pressed(action):
			_buffered_action = action
			_buffered_action_timer = buf
			break


## Phân biệt nhấn / giữ nút attack (SD 4.2).
## Trả true nếu đang giữ đủ lâu để vào Charge (class_data phải có Charge).
func is_attack_held() -> bool:
	return Input.is_action_pressed("attack") and not Input.is_action_just_pressed("attack")


## Trả true nếu vừa nhấn attack frame này.
func is_attack_just_pressed() -> bool:
	return Input.is_action_just_pressed("attack")

# ---------------------------------------------------------------------------
# State: IDLE_RUN
# ---------------------------------------------------------------------------
func _state_idle_run(delta: float) -> void:
	var mp: MovementParams = class_data.movement

	# Gravity — đẩy xuống khi không trên sàn
	if not is_on_floor():
		velocity.y += _gravity_down * delta
		_change_state(Enums.PlayerState.JUMP_FALL)
		return

	# Chạy
	var move_x: float = float(int(Input.is_action_pressed("move_right")) - int(Input.is_action_pressed("move_left")))
	var target_vx: float = move_x * _run_speed
	if abs(target_vx) > abs(velocity.x) or sign(target_vx) != sign(velocity.x):
		velocity.x = move_toward(velocity.x, target_vx, _run_speed / mp.accel_frames)
	else:
		velocity.x = move_toward(velocity.x, target_vx, _run_speed / maxf(mp.decel_frames, 1))

	# Nhảy (coyote hoặc buffer)
	if _jump_buffer > 0 and _coyote_frames > 0:
		_do_jump()
		return

	# Dash
	if _buffered_action == &"dash" and _can_dash():
		_do_dash()
		return

# ---------------------------------------------------------------------------
# State: JUMP_FALL / DOUBLE_JUMP
# ---------------------------------------------------------------------------
func _state_jump_fall(delta: float) -> void:
	var mp: MovementParams = class_data.movement

	# Gravity
	var grav: float = _gravity_up if velocity.y < 0.0 else _gravity_down
	# Cắt đà nhảy khi thả nút sớm
	if velocity.y < 0.0 and not Input.is_action_pressed("jump"):
		grav = _gravity_down
	velocity.y += grav * delta

	# Di chuyển ngang
	if _wall_jump_lock <= 0:
		var move_x: float = float(int(Input.is_action_pressed("move_right")) - int(Input.is_action_pressed("move_left")))
		velocity.x = move_toward(velocity.x, move_x * _run_speed, _run_speed / float(mp.accel_frames))

	# Nhảy kép
	if _jump_buffer > 0 and class_data.has_double_jump and _double_jump_available:
		_do_double_jump()
		return

	# Air Dash
	if _buffered_action == &"dash" and _can_dash() and not is_on_floor():
		_do_dash()
		return

	# Bám tường
	_check_wall_cling()

	# Chạm đất
	if is_on_floor():
		_land()

# ---------------------------------------------------------------------------
# State: DASH
# ---------------------------------------------------------------------------
func _state_dash(_delta: float) -> void:
	var mp: MovementParams = class_data.movement
	if _state_frame >= mp.dash_frames:
		velocity.x = 0.0
		if is_on_floor():
			_change_state(Enums.PlayerState.IDLE_RUN)
		else:
			_change_state(Enums.PlayerState.JUMP_FALL)
	# I-frame trong khoảng dash_iframe_start → dash_iframe_end + bonus (Class 1)
	var iframe_end: int = mp.dash_iframe_end + class_data.dash_iframe_bonus_frames
	_invincibility_frames = iframe_end if _state_frame <= iframe_end else 0

# ---------------------------------------------------------------------------
# State: WALL
# ---------------------------------------------------------------------------
func _state_wall(delta: float) -> void:
	var mp: MovementParams = class_data.movement

	# Trượt chậm
	velocity.x = 0.0
	velocity.y = mp.wall_slide_speed * PX

	# Rời tường nếu không còn áp vào tường
	if not is_on_wall():
		_change_state(Enums.PlayerState.JUMP_FALL)
		return

	# Wall jump
	if _jump_buffer > 0:
		_do_wall_jump()
		return

	# Chạm đất
	if is_on_floor():
		_land()

# ---------------------------------------------------------------------------
# State: HURT
# ---------------------------------------------------------------------------
func _state_hurt(_delta: float) -> void:
	# Áp dụng knockback đã set trong velocity; hết i-frame → trở về idle/fall
	if _invincibility_frames <= 0:
		if is_on_floor():
			_change_state(Enums.PlayerState.IDLE_RUN)
		else:
			_change_state(Enums.PlayerState.JUMP_FALL)

# ---------------------------------------------------------------------------
# Action helpers
# ---------------------------------------------------------------------------
func _do_jump() -> void:
	velocity.y = _jump_vel
	_jump_buffer = 0
	_coyote_frames = 0
	_air_dash_available = class_data.has_dash
	_double_jump_available = class_data.has_double_jump
	_change_state(Enums.PlayerState.JUMP_FALL)

func _do_double_jump() -> void:
	var mp: MovementParams = class_data.movement
	velocity.y = _jump_vel * mp.double_jump_ratio
	_jump_buffer = 0
	_double_jump_available = false
	_change_state(Enums.PlayerState.DOUBLE_JUMP)

func _do_dash() -> void:
	var mp: MovementParams = class_data.movement
	var dir: float = float(facing)
	velocity.x = dir * (mp.dash_distance * PX) / (mp.dash_frames / 60.0)
	velocity.y = 0.0
	_dash_cooldown_timer = mp.dash_cooldown
	if not is_on_floor():
		_air_dash_available = false
	_buffered_action = &""
	_change_state(Enums.PlayerState.DASH)

func _do_wall_jump() -> void:
	# TODO(T-04): wall_jump_impulse chưa chốt → dùng tạm giá trị ĐX
	var mp: MovementParams = class_data.movement
	velocity.x = float(-_wall_side) * 5.0 * PX   # TODO(T-04)
	velocity.y = -3.0 * PX                        # TODO(T-04)
	_wall_jump_lock = mp.wall_jump_lock_frames
	_air_dash_available = class_data.has_dash
	_double_jump_available = class_data.has_double_jump
	_jump_buffer = 0
	_change_state(Enums.PlayerState.JUMP_FALL)

func _can_dash() -> bool:
	if not class_data.has_dash:
		return false
	if _dash_cooldown_timer > 0.0:
		return false
	if not is_on_floor() and not _air_dash_available:
		return false
	return true

func _check_wall_cling() -> void:
	if not class_data.has_wall_cling:
		return
	if is_on_wall() and not is_on_floor() and velocity.y >= 0.0:
		# Xác định phía tường
		var move_x: float = float(int(Input.is_action_pressed("move_right")) - int(Input.is_action_pressed("move_left")))
		if (move_x > 0 and is_on_wall()) or (move_x < 0 and is_on_wall()):
			_wall_side = int(sign(move_x))
			_air_dash_available = class_data.has_dash
			_double_jump_available = class_data.has_double_jump
			_change_state(Enums.PlayerState.WALL)

func _land() -> void:
	_air_dash_available = class_data.has_dash
	_double_jump_available = class_data.has_double_jump
	velocity.y = 0.0
	_change_state(Enums.PlayerState.IDLE_RUN)

# ---------------------------------------------------------------------------
# Post move
# ---------------------------------------------------------------------------
func _post_move() -> void:
	# Lật sprite theo hướng nhìn (visual, không đổi collision)
	if _sprite != null:
		_sprite.flip_h = facing < 0
	# Chuyển sang FALL nếu rời đất mà không nhảy
	if state == Enums.PlayerState.IDLE_RUN and not is_on_floor() and _coyote_frames <= 0:
		_change_state(Enums.PlayerState.JUMP_FALL)

# ---------------------------------------------------------------------------
# Change state
# ---------------------------------------------------------------------------
func _change_state(new_state: Enums.PlayerState) -> void:
	if state == new_state:
		return
	state = new_state
	_state_frame = 0
	_play_anim_for_state()

func _play_anim_for_state() -> void:
	if _sprite == null:
		return
	match state:
		Enums.PlayerState.IDLE_RUN:
			_sprite.play(&"idle" if absf(velocity.x) < 10.0 else &"run")
		Enums.PlayerState.JUMP_FALL, Enums.PlayerState.DOUBLE_JUMP:
			_sprite.play(&"jump")
		Enums.PlayerState.DASH:
			_sprite.play(&"run")
		Enums.PlayerState.ATTACK:
			_sprite.play(&"attack")
		Enums.PlayerState.WALL:
			_sprite.play(&"jump")
		Enums.PlayerState.HURT:
			_sprite.play(&"idle")
		_:
			_sprite.play(&"idle")

# ---------------------------------------------------------------------------
# Combat: take_damage (M0-08 sẽ bổ sung Energy; M0-09 bổ sung đòn)
# ---------------------------------------------------------------------------
func take_damage(hit: HitInfo) -> void:
	if _invincibility_frames > 0:
		return
	if state == Enums.PlayerState.DEAD:
		return

	# Tính sát thương; def_reduction: TODO(T-13) — tạm 0.0
	var dmg: int = DamagePipeline.compute_player_received(
		hit.damage_tier, max_hp, 0.0  # TODO(T-13)
	)
	hp = maxi(0, hp - dmg)
	hp_changed.emit(hp, max_hp)

	# Knockback
	velocity = hit.knockback * class_data.movement.hurt_knockback * PX

	# I-frame
	_invincibility_frames = class_data.movement.hurt_invincibility_frames

	# Ngắt Heal Focus nếu đang heal
	if state == Enums.PlayerState.HEAL:
		_heal_channel = 0.0

	if hp <= 0:
		_change_state(Enums.PlayerState.DEAD)
		died.emit()
		return

	_change_state(Enums.PlayerState.HURT)

# ---------------------------------------------------------------------------
# Pogo reset (gọi từ Hitbox khi đòn Mid-air trúng)
# ---------------------------------------------------------------------------
func trigger_pogo() -> void:
	var mp: MovementParams = class_data.movement
	match class_data.input_profile.pogo_type:
		Enums.PogoType.STRAIGHT:
			velocity.y = _jump_vel * 0.8
		Enums.PogoType.DIAGONAL:
			velocity.y = _jump_vel * 0.7
			velocity.x = float(facing) * mp.max_run_speed * PX * 1.0
		Enums.PogoType.KICKUP:
			velocity.y = _jump_vel * 0.5
	_air_dash_available = class_data.has_dash
	_double_jump_available = class_data.has_double_jump
	pogo_triggered.emit()

# ---------------------------------------------------------------------------
# Debug: đổi Form (P-02 — debug tool)
# ---------------------------------------------------------------------------
func apply_form(slot: Enums.InputSlot, form_id: StringName) -> void:
	selected_forms[int(slot)] = form_id

# ---------------------------------------------------------------------------
# M0-08: HP, Energy, Heal
# ---------------------------------------------------------------------------

## Hồi Energy khi đòn trúng mục tiêu — gọi từ Hitbox khi hit_landed.
func gain_energy(amount: int) -> void:
	energy = mini(energy + amount, MAX_ENERGY)
	energy_changed.emit(energy)


## Tiêu Energy (Ultimate, Heal). Trả false nếu không đủ.
func spend_energy(amount: int) -> bool:
	if energy < amount:
		return false
	energy -= amount
	energy_changed.emit(energy)
	return true


## Hồi Energy thụ động mỗi giây — gọi từ _physics_process (M0-08). [GDD 8.2]
func _tick_energy_regen(delta: float) -> void:
	const REGEN_PER_SEC: float = 1.5  # [GDD 8.2 ĐX]
	if energy < MAX_ENERGY:
		energy = mini(MAX_ENERGY, energy + roundi(REGEN_PER_SEC * delta * 60.0))
		energy_changed.emit(energy)


## Bắt đầu / duy trì Heal Focus — gọi khi giữ nút heal (SD 8.4).
func try_heal(delta: float) -> void:
	if class_data == null or class_data.heal_data == null:
		return
	var hd: HealData = class_data.heal_data

	# Instant Heal (Class 3): chỉ gọi 1 lần khi nhấn
	if hd.heal_type == Enums.HealType.INSTANT:
		if Input.is_action_just_pressed("heal"):
			if spend_energy(hd.energy_cost):
				hp = mini(max_hp, hp + hd.hp_restored)
				hp_changed.emit(hp, max_hp)
		return

	# Focus Heal (Class 1, 2): giữ nút, đứng yên
	if not Input.is_action_pressed("heal"):
		_heal_channel = 0.0
		if state == Enums.PlayerState.HEAL:
			_change_state(Enums.PlayerState.IDLE_RUN)
		return

	# Điều kiện: phải đứng yên trên mặt đất (SD 5.3)
	if not is_on_floor() or abs(velocity.x) > 10.0:
		_heal_channel = 0.0
		return

	if state != Enums.PlayerState.HEAL:
		# Kiểm tra đủ Energy trước
		if energy < hd.energy_cost:
			return
		_change_state(Enums.PlayerState.HEAL)

	_heal_channel += delta
	if _heal_channel >= hd.channel_seconds:
		if spend_energy(hd.energy_cost):
			hp = mini(max_hp, hp + hd.hp_restored)
			hp_changed.emit(hp, max_hp)
		_heal_channel = 0.0
		_change_state(Enums.PlayerState.IDLE_RUN)

# ---------------------------------------------------------------------------
# M0-09: Bộ đòn Class 1 (Normal, Charge, Mid-air + pogo, Ultimate F1/F2)
# Skill và SkillCooldown chuyển sang M1-01 (P-01).
# Frame data đọc từ PlayerAttackData trong class_sword.tres (R-17).
# ---------------------------------------------------------------------------

## Trạng thái đòn hiện tại
var _atk_frames_left: int = 0       # frame còn lại trong phase hiện tại
var _atk_phase: StringName = &""    # "startup" | "active" | "recovery"
var _current_attack: PlayerAttackData = null
var _charge_hold_time: float = 0.0  # giây đang giữ attack

## Hitbox node — tìm trong _ready, dùng cho đòn
var _hitbox: Hitbox = null


func _find_hitbox() -> void:
	# Tìm Hitbox con đầu tiên trong AttackRoot hoặc trực tiếp
	for child in get_children():
		if child is Hitbox:
			_hitbox = child
			return
		for sub in child.get_children():
			if sub is Hitbox:
				_hitbox = sub
				return


## Tick đòn tấn công — gọi từ _physics_process mỗi frame
func _tick_attack(delta: float) -> void:
	if class_data == null:
		return
	# Hub: combat tắt — bỏ toàn bộ logic đòn (SD 11.2)
	if not combat_enabled:
		return
	if state == Enums.PlayerState.DEAD or state == Enums.PlayerState.HURT:
		_cancel_attack()
		return

	# Đang thực hiện đòn
	if state == Enums.PlayerState.ATTACK:
		_tick_attack_state()
		return

	# Charge: giữ nút attack trên mặt đất (Class 1, 2 — không dùng khi trên không SD 5.3)
	var has_charge: bool = _get_fixed_attack(Enums.InputSlot.CHARGE) != null
	if has_charge and is_on_floor() and Input.is_action_pressed("attack"):
		if Input.is_action_just_pressed("attack"):
			_charge_hold_time = 0.0
		_charge_hold_time += delta
	elif has_charge and Input.is_action_just_released("attack") and _charge_hold_time > 0.0:
		_try_start_charge_release()
		_charge_hold_time = 0.0
		return

	# Mid-air Normal (trên không, nhấn attack)
	if not is_on_floor() and Input.is_action_just_pressed("attack"):
		var air_atk: PlayerAttackData = _get_fixed_attack(Enums.InputSlot.MID_AIR)
		if air_atk != null:
			_start_attack(air_atk)
			return

	# Normal Attack (mặt đất, nhấn attack và không giữ charge)
	if is_on_floor() and Input.is_action_just_pressed("attack"):
		if _charge_hold_time < 0.05:  # chưa giữ đủ → Normal ngay
			var normal_atk: PlayerAttackData = _get_fixed_attack(Enums.InputSlot.NORMAL)
			if normal_atk != null:
				_start_attack(normal_atk)
				return

	# Ultimate (nhấn ultimate, đủ Energy)
	if _buffered_action == &"ultimate":
		var form_id: StringName = selected_forms.get(int(Enums.InputSlot.ULTIMATE), &"")
		if form_id != &"":
			var ult_atk: PlayerAttackData = class_data.get_attack(Enums.InputSlot.ULTIMATE, form_id)
			if ult_atk != null and energy >= ult_atk.energy_cost:
				spend_energy(ult_atk.energy_cost)
				_start_attack(ult_atk)
				_buffered_action = &""
				return


## Bắt đầu thực hiện một đòn
func _start_attack(atk: PlayerAttackData) -> void:
	_current_attack = atk
	_atk_phase = &"startup"
	_atk_frames_left = atk.startup_frames if atk.startup_frames > 0 else 1
	# move_lock
	if atk.move_lock:
		velocity.x = 0.0
	# Bất tử giai đoạn đầu Ultimate (Q-39 TODO — dùng invincibility_frames từ atk)
	if atk.invincibility_frames > 0:
		_invincibility_frames = atk.invincibility_frames
	_change_state(Enums.PlayerState.ATTACK)


## Tick frame đòn đang chạy
func _tick_attack_state() -> void:
	if _current_attack == null:
		_change_state(Enums.PlayerState.IDLE_RUN if is_on_floor() else Enums.PlayerState.JUMP_FALL)
		return

	_atk_frames_left -= 1

	match _atk_phase:
		&"startup":
			if _atk_frames_left <= 0:
				_atk_phase = &"active"
				_atk_frames_left = _current_attack.active_frames
				_activate_hitbox()
		&"active":
			if _atk_frames_left <= 0:
				_deactivate_hitbox()
				_atk_phase = &"recovery"
				_atk_frames_left = _current_attack.recovery_frames
		&"recovery":
			if _atk_frames_left <= 0:
				_finish_attack()

	# Áp dụng movement impulse ở frame đầu active
	if _atk_phase == &"active" and _atk_frames_left == _current_attack.active_frames - 1:
		if _current_attack.movement_impulse != Vector2.ZERO:
			velocity += _current_attack.movement_impulse * float(facing) * PX

	# Gravity vẫn áp dụng khi trên không (trừ move_lock dọc)
	if not is_on_floor():
		velocity.y += _gravity_down * (1.0 / 60.0)


func _try_start_charge_release() -> void:
	var charge_atk: PlayerAttackData = _get_fixed_attack(Enums.InputSlot.CHARGE)
	if charge_atk == null:
		return
	if charge_atk.charge_scaling == null:
		_start_attack(charge_atk)
		return
	# Dưới min_hold → thành Normal Attack
	if _charge_hold_time < charge_atk.charge_scaling.min_hold_seconds:
		var normal_atk: PlayerAttackData = _get_fixed_attack(Enums.InputSlot.NORMAL)
		if normal_atk != null:
			_start_attack(normal_atk)
		return
	# Đủ charge → ra Charge đầy
	_start_attack(charge_atk)


func _activate_hitbox() -> void:
	if _hitbox == null or _current_attack == null:
		return
	_hitbox.damage_multiplier = _current_attack.damage_multiplier
	_hitbox.break_power = _current_attack.break_power
	_hitbox.energy_gain = _current_attack.energy_gain_on_hit
	_hitbox.clears_projectiles = _current_attack.clears_projectiles
	_hitbox.attacker_id = class_data.id
	if _hurtbox != null:
		_hurtbox.clear_hit_sources()
	_hitbox.enable()

	# Spawn projectile nếu có (kiếm khí, mũi tên)
	if _current_attack.spawn_projectile != null:
		_spawn_projectile(_current_attack)


func _deactivate_hitbox() -> void:
	if _hitbox != null:
		_hitbox.disable()


func _finish_attack() -> void:
	_deactivate_hitbox()
	_current_attack = null
	_atk_phase = &""
	_atk_frames_left = 0
	if is_on_floor():
		_change_state(Enums.PlayerState.IDLE_RUN)
	else:
		_change_state(Enums.PlayerState.JUMP_FALL)


func _cancel_attack() -> void:
	_deactivate_hitbox()
	_current_attack = null
	_atk_phase = &""
	_atk_frames_left = 0
	_charge_hold_time = 0.0


func _get_fixed_attack(slot: Enums.InputSlot) -> PlayerAttackData:
	if class_data == null:
		return null
	return class_data.get_attack(slot)


func _spawn_projectile(atk: PlayerAttackData) -> void:
	# Projectile được spawn tự do vào scene cha (không qua pool ở đây — pool dùng cho boss)
	var proj: Projectile = atk.spawn_projectile.instantiate() as Projectile
	if proj == null:
		return
	get_parent().add_child(proj)
	proj.global_position = global_position
	var speed: float = atk.projectile_speed if atk.projectile_speed > 0.0 else 10.0
	proj.velocity = aim_dir * speed
	proj.attacker_id = class_data.id
	proj.damage_multiplier = atk.damage_multiplier
	proj.break_power = atk.break_power
	proj.clears_projectiles = false
	proj.is_unblockable = false


# ---------------------------------------------------------------------------
# Signal handler
# ---------------------------------------------------------------------------
func _on_hit_received(hit: HitInfo) -> void:
	take_damage(hit)

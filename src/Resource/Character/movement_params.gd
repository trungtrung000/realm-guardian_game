## MovementParams — thông số di chuyển của Player.
## Dùng chung 1 bản cho cả 3 class; khác biệt qua ratio trong ClassData.
## Đơn vị: unit (1 unit = 32 px, Q-64 đã chốt).
## Nguồn: CD 6.1, SD 6.1, GDD 3.1–3.5

class_name MovementParams
extends Resource

# --- Chạy ---
## Tốc độ chạy tối đa (unit/s). [GDD 3.1]
@export var max_run_speed: float = 8.0
## Số frame để đạt tốc độ tối đa. [GDD 3.1]
@export var accel_frames: int = 2
## Số frame để dừng hoàn toàn. [GDD 3.1]
@export var decel_frames: int = 1

# --- Nhảy ---
## Độ cao nhảy tối đa (unit) — giữ nút. [GDD 3.1]
@export var jump_height_max: float = 3.5
## Độ cao nhảy tối thiểu (unit) — thả nút sớm. [GDD 3.1]
@export var jump_height_min: float = 1.5
## Hệ số gravity khi rơi xuống so với khi lên. [GDD 3.1]
@export var fall_gravity_multiplier: float = 1.5
## Tỉ lệ chiều cao nhảy kép so với nhảy thường. [GDD 3.5]
@export var double_jump_ratio: float = 0.7

# --- Dash ---
## Quãng đường Dash (unit). [GDD 3.5]
@export var dash_distance: float = 4.0
## Tổng số frame Dash. [GDD 3.5]
@export var dash_frames: int = 12
## Frame bắt đầu i-frame trong Dash. [GDD 3.5]
@export var dash_iframe_start: int = 2
## Frame kết thúc i-frame trong Dash. [GDD 3.5]; giới hạn tổng: TODO(Q-08)
@export var dash_iframe_end: int = 8
## Số frame i-frame cộng thêm cho Class 1 (dash_iframe_bonus_frames). [CD 6.1 ĐX]
@export var dash_iframe_bonus_frames: int = 4
## Cooldown Dash (giây). [GDD 3.5]
@export var dash_cooldown: float = 0.6
## Số lần Air Dash tối đa mỗi lần rời đất. [GDD 3.5]
@export var air_dash_count: int = 1

# --- Bám tường ---
## Tốc độ trượt tường (unit/s). [GDD 3.2]
@export var wall_slide_speed: float = 2.0
## Lực bật tường (unit): TODO(T-04) — số nào dọc, số nào ngang chưa chốt.
@export var wall_jump_impulse: Vector2 = Vector2.ZERO  # TODO(T-04)
## Số frame khoá điều khiển ngang sau wall jump. [GDD 3.2]
@export var wall_jump_lock_frames: int = 8

# --- Input buffer & timing ---
## Coyote time (frame) — vẫn nhảy được ngay sau rời mép. [SD 4.2]
@export var coyote_frames: int = 6
## Jump buffer (frame) — nhận input nhảy trước khi chạm đất. [SD 4.2]
@export var jump_buffer_frames: int = 6
## Input buffer chung (frame). [SD 4.2]
@export var input_buffer_frames: int = 8

# --- Trúng đòn ---
## Số frame bất tử sau khi trúng đòn. [GDD 3.3]
@export var hurt_invincibility_frames: int = 60
## Knockback khi trúng đòn (unit). [GDD 3.3]
@export var hurt_knockback: float = 2.0

# --- Quy đổi đơn vị ---
## 1 unit = 32 pixel (Q-64 đã chốt).
const UNIT_TO_PX: float = 32.0

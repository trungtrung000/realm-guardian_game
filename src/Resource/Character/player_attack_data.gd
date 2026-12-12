## PlayerAttackData — đặc tả một đòn của người chơi.
## Đơn vị thời gian: FRAME (R-24). Không dùng giây ở đây.
## Nguồn: CD 6.2, SD 7.2, GDD 6.5–6.7

class_name PlayerAttackData
extends Resource

@export_group("Identity")
## Id duy nhất của đòn (ví dụ &"sword_normal", &"sword_skill_f1"). [SD 7.2]
@export var id: StringName = &""
## Input slot đòn thuộc về. [SD 7.2]
@export var input_slot: Enums.InputSlot = Enums.InputSlot.NORMAL
## Form id đòn thuộc về — rỗng nếu là đòn cố định (không có Form). [SD 7.2]
@export var form_id: StringName = &""

@export_group("Frame Data")
## Số frame startup (trước khi active). [GDD 6.5–6.7]
@export var startup_frames: int = 0
## Số frame active (hitbox bật). [GDD 6.5–6.7]
@export var active_frames: int = 1
## Số frame recovery (sau khi active). [GDD 6.5–6.7]
@export var recovery_frames: int = 0

@export_group("Combat")
## Hệ số sát thương (nhân với Base Weapon ATK). [GDD 6.5–6.7]
@export var damage_multiplier: float = 1.0
## Điểm nạp Break Bar boss mỗi lần trúng. [GDD 6.5–6.7]
@export var break_power: int = 0
## Energy hồi khi trúng đòn. [GDD 4.6]
@export var energy_gain_on_hit: int = 0
## Chi phí Energy (Ultimate: 100; Heal: theo HealData). [GDD 4.6]
@export var energy_cost: int = 0
## Có xoá projectile thường không (không xoá loại unblockable). [GDD 6.5]
@export var clears_projectiles: bool = false
## Số frame bất tử trong đòn (Ultimate, Skill F1 Class 2...). TODO(Q-39)
@export var invincibility_frames: int = 0  # TODO(Q-39)

@export_group("Conditions")
## Có dùng được trên mặt đất không. [SD 7.2]
@export var allowed_on_ground: bool = true
## Có dùng được khi đang trên không không. [SD 7.2]
@export var allowed_in_air: bool = false
## Khoá di chuyển trong khi thực hiện đòn (Q-04 đã chốt: tuỳ từng đòn). [SD 7.2]
@export var move_lock: bool = false
## Hệ số tốc độ di chuyển trong khi đòn chạy (1.0 = bình thường). [SD 7.2]
@export var move_speed_multiplier: float = 1.0

@export_group("Pogo")
## Kiểu pogo của đòn này (thường khớp với pogo_type của class). [SD 7.5]
@export var pogo_type: Enums.PogoType = Enums.PogoType.NONE

@export_group("Movement")
## Lực đẩy (impulse) thêm vào trong đòn — lướt / lùi / nhảy (unit). [GDD 6]
@export var movement_impulse: Vector2 = Vector2.ZERO

@export_group("Hitbox")
## Shape của hitbox đòn (rộng hơn VFX ~10%, GDD 4.7). null = dùng shape mặc định.
@export var hitbox_shape: Shape2D = null
## Offset của hitbox so với gốc nhân vật (px).
@export var hitbox_offset: Vector2 = Vector2.ZERO

@export_group("Projectile")
## Scene projectile sinh ra khi đòn active (kiếm khí, mũi tên...).
@export var spawn_projectile: PackedScene = null
## Tốc độ projectile (unit/s). 0 = dùng mặc định trong Projectile.
@export var projectile_speed: float = 0.0
## Số lượng projectile sinh ra mỗi lần.
@export var projectile_count: int = 1

@export_group("Parry (Class 1 Skill F2)")
## Số frame cửa sổ parry. [GDD 6.5]; Q-42 cho shape.
@export var parry_window_frames: int = 0
## Shape vùng parry (null nếu không phải đòn parry). TODO(Q-42)
@export var parry_area_shape: Shape2D = null  # TODO(Q-42)

@export_group("Charge")
## Thông số scale Charge — chỉ dùng cho đòn Charge. null nếu không phải Charge.
@export var charge_scaling: ChargeScaling = null

@export_group("Skill Cooldown")
## Số sạc tối đa. 0 = không có cooldown (đòn thường). [SD 8.3]
@export var max_charges: int = 0
## Thời gian hồi mỗi sạc (giây). [SD 8.3]
@export var recharge_seconds: float = 0.0
## Hồi tuần tự (sạc 2 chỉ hồi sau sạc 1 đầy). [SD 8.3]
@export var recharge_sequential: bool = false

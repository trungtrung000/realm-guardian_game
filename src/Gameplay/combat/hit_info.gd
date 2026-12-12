## HitInfo — dữ liệu va chạm đòn, truyền từ Hitbox → Hurtbox → take_damage.
## RefCounted: tạo khi cần, GC tự dọn, không dùng pool.
## Nguồn: CD 9.2, SD 7.3

class_name HitInfo
extends RefCounted

## Node gây đòn (Hitbox hoặc Projectile).
var source: Node = null
## Id class / boss gây đòn (dùng để log / telemetry).
var attacker_id: StringName = &""

## Mức sát thương (dùng cho đòn boss → người chơi). [SD 7.3]
var damage_tier: Enums.DamageTier = Enums.DamageTier.LIGHT
## Hệ số sát thương (dùng cho đòn người chơi → boss, nhân với Base Weapon ATK).
var damage_multiplier: float = 1.0

## Điểm nạp Break Bar boss. [GDD 4.9]
var break_power: int = 0
## Energy hồi khi trúng (người chơi → boss). [GDD 4.6]
var energy_gain: int = 0

## Hướng và độ lớn knockback (unit). [GDD 3.3]
var knockback: Vector2 = Vector2.ZERO

## Có xoá projectile thường không. [GDD 6.5]
var clears_projectiles: bool = false
## Là đòn parry thành công hay không. [GDD 6.5]
var is_parry: bool = false

## Vị trí va chạm (world space, px) — dùng cho VFX / SFX.
var hit_position: Vector2 = Vector2.ZERO

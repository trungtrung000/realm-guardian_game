## DamagePipeline — 3 hàm static tính sát thương.
## Không có state; không autoload; gọi trực tiếp bằng DamagePipeline.compute_...()
## Nguồn: CD 9.5, SD 7.3, GDD 4.8

class_name DamagePipeline


## Tỉ lệ HP gốc theo DamageTier (SD 7.3).
const TIER_RATIO: Array[float] = [0.08, 0.15, 0.25, 0.40]

## Trần bonus sát thương tổng. [GDD 7.5]
const BONUS_CAP: float = 1.5   ## +150%

## Trần giảm sát thương từ DEF. [GDD 4.8]
const DEF_REDUCTION_CAP: float = 0.6  ## 60%


## Tính sát thương người chơi gây cho boss.
## base_weapon_atk : ATK gốc của vũ khí
## attack           : PlayerAttackData của đòn
## bonus_pct        : tổng % bonus từ trang bị/charm [0.0–1.5]
## weakness         : hệ số điểm yếu boss (1.0 = bình thường); T-14 TODO
## boss_reduction   : damage_reduction của boss [0.0–0.7]
## stagger_mult     : hệ số tăng khi boss Stagger; Q-11 TODO (truyền 1.0 tạm thời)
static func compute_player_damage(
		base_weapon_atk: int,
		attack: PlayerAttackData,
		bonus_pct: float,
		weakness: float,
		boss_damage_reduction: float,
		stagger_multiplier: float) -> int:

	var bonus: float = minf(bonus_pct, BONUS_CAP)
	var raw: float = float(base_weapon_atk) \
		* attack.damage_multiplier \
		* (1.0 + bonus) \
		* weakness \
		* (1.0 - clampf(boss_damage_reduction, 0.0, 1.0)) \
		* stagger_multiplier
	return maxi(1, roundi(raw))


## Tính sát thương boss gây cho người chơi.
## damage_tier    : DamageTier của đòn boss
## max_hp         : HP tối đa người chơi (sau khi áp max_hp_ratio)
## def_reduction  : % giảm sát thương từ DEF; công thức DEF → %: TODO(T-13)
static func compute_player_received(
		damage_tier: Enums.DamageTier,
		max_hp: int,
		def_reduction: float) -> int:

	var ratio: float = TIER_RATIO[damage_tier]
	var reduction: float = clampf(def_reduction, 0.0, DEF_REDUCTION_CAP)
	var raw: float = float(max_hp) * ratio * (1.0 - reduction)
	return maxi(1, roundi(raw))


## Tính lượng nạp Break Bar.
## break_power      : break_power của đòn
## break_bonus_pct  : % bonus Break từ trang bị/charm [0.0–1.0]; Q-11 trần TODO
## efficiency       : hiệu suất nạp (1.0 bình thường; 0.2 khi boss Stagger) [SD 9.1]
static func compute_break_gain(
		break_power: int,
		break_bonus_pct: float,
		efficiency: float) -> float:

	return float(break_power) * (1.0 + clampf(break_bonus_pct, 0.0, 1.0)) * efficiency

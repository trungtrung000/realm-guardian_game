# Realm Guardian — Class Design (DỰ THẢO)

> **Trạng thái: DỰ THẢO `[ĐX]`** — file này do agent soạn thay cho `Realm_Guardian_Class_Design.docx` (chưa có). Người dùng duyệt từng mục; mục nào được xác nhận coi như `[BẠN]` (chốt, mã T-20). Mục nào người dùng đổi thì sửa file này.
> Nguồn: SD = `Realm_Guardian_System_Design.docx`, GDD = `Boss_Rush_GDD_Template.docx`. Số liệu GDD trong `[ ]` là bản nháp, chỉ dùng khi GDD ghi "dùng mặc định GDD".
> Nhãn: `[ĐX]` = đề xuất của agent, chờ T-20; `[?]` = chưa chốt, không có giá trị; `[GDD]`/`[SD]`/`[BẠN]` = đã chốt.

## 5. Enums (`enums.gd`, `class_name Enums`, không autoload)

`Enums` là class tĩnh chứa toàn bộ enum dùng chung. Mọi enum lưu JSON bằng tên (R-30).

| Enum | Giá trị | Nguồn |
|---|---|---|
| `PlayerState` | `IDLE_RUN`, `JUMP_FALL`, `DOUBLE_JUMP`, `DASH`, `WALL`, `ATTACK`, `CHARGE_HOLD`, `SKILL`, `ULTIMATE`, `HEAL`, `HURT`, `DEAD` | SD 5.2 [ĐX gộp IDLE/RUN và JUMP/FALL; ATTACK phủ Normal, Mid-air, Charge release] |
| `InputSlot` | `NORMAL`, `CHARGE`, `MID_AIR`, `SKILL`, `ULTIMATE`, `HEAL` | SD 7.2 |
| `PogoType` | `NONE`, `STRAIGHT`, `DIAGONAL`, `KICKUP` | SD 7.5; `KICKUP` = bật lên của Class 3 Skill F1 [ĐX] |
| `HealType` | `FOCUS`, `INSTANT` | GDD 6.1 |
| `DamageTier` | `LIGHT`, `MEDIUM`, `HEAVY`, `CRITICAL` (8/15/25/40 % HP gốc) | SD 7.3 |
| `BreakState` | `NORMAL`, `STAGGERED`, `IMMUNE` | SD 9.2 |
| `BehaviorSlot` | `OPENER`, `CORE`, `SIGNATURE`, `OPENING` | SD 10.2 |
| `DistanceBand` | `CLOSE`, `MID`, `FAR` | SD 10.2 (ngưỡng: Q-16) |
| `Realm` | `ELEMENT`, `CHAOS`, `CYBER`, `VOID` | SD 10.4 |
| `WeaponType` | `SWORD`, `SPEAR`, `CROSSBOW` | GDD 6.1 |
| `EquipmentSlot` | `WEAPON`, `HEAD`, `BODY`, `HANDS`, `LEGS`, `CHARM` | SD 13.1 |
| `MaterialRarity` | `COMMON`, `UNCOMMON`, `RARE` | SD 13.1 [ĐX số mức] |
| `BestiaryLevel` | `UNMET`, `ENCOUNTERED`, `SEEN_MOVES`, `DEFEATED` | SD 14.2 |
| `QuestStatus` | `LOCKED`, `AVAILABLE`, `IN_PROGRESS`, `COMPLETED`, `FAILED` | SD 14.3 [ĐX] |

## 6. Resource dữ liệu người chơi

### 6.1 MovementParams (`movement_params.gd`) — SD 6.1, đơn vị unit (1 unit = 16 px, Q-64 đã chốt)

| Trường | Kiểu | Giá trị | Nguồn |
|---|---|---|---|
| `max_run_speed` | `float` | `[8.0]` u/s | GDD 3.1 |
| `accel_frames` / `decel_frames` | `int` | `[2]` / `[1]` | GDD 3.1 |
| `jump_height_max` / `jump_height_min` | `float` | `[3.5]` / `[1.5]` u | GDD 3.1 |
| `fall_gravity_multiplier` | `float` | `[1.5]` | GDD 3.1 |
| `double_jump_ratio` | `float` | `[0.7]` | GDD 3.5 |
| `dash_distance` | `float` | `[4.0]` u | GDD 3.5 |
| `dash_frames` | `int` | `[12]` | GDD 3.5 |
| `dash_iframe_start` / `dash_iframe_end` | `int` | `[2]` / `[8]` | GDD 3.5; giới hạn tổng: Q-08 `[?]` |
| `dash_cooldown` | `float` | `[0.6]` s | GDD 3.5 |
| `air_dash_count` | `int` | `[1]` | GDD 3.5 |
| `wall_slide_speed` | `float` | `[2.0]` u/s | GDD 3.2 |
| `wall_jump_impulse` | `Vector2` | `[5 / 3]` u — số nào dọc/ngang: T-04 `[?]` | GDD 3.2 |
| `wall_jump_lock_frames` | `int` | `[8]` | GDD 3.2 |
| `coyote_frames` | `int` | `[6]` | SD 4.2 |
| `jump_buffer_frames` | `int` | `[6]` | SD 4.2 |
| `input_buffer_frames` | `int` | `[8]` | SD 4.2 |
| `hurt_invincibility_frames` | `int` | `[60]` | GDD 3.3 |
| `hurt_knockback` | `float` | `[2.0]` u | GDD 3.3 |
| `unit_to_px` | `float` | `32.0` (đã chốt Q-64) | — |

### 6.1b InputProfile (`input_profile.gd`) — SD 12.1

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `switchable_inputs: Array[InputSlot]` | 2–3 phần tử | Class 1 `[SKILL, ULTIMATE]`, Class 2 `[CHARGE, SKILL]`, Class 3 `[NORMAL, SKILL]` (GDD 6.2) |
| `lost_input: InputSlot` | đúng 1 | Class 1 `[?]` — thực tế Class 1 khuyết **movement** (Nhảy kép), không khuyết input chiến đấu; dùng cờ movement trong `ClassData`, `lost_input` chỉ dùng cho Charge của Class 3 `[ĐX]` |
| `pogo_type: PogoType` | | Class 1 `STRAIGHT`, 2 `DIAGONAL`, 3 `NONE` |

### 6.1c PassiveData (`passive_data.gd`) — GDD 6.5–6.7

| Trường | Kiểu | Nguồn |
|---|---|---|
| `id: StringName` | | |
| `energy_gain_on_perfect_dodge: int` | Class 1 Shadow Step: `[15]` (định nghĩa perfect dodge: T-02 `[?]`) | GDD 6.5 |
| `spear_tip_max_distance: float` | Class 2 Đầu Thương: `[?]` T-03 | GDD 6.6 |
| `break_power_tip_bonus: float` | Class 2: `[1.5]` (+50%) | GDD 6.6 |

### 6.1d HealData (`heal_data.gd`) — GDD 6.5–6.7

| Trường | Kiểu | Class 1 | Class 2 | Class 3 |
|---|---|---|---|---|
| `heal_type: HealType` | | `FOCUS` | `FOCUS` | `INSTANT` |
| `channel_seconds: float` | | `[1.2]` | `[1.0]` | `[0.3]` |
| `hp_restored: int` | | `[25]` | `[20]` | `[10]` |
| `energy_cost: int` | | `[40]` | `[35]` | `[25]` |
| `usable_in_air: bool` | | `false` | `false` | `true` |

### 6.1e ChargeScaling (`charge_scaling.gd`, resource nhúng trong `PlayerAttackData`) — SD 7.2, GDD 6.5–6.6

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `min_hold_seconds: float` | dưới ngưỡng → Normal Attack | Class 1 `[1.0]`, Class 2 F1 `[2.0]`, Class 2 F2 `[1.0]` |
| `max_hold_seconds: float` | trần scale | Class 1 `[2.0]` |
| `scaling_curve: Curve` | tỉ lệ sát thương / quãng đường theo thời gian giữ | công thức: Q-56 `[?]`, mặc định [ĐX] tuyến tính |
| `milestones: Array[float]` | Class 2 F2: `[1.0, 2.0, 3.0]` → 1/2/3 vòng | GDD 6.6 |

### 6.2 PlayerAttackData (`player_attack_data.gd`) — SD 7.2 (đơn vị: **frame**)

| Trường | Kiểu | Nguồn |
|---|---|---|
| `id: StringName` | | |
| `input_slot: Enums.InputSlot` | | SD 7.2 |
| `form_id: StringName` | rỗng = đòn cố định | SD 7.2 |
| `startup_frames / active_frames / recovery_frames: int` | | GDD 6.5–6.7 |
| `damage_multiplier: float` | | GDD 6.5–6.7 |
| `break_power: int` | | GDD 6.5–6.7 |
| `energy_gain_on_hit: int` | | GDD 6.5–6.7 |
| `energy_cost: int` | Ultimate `100` | GDD 4.6 |
| `allowed_on_ground / allowed_in_air: bool` | | SD 7.2 |
| `clears_projectiles: bool` | không xoá loại unblockable | GDD 6.5 |
| `pogo_type: Enums.PogoType` | | SD 7.5 |
| `invincibility_frames: int` | Q-39 `[?]` (trừ Class 2 Ultimate: "giai đoạn đầu" `[ĐX: 12 frame đầu]`) | GDD 6.6 |
| `move_lock: bool`, `move_speed_multiplier: float` | Q-04 đã chốt: tuỳ từng đòn | SD 7.2 |
| `charge_scaling: ChargeScaling` | chỉ đòn Charge | 6.1e |
| `movement_impulse: Vector2` | lướt / lùi / nhảy của đòn (unit) | GDD 6 |
| `hitbox_shape: Shape2D`, `hitbox_offset: Vector2` | rộng hơn VFX ~10% | GDD 4.7 |
| `spawn_projectile: PackedScene` + `projectile_params` | kiếm khí, mũi tên | GDD 6 |
| `parry_window_frames: int` | Class 1 Skill F2: `[12]` | GDD 6.5 |
| `parry_area_shape: Shape2D` | Q-42 `[?]` | — |
| `cooldown_data: SkillCooldownData` (nhúng: `max_charges`, `recharge_seconds`, `recharge_sequential`) | SD 8.3 | GDD 6.5–6.7 |

### 6.3 FormData (`form_data.gd`) — SD 12.1

| Trường | Kiểu |
|---|---|
| `id: StringName` (`"skill_f1"`, `"skill_f2"`...) |
| `input_slot: Enums.InputSlot` |
| `attacks: Array[PlayerAttackData]` (đòn của Form này) |

Cả 2 Form mở sẵn từ đầu (GDD 5).

### 6.4 ClassData (`class_data.gd`) — SD 12.1 + GDD 6.1

| Trường | Kiểu | Nguồn |
|---|---|---|
| `id: StringName` (`&"sword"`, `&"spear"`, `&"archer"`) | | |
| `weapon_type: Enums.WeaponType` | | |
| `max_hp_ratio: float` | 1.0 / 1.0 / 0.7 (Class 3 đã chốt) | GDD 6.7 |
| `run_speed_ratio: float` | `[1.0]` / `[1.1]` / `[1.05]` | SD 6.1 |
| `def_ratio: float` | `[1.0]` / `[0.9]` / `[1.0]` | GDD 6.6 |
| `has_dash: bool` (kéo theo Air Dash) | true / false / true | GDD 6.1 |
| `has_double_jump: bool` | false / true / true | GDD 6.1 |
| `has_wall_cling: bool` | true / true / true | GDD 6.1 |
| `heal_data: HealData` | | 6.1d |
| `passive_data: PassiveData` (Class 3: `null`) | | 6.1c |
| `input_profile: InputProfile` | | 6.1b |
| `movement: MovementParams` (dùng chung 1 bản, khác biệt qua các ratio) | | 6.1 |
| `fixed_attacks: Array[PlayerAttackData]` | đòn cố định (Normal, Charge không Form, Mid-air) | GDD 6.5 |
| `forms: Array[FormData]` | Skill, Ultimate (Class 1, 2); Normal, Skill (Class 3) | GDD 6.2 |
| `sprite_frames: SpriteFrames` | R-34, tên animation chuẩn | CD 12.1 |

Hàm:
- `get_attack(slot: InputSlot, form_id := &"") -> PlayerAttackData` — tra đòn theo slot + Form đang chọn.
- `get_forms_for(slot: InputSlot) -> Array[FormData]`.
- `validate() -> PackedStringArray` — kiểm tra: đúng 1 input khuyết theo ma trận GDD 6.2; mọi `fixed_attacks` có slot đúng; đòn Charge của class có Charge phải có `charge_scaling`; mọi đòn có `active_frames > 0`; id duy nhất.

## 7. Resource trang bị (M2) — SD 13.1

- `EquipmentData`: `id`, `display_name`, `slot: EquipmentSlot`, `tier: int`, `set_id: StringName`, `upgrade: UpgradeData` (nhúng).
- `WeaponData extends EquipmentData`: `atk: int` (Base Weapon `[10–500]` GDD 4.8); `SwordData`, `SpearData` trống thêm; `ArcherData` thêm `max_ammo: int`, `recharge_seconds_per_arrow: float` `[0.8]` (GDD 6.7).
- `ArmorData extends EquipmentData`: `def: int`, `bonus: BonusEntry`.
- `CharmData extends EquipmentData`: `bonuses: Array[BonusEntry]` (Energy Regen, Break Bonus...).
- `BonusEntry`: `stat: StringName`, `value: float`, `is_percent: bool`. Trần bonus tổng `[+150%]`, Break Bonus `[+100%]` (GDD 7.5).
- `UpgradeData` (nhúng, cấp 1–10): `levels: Array[UpgradeLevel]` (`gold_cost: int`, `material_costs: Dictionary`, `stat_gains: Array[BonusEntry]`). Quy ước cấp: T-11 `[?]`. Vật phẩm nâng cấp giáp: Q-24 `[?]`.
- `SetBonusData`: `id`, `two_piece: Array[BonusEntry]`, `four_piece: Array[BonusEntry]`. Bộ nào có set, vũ khí / charm có tính: Q-26 `[?]`.
- `MaterialData`: `id`, `rarity`, `source_boss_id`.
- `RecipeData`: `result_id: StringName`, `materials: Dictionary` (id → số), `gold_cost: int`.

## 8. Resource boss và quest

### 8.1 BossData (`boss_data.gd`) — SD 10.1, 10.4 (đơn vị: **giây**)

| Trường | Kiểu | Nguồn |
|---|---|---|
| `id / display_name` | `StringName / String` | P-03 `[ĐX: dùng "boss_1".."boss_4"]` |
| `realm: Enums.Realm` | 1 `ELEMENT`, 2 `CHAOS`, 3 `CYBER`, 4 `VOID` | SD 10.4 |
| `arena_scene: PackedScene` | | SD 10.1 |
| `max_hp: int` | số GDD boss sheet | |
| `damage_reduction: float` | `[0–0.7]` | GDD 4.8 |
| `weakness_multiplier: float` + điều kiện áp dụng | T-14 `[?]` | |
| `break_config: BreakBarConfig` | 8.2 | |
| `behavior: BehaviorFrame` | 8.3 | |
| `skills: Array[BossSkillData]` (tham chiếu, dùng chung giữa boss) | | SD 10.3 |
| `drops: Array[MaterialData]` (3–4 loại; số lượng, xác suất: T-10 `[?]`) | | GDD 7.3 |
| `bestiary: BestiaryEntryData` | 8.5 | |
| `is_flying: bool` (Boss 3 `true`) | | SD 10.1 |

### 8.2 BreakBarConfig (`break_bar_config.gd`) — SD 9

| Trường | Giá trị | Nguồn |
|---|---|---|
| `enabled: bool` | Boss 2 `false` | SD 10.4 |
| `max_value: float` | theo boss (GDD boss sheet) | |
| `stagger_seconds: float` | `[3.0]` | GDD 8.3 |
| `stagger_extension_seconds: float` | `[+1.0]`; trần tổng 4s hay 5s: T-16 `[?]` | GDD 8.3 |
| `recharge_efficiency_during_stagger: float` | `0.2` | GDD 8.3 |
| `stagger_damage_multiplier: float` | Q-11 `[?]` | |
| `immunity_seconds: float` | `[5.0]` | GDD 8.3 |
| `decay_per_second: float`, `decay_delay_seconds: float` | Q-11 `[?]` | |

### 8.3 BehaviorFrame (`behavior_frame.gd`) — SD 10.2

| Trường | Kiểu | Nguồn |
|---|---|---|
| `cycle: Array[SlotEntry]` | thứ tự slot: Opener → Core → Core → Signature → Opening | SD 10.2 |
| `distance_bands: Vector3` (ngưỡng gần/trung/xa, unit) | Q-16 `[?]` | |
| `max_repeat_same_skill: int` | `[2]` | GDD 8.4 |
| `no_heavy_back_to_back: bool` | `true` | GDD 8.4 |
| `opening_seconds: float` | `[2.0]` | GDD 8.4 |
| `signature_every_cycles: int` | T-08 `[?]` | |
| `idle_weight_boost_after_seconds: float` | đứng yên > `[4s]` tăng trọng số đòn xa; mức tăng: T-09 `[?]` | GDD 8.4 |

`SlotEntry`: `slot: BehaviorSlot`, `pool: Array[BossSkillData]` (mỗi món kèm trọng số theo `DistanceBand`: `weights: Dictionary`), `repeats_allowed: bool`.

### 8.4 BossSkillData (`boss_skill_data.gd`) — SD 10.3 (đơn vị: **giây**)

| Trường | Kiểu | Nguồn |
|---|---|---|
| `id: StringName` | | |
| `telegraph_seconds / active_seconds / recovery_seconds: float` | | SD 10.3 |
| `damage_tier: Enums.DamageTier` | | SD 7.3 |
| `slot: Enums.BehaviorSlot` | đòn mặc định ở slot nào | SD 10.3 |
| `has_armor: bool` (chưa boss nào dùng) | | SD 10.3 |
| `is_heavy: bool` (mức Nặng / Chí mạng) | | GDD 8.4 |
| `projectile_scene: PackedScene` + `projectile_count: int` | đạn, vật thể; dùng chung giữa boss | R-22 |
| `vfx_telegraph / vfx_active: PackedScene` | Q-18 `[?]` | |
| `movement_script: StringName` (chọn kiểu di chuyển trong skill: `rush`, `jump_slam`, `teleport`, `none`) | vị trí do code tính (R-33) | CD 10.3 |
| `objects: Array[Dictionary]` (loại: `falling_rock` / `shockwave`, số lượng, vị trí) | T-15 `[?]` cho Boss 1 | |

### 8.5 MinionData / BestiaryEntryData

- `MinionData`: `hp` (Q-19 `[?]`), `resummon_cooldown` (Q-19 `[?]`), `damage_tier`, `move_speed`.
- `BestiaryEntryData` (nhúng trong BossData): 4 mức mở khoá theo SD 14.2: `unmet_text`, `encountered_text`, `move_list: Array[StringName]`, `defeated_text` (nguyên liệu rơi, gợi ý Form).

### 8.6 QuestData / QuestCondition — SD 14.3

- `QuestData`: `id`, `boss_id`, `time_limit_seconds` (Q-54 `[?]`), `entry_fee_gold` (Q-55 `[?]`), `completion_gold` (Q-55 `[?]`), `conditions: Array[QuestCondition]`.
- `QuestCondition`: `type: StringName` (`"kill_boss"`, `"kill_all_minions"` — Boss 2), `target_id`. Điều kiện khác: Q-51 `[?]`.

## 9. Combat runtime

### 9.1 Player (`player.gd`, `CharacterBody2D`) — SD 5, 6, GDD 6

Node tree [ĐX]:

```
Player (CharacterBody2D, layer PlayerBody)
├─ CollisionShape2D
├─ Sprite2D (đổi theo class)
├─ AnimationPlayer (tên animation: idle, run, jump, dash, "{input_slot}_{form_id}")
├─ Hurtbox (Area2D, layer PlayerHurtbox, mask EnemyHitbox|EnemyProjectile)
├─ AttackRoot
│   ├─ Hitbox (Area2D, layer PlayerHitbox, mask EnemyHurtbox)
│   └─ ArrowAmmo (Node, chỉ Class 3)
└─ DebugOverlay (chỉ bật khi debug)
```

Trường chính: `class_data: ClassData`, `selected_forms: Dictionary[InputSlot, StringName]`, `state: Enums.PlayerState`, `hp: int`, `energy: int` (max 100), `aim_direction: Vector2` (8 hướng).

Hàm chính: `_physics_process(delta)` (match state); `take_damage(hit: HitInfo) -> void` (qua `DamagePipeline`, hit-stun, i-frame 60f); `start_attack(slot: InputSlot) -> void`; `try_pogo(area) -> void`; `heal() -> void`; `apply_form(slot, form_id) -> void` (debug tool, P-02).

Reset Air Dash / Nhảy kép khi: chạm đất, pogo trúng, bám tường; wall jump reset cả hai (GDD 3.4). Input khuyết theo `ClassData` (R-21, không rẽ nhánh theo class).

### 9.2 HitInfo (`hit_info.gd`, `RefCounted`)

`source: Node`, `attacker_id: StringName`, `damage_tier: Enums.DamageTier`, `damage_multiplier: float`, `break_power: int`, `energy_gain: int`, `knockback: Vector2`, `clears_projectiles: bool`, `is_parry: bool`, `hit_position: Vector2`.

### 9.3 Hurtbox / Hitbox (`Area2D`)

- `Hurtbox`: nhận `area_entered` từ EnemyHitbox/EnemyProjectile, tạo `HitInfo`, phát signal `hit_received(hit: HitInfo)` (dùng signal trực tiếp trong scene, R-19); chống trúng lặp trong 1 lần bật hitbox: T-05 `[ĐX: mỗi lần active mỗi hurtbox chỉ trúng 1 lần]`.
- `Hitbox`: bật/tắt bằng `set_deferred("monitoring", ...)` chỉ trong frame active (R-32); danh sách hurtbox đã trúng reset mỗi lần bật.

### 9.4 SkillCooldown (`skill_cooldown.gd`) — SD 8.3

`charges: int`, `max_charges: int`, `recharge_seconds: float`, `recharge_sequential: bool`; `start()` tính từ lúc **bấm** (GDD 6.5); `try_use() -> bool`, `tick(delta)`. Skill không tốn Energy.

### 9.5 DamagePipeline (`damage_pipeline.gd`, static) — SD 7.3, 3 hàm

1. `static compute_player_damage(base_weapon_atk: int, attack: PlayerAttackData, bonus_pct: float, weakness: float, boss_damage_reduction: float, stagger_multiplier: float) -> int`
   `= base × attack.damage_multiplier × (1 + bonus_pct) [trần 1.5] × weakness × (1 − boss_reduction) × stagger_multiplier`
2. `static compute_player_received(damage_tier: Enums.DamageTier, max_hp: int, def_reduction: float) -> int`
   `= %tier × max_hp × (1 − def_reduction) [trần 0.6]`; công thức DEF → %: T-13 `[?]`, tạm truyền tham số.
3. `static compute_break_gain(break_power: int, break_bonus_pct: float, efficiency: float) -> float` (chỉ khi trúng boss).

### 9.6 Projectile / ProjectilePool

- `Projectile (Area2D, layer PlayerProjectile hoặc EnemyProjectile)`: `velocity`, `lifetime`, `is_homing`, `is_unblockable` (màu đỏ), `pierce`. Bị xoá bởi đòn `clears_projectiles` khi `is_unblockable == false`.
- `ProjectilePool (Node)`: `acquire(scene) -> Projectile`, `release(p)`. Chỉ dùng cho projectile; `FallingRock`, `Shockwave` không qua pool (R-23).

### 9.7 ArrowAmmo (`arrow_ammo.gd`, chỉ Class 3) — GDD 6.7

`current: int`, `max_ammo` (theo nỏ), `recharge_seconds_per_arrow` (hồi tuần tự); Normal bắn **hết** sạc hiện có; sạc 0 không bắn được; giữ attack tự bắn lặp mỗi mũi vừa hồi. HUD: Q-35.

## 10. Boss runtime

### 10.1 Boss (`boss.gd`, `CharacterBody2D`) — SD 10, R-20/R-33

Node tree [ĐX]:

```
Boss (CharacterBody2D, layer EnemyHurtbox body; motion_mode FLOATING nếu bay)
├─ CollisionShape2D
├─ Sprite2D + AnimationPlayer
├─ Hurtbox (Area2D)
├─ HitboxRoot (các Hitbox EnemyHitbox)
├─ BossStateMachine (Node)
│   ├─ IdleState, OpeningState, StaggerState, DeadState (BossState)
│   └─ <BossSkill nodes> (mỗi skill 1 node state)
├─ BehaviorRunner (Node)
├─ BreakBar (Node)
├─ MinionSpawner (Node, Boss 2)
└─ FollowAtDistance (Node, Boss 3)
```

Trong state do animation lái: `velocity = Vector2.ZERO`, không `move_and_slide()`. Vị trí phụ thuộc người chơi (Húc, Bổ nhào, Lướt, Dịch chuyển) do code tính từ `movement_script` của `BossSkillData`. Boss có chặn người chơi: T-07 `[?]`; bị đánh khi ẩn: T-06 `[?]`.

### 10.2 BossStateMachine / BossState

`change_state(id: StringName)`, `current: BossState`. `BossState`: `enter()`, `physics_step() -> StringName` (trả state kế), `exit()`. `BossSkill extends BossState`: đọc `BossSkillData`, quản lý telegraph → active (bật Hitbox, spawn projectile/objects) → recovery, có `armor` không bị Stagger ngắt.

### 10.3 Các skill node (mỗi cái 1 script dùng chung cho mọi boss, khác biệt qua `BossSkillData`, R-22)

`melee_strike_skill.gd`, `rush_skill.gd` (Boss 1, tái dùng Boss 2), `jump_slam_skill.gd`, `shockwave_skill.gd`, `summon_skill.gd`, `shoot_aimed_skill.gd` (Boss 3, tái dùng Boss 4), `dash_across_skill.gd`, `dive_skill.gd`, `homing_volley_skill.gd`, `teleport_dive_skill.gd` (dịch chuyển nằm trong skill, không có `TeleportModule`, R-25), `falling_rocks_skill.gd`.

### 10.4 BehaviorRunner / WeightedPicker

- `BehaviorRunner`: chạy chu kỳ slot theo `BehaviorFrame`; chọn đòn trong pool theo trọng số của khoảng cách hiện tại (band theo Q-16 `[?]`); lọc ứng viên (không lặp > 2 lần, không 2 đòn nặng liền); **bộ lọc loại hết ứng viên: T-09 `[?]`, tạm [ĐX] bỏ lọc "không lặp"**; đứng yên `[4s]` tăng trọng số đòn xa (mức: T-09 `[?]`); seed cố định để debug.
- `WeightedPicker`: `pick(items: Array, weights: Array[float], rng: RandomNumberGenerator) -> Variant`.

### 10.5 BreakBar (`break_bar.gd`) — SD 9.1

State `NORMAL/STAGGERED/IMMUNE`; `add(value, efficiency)`, `tick(delta)` (decay), signal `stagger_started`, `stagger_ended`, `progress_changed(ratio)` cho VFX. Thanh đầy → Stagger `[3s]`, ngắt mọi đòn kể cả armor; nạp 20% lúc Stagger; đầy lần nữa kéo dài `[+1s]` (trần T-16 `[?]`); sau Stagger thanh bị khoá `[5s]`; giữ phần đã nạp. Đánh minion không nạp.

### 10.6 FallingRock / Shockwave (`Area2D`, KHÔNG phải Projectile — R-23)

- `FallingRock`: rơi thẳng, chạm đất thì `[?]` tồn tại hay vỡ (T-15); số lượng / vị trí (T-15).
- `Shockwave`: lan ngang mặt đất, né bằng nhảy / Dash; không bị đòn xoá projectile xoá; không đỡ được bằng parry.

### 10.7 Arena (`arena.gd`)

Spawn player + boss theo `BossData.arena_scene`; chuyển scene trực tiếp Hub ↔ Arena (SD 18). Arena Boss 4: platform biến mất / xuất hiện (thông số: Q-20 `[?]`). Mọi arena chơi được với class khuyết Dash / Nhảy kép / Bám tường (R-35).

## 11. Lớp toàn game

### 11.1 EventBus (`event_bus.gd`, autoload 1) — SD 3.3, chỉ signal

`boss_defeated(boss_id: StringName)`; `quest_started(quest_id: StringName)`; `quest_completed(quest_id: StringName)`; `quest_failed(quest_id: StringName)`; `player_died()`; `loot_granted(drops: Dictionary)`; `loadout_changed(weapon_type: int)`; `equipment_changed(item_id: StringName)`; `gold_changed(new_gold: int)`; `material_count_changed(material_id: StringName, new_count: int)` [ĐX]; `bestiary_updated(boss_id: StringName, level: int)` [ĐX]; `save_completed()` [ĐX].

### 11.2 GameState (`game_state.gd`, autoload 2)

`gold: int`; `materials: Dictionary` (id → count); `owned_equipment: Array[StringName]`; `loadouts: Array[WeaponLoadout]` (3, theo loại vũ khí); `bestiary_levels: Dictionary`; `unlocked_bosses: Array[StringName]`; `active_quest_id: StringName`. Gọi `SaveSystem.save()` khi nhận sự kiện hoàn thành quest. Loadout khởi đầu: T-19 `[?]`.

### 11.3 WeaponLoadout / DataIndex

- `WeaponLoadout (RefCounted)`: `weapon_type`, `form_choices: Dictionary` (InputSlot → form_id), `armor: Array[StringName]` (4 ô, id), `charm_id: StringName`; `is_valid() -> bool` (món đã sở hữu, đúng slot).

**Màn Rương / Loadout kết hợp (M1-05)** — 3 khu vực:
1. **Nguyên liệu**: hiện toàn bộ `GameState.materials` (id → số lượng).
2. **Trang bị**: danh sách vũ khí / giáp / charm đang sở hữu (`GameState.owned_equipment`); chọn để trang bị vào ô tương ứng của loadout hiện tại.
3. **Chọn vũ khí → Form**: khi chọn vũ khí, hiện bảng Form theo `InputProfile.switchable_inputs` của loại vũ khí đó; chọn Form ghi vào `WeaponLoadout.form_choices`.

Khoá toàn bộ khi đang trong arena. Đổi loại vũ khí = nạp loadout đã lưu của loại đó. Đường vào từ Hub: T-17 `[?]`.
- `DataIndex (Resource, data_index.gd)`: `register: Dictionary` liệt kê **tay** mọi id → path `.tres`; `get(id: StringName) -> Resource`; `get_by_type(type: Script) -> Array`. Không quét thư mục (R-26).

### 11.4 SaveSystem (`save_system.gd`, autoload 3) — schema JSON

```json
{ "version": 1, "gold": 0, "materials": {"mat_x": 3},
  "owned_equipment": ["sword_1"], "loadouts": [ {...} x3 ],
  "bestiary_levels": {"boss_1": "DEFEATED"}, "unlocked_bosses": ["boss_1"],
  "daily_purchase": {"date": "2025-01-01", "bought": 0} }
```

Ghi an toàn: `save.json.tmp` → rename (R-31). Enum lưu bằng tên (R-30). Khác version: Q-65 `[?]`. Auto-save sau mỗi quest hoàn thành.

### 11.5 QuestManager (M2, `RefCounted`) — SD 14.3

`start(quest)`, trừ phí từ lần thứ hai (lần đầu miễn, Q-48); điều kiện hoàn thành: hết giờ? / chết (fail); Boss 2 phải diệt cả boss lẫn minion (Q-58 `[?]` hành vi minion khi boss chết); phát `quest_completed` / `quest_failed`.

### 11.6 LootService / CraftingService (M2) — SD 13

- `LootService`: trao nguyên liệu + Vàng khi `quest_completed` (số lượng, xác suất: T-10 `[?]`; thưởng lần đầu / làm lại: Q-27 `[?]`).
- `CraftingService`: `craft(recipe)`, `upgrade(item, level)`, `buy_material(id)` (giới hạn 3–5/ngày thực; loại, giá, đếm: Q-23 `[?]`); phát `equipment_changed`.

## 12. Scene & Debug

### 12.1 Player.tscn dùng chung 3 class

Đổi `Sprite2D.texture` / `SpriteFrames` theo `ClassData.sprite_frames`; 1 scene, 1 script (R-21). Animation: `idle`, `run`, `jump`, `dash`, đòn theo `"{input_slot}_{form_id}"` (R-34). Hub dùng lại với `combat_enabled = false` (T-17 `[?]` movement trong Hub).

### 12.3 DebugOverlay — SD 17.1

Hiện: hitbox/hurtbox, frame data đòn, state, Break Bar boss, seed; damage number chỉ khi debug bật (GDD 13.3). Công cụ chọn Form (P-02 đã chốt): chọn `InputSlot → form_id` trước khi vào arena.

## 13. Câu hỏi mở

Bảng T-01 → T-20 và Q-08 → Q-65 giữ nguyên như `implementation_plan.md` Mục 7. Mã mới phát sinh từ dự thảo này: không có (mọi điểm mơ hồ đều quy về mã có sẵn).

---

**Ghi chú biên soạn [ĐX]:** mọi cấu trúc trường / hàm / cây node trong file này là đề xuất của agent suy ra từ SD + GDD, chưa được người dùng xác nhận (T-20). Số liệu không có `[ ]` và không ghi "đã chốt" là `[?]` — khi code sẽ để `# TODO(mã)` hoặc `null`.

## EventBus — autoload 1 (đăng ký trước GameState, SaveSystem).
## Chỉ chứa signal; không chứa logic; không chứa state.
## Dùng cho sự kiện toàn game (sống qua đổi scene hoặc nhiều hệ thống cùng nghe).
## Trong cùng một scene dùng signal trực tiếp, không dùng EventBus (R-19).
## Nguồn: CD 11.1, SD 3.3

extends Node


# --- Quest & Boss ---

## Phát khi boss hạ được (HP về 0). Arena và Boss phát; Tiến trình / Loot / Bestiary / Save nghe.
signal boss_defeated(boss_id: StringName)

## Phát khi quest bắt đầu (người chơi vào arena). Hub / QuestManager phát.
signal quest_started(quest_id: StringName)

## Phát khi đủ điều kiện hoàn thành quest. QuestManager phát; Economy / Loot / Tiến trình / Save nghe.
signal quest_completed(quest_id: StringName)

## Phát khi quest thất bại (chết hoặc hết giờ). QuestManager phát; Arena / Telemetry nghe.
signal quest_failed(quest_id: StringName)


# --- Player ---

## Phát khi HP người chơi về 0. Player phát; Arena / Telemetry nghe.
signal player_died()


# --- Economy & Equipment ---

## Phát sau khi trao nguyên liệu và Vàng. LootService phát; Kho / Result UI nghe.
signal loot_granted(drops: Dictionary)

## Phát khi loadout thay đổi (đổi loại vũ khí hoặc Form). Loadout UI phát; GameState / Save nghe.
## weapon_type: giá trị Enums.WeaponType
signal loadout_changed(weapon_type: int)

## Phát khi trang bị được chế tạo / nâng cấp. CraftingService phát; GameState / Loadout / Save nghe.
signal equipment_changed(item_id: StringName)

## Phát khi số Vàng thay đổi. Economy phát; HUD nghe.
signal gold_changed(new_gold: int)

## Phát khi số lượng nguyên liệu thay đổi. LootService / CraftingService phát; Rương UI nghe. [ĐX]
signal material_count_changed(material_id: StringName, new_count: int)


# --- Progression ---

## Phát khi mức Bestiary của một boss tăng. Arena / QuestManager phát; Bestiary UI nghe. [ĐX]
## level: giá trị Enums.BestiaryLevel
signal bestiary_updated(boss_id: StringName, level: int)


# --- Save ---

## Phát khi SaveSystem ghi file xong. SaveSystem phát. [ĐX]
signal save_completed()

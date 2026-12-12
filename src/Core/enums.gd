## Enums — toàn bộ enum dùng chung trong game.
## Không autoload. Dùng bằng cách tham chiếu trực tiếp: Enums.PlayerState.IDLE_RUN
## Mọi enum lưu JSON bằng tên chuỗi (R-30).
## Nguồn: CD 5 (draft), SD 5.2 / 7.2 / 7.3 / 7.5 / 9.2 / 10.2 / 10.4 / 13.1 / 14.2 / 14.3, GDD 6.1

class_name Enums


# --- Player ---

## Trạng thái của Player controller (SD 5.2) [ĐX: gộp IDLE/RUN và JUMP/FALL]
enum PlayerState {
	IDLE_RUN,     ## Đứng yên hoặc chạy trên mặt đất
	JUMP_FALL,    ## Nhảy lên hoặc rơi xuống
	DOUBLE_JUMP,  ## Chỉ class có Nhảy kép (Class 2, 3)
	DASH,         ## Dash mặt đất hoặc Air Dash (có i-frame)
	WALL,         ## Bám tường / Wall Jump
	ATTACK,       ## Normal, Mid-air, Charge release — phủ mọi đòn thường
	CHARGE_HOLD,  ## Đang giữ nút để charge
	SKILL,        ## Skill theo Form đang chọn
	ULTIMATE,     ## Ultimate theo Form đang chọn
	HEAL,         ## Heal theo kiểu class (Focus giữ; Instant nhấn)
	HURT,         ## Hit-stun sau khi trúng đòn
	DEAD,         ## HP về 0
}

## Slot input xác định đòn nào được thực hiện (SD 7.2)
enum InputSlot {
	NORMAL,
	CHARGE,
	MID_AIR,
	SKILL,
	ULTIMATE,
	HEAL,
}

## Kiểu pogo của class (SD 7.5) [ĐX: thêm KICKUP cho Class 3 Skill F1]
enum PogoType {
	NONE,      ## Không pogo (Class 3)
	STRAIGHT,  ## Thẳng 90° xuống, nảy thẳng lên (Class 1)
	DIAGONAL,  ## Chéo 45°, nảy ngược chiều (Class 2)
	KICKUP,    ## Bật lên nhẹ khi nhìn xuống — Class 3 Skill F1 (thay vai trò pogo)
}

## Kiểu Heal của class (GDD 6.1)
enum HealType {
	FOCUS,   ## Giữ đứng yên kênh heal (Class 1, 2)
	INSTANT, ## Nhấn hồi ngay lập tức (Class 3)
}


# --- Combat ---

## Mức sát thương boss (SD 7.3) — tính theo % HP gốc
## LIGHT=8%, MEDIUM=15%, HEAVY=25%, CRITICAL=40%
enum DamageTier {
	LIGHT,
	MEDIUM,
	HEAVY,
	CRITICAL,
}

## Trạng thái Break Bar của boss (SD 9.2)
enum BreakState {
	NORMAL,     ## Nạp Break Bar bình thường; decay chậm
	STAGGERED,  ## Ngắt đòn, nhận thêm sát thương; nạp 20%
	IMMUNE,     ## Thanh bị khoá, không nạp (sau khi hết Stagger)
}


# --- Boss ---

## Slot trong chu kỳ hành vi boss (SD 10.2)
## Thứ tự: OPENER → CORE → CORE → SIGNATURE → OPENING
enum BehaviorSlot {
	OPENER,    ## Đòn mở đầu, 1 lần đầu trận
	CORE,      ## Đòn thường, chọn ngẫu nhiên có trọng số
	SIGNATURE, ## Đòn đặc trưng, đảm bảo xuất hiện định kỳ
	OPENING,   ## Cửa sổ hở — boss không tấn công
}

## Dải khoảng cách giữa boss và player (SD 10.2)
## Ngưỡng pixel chưa chốt: TODO(Q-16)
enum DistanceBand {
	CLOSE,
	MID,
	FAR,
}

## Realm (thế giới) của từng boss (SD 10.4)
enum Realm {
	ELEMENT, ## Boss 1 — Golem Đất
	CHAOS,   ## Boss 2 — Pháp Sư Quạ
	CYBER,   ## Boss 3 — Drone Chiến Đấu
	VOID,    ## Boss 4 — Fly Eyes
}


# --- Equipment & Economy ---

## Loại vũ khí, xác định class đang dùng (GDD 6.1)
enum WeaponType {
	SWORD,
	SPEAR,
	CROSSBOW,
}

## Ô trang bị (SD 13.1)
enum EquipmentSlot {
	WEAPON,
	HEAD,
	BODY,
	HANDS,
	LEGS,
	CHARM,
}

## Độ hiếm nguyên liệu (SD 13.1) [ĐX: 3 mức]
enum MaterialRarity {
	COMMON,
	UNCOMMON,
	RARE,
}


# --- Progression ---

## Mức mở khoá thông tin boss trong Bestiary (SD 14.2)
enum BestiaryLevel {
	UNMET,       ## Boss mở khoá nhưng chưa vào arena
	ENCOUNTERED, ## Đã vào arena lần đầu
	SEEN_MOVES,  ## Đã thấy / bị ít nhất 1 đòn
	DEFEATED,    ## Đã hạ ít nhất 1 lần
}

## Trạng thái quest (SD 14.3) [ĐX]
enum QuestStatus {
	LOCKED,
	AVAILABLE,
	IN_PROGRESS,
	COMPLETED,
	FAILED,
}

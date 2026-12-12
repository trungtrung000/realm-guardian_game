## ChargeScaling — thông số scale đòn Charge theo thời gian giữ nút.
## Nhúng bên trong PlayerAttackData của đòn Charge.
## Nguồn: CD 6.1e, SD 7.2, GDD 6.5–6.6

class_name ChargeScaling
extends Resource

## Thời gian giữ tối thiểu (giây) — dưới ngưỡng → thành Normal Attack. [GDD 6.5–6.6]
## Class 1: [1.0]s; Class 2 F1: [2.0]s; Class 2 F2: [1.0]s
@export var min_hold_seconds: float = 1.0

## Thời gian giữ tối đa (giây) — đạt trần sát thương / quãng đường ở đây. [GDD 6.5]
## Class 1: [2.0]s; Class 2 F1 không có trần liên tục (dùng min là đủ)
@export var max_hold_seconds: float = 2.0

## Curve tỉ lệ sát thương / quãng đường theo thời gian giữ [0.0–1.0].
## null = tuyến tính [ĐX]; công thức thực tế: TODO(Q-56)
@export var scaling_curve: Curve = null  # TODO(Q-56)

## Các mốc thời gian (giây) quyết định số vòng / đoạn — dùng cho Class 2 F2.
## Class 2 F2: [1.0, 2.0, 3.0] → 1 vòng, 2 vòng, 3 vòng. [GDD 6.6]
@export var milestones: Array[float] = []


## Trả về tỉ lệ [0.0–1.0] theo thời gian giữ. 0.0 nếu chưa đủ min_hold_seconds.
func get_ratio(hold_seconds: float) -> float:
	if hold_seconds < min_hold_seconds:
		return 0.0
	if max_hold_seconds <= min_hold_seconds:
		return 1.0
	var t: float = clampf(
		(hold_seconds - min_hold_seconds) / (max_hold_seconds - min_hold_seconds),
		0.0, 1.0
	)
	if scaling_curve != null:
		return scaling_curve.sample(t)
	return t  # tuyến tính khi chưa có curve


## Trả về số milestone đã đạt (dùng cho Class 2 F2).
func get_milestone_count(hold_seconds: float) -> int:
	var count: int = 0
	for ms: float in milestones:
		if hold_seconds >= ms:
			count += 1
	return count

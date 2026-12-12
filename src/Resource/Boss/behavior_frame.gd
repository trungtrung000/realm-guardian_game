## BehaviorFrame — cấu hình chu kỳ hành vi boss.
## Nguồn: CD 8.3, SD 10.2, GDD 8.4

class_name BehaviorFrame
extends Resource

## Chu kỳ slot: Opener → Core → Core → Signature → Opening. [SD 10.2]
@export var cycle: Array[SlotEntry] = []

## Ngưỡng khoảng cách gần/trung/xa (unit). TODO(Q-16)
@export var distance_close: float = 0.0   # TODO(Q-16)
@export var distance_far: float = 0.0     # TODO(Q-16)

## Không lặp cùng skill quá N lần liên tiếp. [GDD 8.4]
@export var max_repeat_same_skill: int = 2

## Không chọn 2 đòn HEAVY/CRITICAL liên tiếp. [GDD 8.4]
@export var no_heavy_back_to_back: bool = true

## Thời gian Opening (giây). [GDD 8.4]
@export var opening_seconds: float = 2.0

## Signature xuất hiện đảm bảo mỗi N chu kỳ. TODO(T-08)
@export var signature_every_cycles: int = 1  # TODO(T-08)

## Sau bao lâu đứng yên thì tăng trọng số đòn xa (giây). [GDD 8.4]
@export var idle_boost_after_seconds: float = 4.0
## Mức tăng trọng số. TODO(T-09)
@export var idle_boost_amount: float = 1.0  # TODO(T-09)

## BreakBarConfig — cấu hình Break Bar của từng boss.
## Nguồn: CD 8.2, SD 9, GDD 8.3

class_name BreakBarConfig
extends Resource

## Có bật Break Bar không. Boss 2: false. [SD 10.4]
@export var enabled: bool = true

## Giá trị tối đa của thanh. [GDD boss sheet]
@export var max_value: float = 100.0

## Thời gian Stagger (giây). [GDD 8.3]
@export var stagger_seconds: float = 3.0

## Thời gian kéo dài Stagger mỗi lần thanh đầy lại trong Stagger. [GDD 8.3]
@export var stagger_extension_seconds: float = 1.0

## Trần tổng thời gian Stagger (giây). TODO(T-16) — 4s hay 5s chưa chốt.
@export var stagger_max_seconds: float = 5.0  # TODO(T-16)

## Hiệu suất nạp khi đang Stagger. [SD 9.1]
@export var recharge_efficiency_during_stagger: float = 0.2

## Hệ số tăng sát thương khi Stagger. TODO(Q-11)
@export var stagger_damage_multiplier: float = 1.0  # TODO(Q-11)

## Thời gian miễn Stagger sau khi kết thúc (giây). [GDD 8.3]
@export var immunity_seconds: float = 5.0

## Tốc độ decay (giá trị/giây). TODO(Q-11)
@export var decay_per_second: float = 0.0  # TODO(Q-11)

## Độ trễ trước khi decay bắt đầu (giây). TODO(Q-11)
@export var decay_delay_seconds: float = 3.0  # TODO(Q-11)

## ShockwaveSkill — boss đập đất tạo sóng chấn lan ngang (Boss 1 Signature).
## Shockwave là Area2D riêng, KHÔNG phải Projectile (R-23).
## Nguồn: CD 10.3, 10.6, SD 10.4

class_name ShockwaveSkill
extends BossSkill


func _on_active_start() -> void:
	super()
	boss.animation_driven = true
	# Spawn Shockwave node theo skill_data.objects
	for obj_def: Dictionary in skill_data.objects:
		if obj_def.get("type", "") == "shockwave":
			_spawn_shockwave(obj_def)


func _on_active_end() -> void:
	super()
	boss.animation_driven = false


func _spawn_shockwave(_def: Dictionary) -> void:
	# Shockwave spawned vào arena; logic di chuyển trong shockwave.gd
	pass  # Sẽ nối dây khi M0-12 hoàn thiện scene

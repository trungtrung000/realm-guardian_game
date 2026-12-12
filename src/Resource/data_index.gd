## DataIndex — tra cứu id → Resource.
## Liệt kê tay tất cả Resource; không quét thư mục (R-26).
## Nguồn: CD 11.3, R-26

class_name DataIndex
extends Resource

## Bảng tra cứu: id (StringName) → đường dẫn .tres (String).
## Điền tay khi thêm Resource mới vào dự án.
@export var register: Dictionary = {}  # StringName → String path


## Trả về Resource theo id. null nếu không tìm thấy.
func get_resource(id: StringName) -> Resource:
	var path: String = register.get(id, "")
	if path == "":
		push_warning("DataIndex: không tìm thấy id '%s'" % id)
		return null
	return load(path)


## Trả về tất cả Resource có script khớp type.
func get_by_type(type: Script) -> Array[Resource]:
	var result: Array[Resource] = []
	for id: StringName in register.keys():
		var res: Resource = get_resource(id)
		if res != null and res.get_script() == type:
			result.append(res)
	return result

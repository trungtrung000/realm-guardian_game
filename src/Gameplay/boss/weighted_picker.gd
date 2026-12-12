## WeightedPicker — chọn ngẫu nhiên có trọng số.
## Nguồn: CD 10.4

class_name WeightedPicker


## Chọn 1 phần tử từ items theo weights tương ứng.
## Trả null nếu items rỗng hoặc tổng trọng số = 0.
static func pick(items: Array, weights: Array[float], rng: RandomNumberGenerator) -> Variant:
	if items.is_empty():
		return null
	var total: float = 0.0
	for w: float in weights:
		total += maxf(w, 0.0)
	if total <= 0.0:
		return items[0]  # fallback: lấy đầu tiên
	var roll: float = rng.randf() * total
	var acc: float = 0.0
	for i: int in items.size():
		acc += maxf(weights[i] if i < weights.size() else 1.0, 0.0)
		if roll <= acc:
			return items[i]
	return items[-1]

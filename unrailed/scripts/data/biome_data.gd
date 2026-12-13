class_name BiomeData
extends RefCounted

enum Biome {
	GRASSLAND,
	DESERT,
	SNOW,
}

static func get_config(biome: int) -> Dictionary:
	match biome:
		Biome.DESERT:
			return {
				"name": "사막",
				"desc": "엔진 과열 빠름 (+45%) · 볼트 +2",
				"bolt_reward": 2,
				"heat_mult": 1.45,
				"move_mult": 1.0,
				"water_width": 1,
				"rock_chance": 0.13,
				"tree_chance": 0.16,
				"iron_chance": 0.20,
				"colors": {
					"grass_a": Color(0.86, 0.72, 0.42),
					"grass_b": Color(0.82, 0.67, 0.38),
					"water": Color(0.18, 0.62, 0.78),
					"trunk": Color(0.45, 0.35, 0.22),
					"leaves": Color(0.32, 0.64, 0.24),
					"rock": Color(0.56, 0.38, 0.28),
					"sky": Color(0.95, 0.80, 0.56),
				},
			}
		Biome.SNOW:
			return {
				"name": "설원",
				"desc": "눈길 이동 느림 (-18%) · 냉각 빠름 · 볼트 +2",
				"bolt_reward": 2,
				"heat_mult": 0.65,
				"move_mult": 0.82,
				"water_width": 2,
				"rock_chance": 0.11,
				"tree_chance": 0.22,
				"iron_chance": 0.18,
				"colors": {
					"grass_a": Color(0.88, 0.93, 0.98),
					"grass_b": Color(0.82, 0.88, 0.95),
					"water": Color(0.14, 0.44, 0.78),
					"trunk": Color(0.38, 0.26, 0.18),
					"leaves": Color(0.22, 0.46, 0.42),
					"rock": Color(0.45, 0.52, 0.62),
					"sky": Color(0.76, 0.86, 0.96),
				},
			}
		_:
			return {
				"name": "초원",
				"desc": "표준 밸런스 · 볼트 +1",
				"bolt_reward": 1,
				"heat_mult": 1.0,
				"move_mult": 1.0,
				"water_width": 1,
				"rock_chance": 0.08,
				"tree_chance": 0.24,
				"iron_chance": 0.16,
				"colors": {
					"grass_a": Color(0.36, 0.72, 0.34),
					"grass_b": Color(0.32, 0.67, 0.31),
					"water": Color(0.18, 0.56, 0.88),
					"trunk": Color(0.45, 0.28, 0.14),
					"leaves": Color(0.18, 0.52, 0.20),
					"rock": Color(0.30, 0.31, 0.34),
					"sky": Color(0.55, 0.78, 0.95),
				},
			}

static func pick_branch_options(current_biome: int, stage: int) -> Array[int]:
	var all_biomes: Array[int] = [Biome.GRASSLAND, Biome.DESERT, Biome.SNOW]
	var others: Array[int] = []
	for b in all_biomes:
		if b != current_biome:
			others.append(b)
	if stage % 2 == 0:
		others.reverse()
	return others

class_name MapGenerator
extends RefCounted

enum TileType {
	GROUND,
	WATER,
	BRIDGE,
	TREE,
	IRON,
	ROCK,
	START_STATION,
	END_STATION,
}

static func generate(width: int, height: int, stage: int, biome: int = BiomeData.Biome.GRASSLAND) -> Dictionary:
	var rng := RandomNumberGenerator.new()
	rng.randomize()

	var cfg: Dictionary = BiomeData.get_config(biome)
	var grid: Dictionary = {}
	for x in range(width):
		for z in range(height):
			grid[Vector2i(x, z)] = TileType.GROUND

	for x in range(width):
		grid[Vector2i(x, 0)] = TileType.ROCK
		grid[Vector2i(x, height - 1)] = TileType.ROCK

	for x in range(1, 5):
		grid[Vector2i(x, 6)] = TileType.START_STATION
	for x in range(40, 43):
		grid[Vector2i(x, 6)] = TileType.END_STATION

	var river_x: int = rng.randi_range(18, 21)
	var water_w: int = int(cfg["water_width"])
	for z in range(1, height - 1):
		for w_off in range(water_w):
			if river_x + w_off < width - 6:
				grid[Vector2i(river_x + w_off, z)] = TileType.WATER
		if water_w == 1 and rng.randf() < 0.45 and river_x + 1 < width - 6:
			grid[Vector2i(river_x + 1, z)] = TileType.WATER
		river_x = clampi(river_x + rng.randi_range(-1, 1), 16, 23)

	var rock_chance: float = clampf(float(cfg["rock_chance"]) + (stage - 1) * 0.012, 0.06, 0.20)
	var tree_chance: float = float(cfg["tree_chance"])
	var iron_chance: float = float(cfg["iron_chance"])

	for x in range(1, width - 1):
		for z in range(1, height - 1):
			var pos := Vector2i(x, z)
			if int(grid[pos]) != TileType.GROUND:
				continue
			if x <= 9 and z >= 4 and z <= 9:
				continue
			if x >= 38 and z >= 4 and z <= 9:
				continue

			var r: float = rng.randf()
			if r < rock_chance:
				grid[pos] = TileType.ROCK
			elif r < rock_chance + tree_chance:
				grid[pos] = TileType.TREE
			elif r < rock_chance + tree_chance + iron_chance:
				grid[pos] = TileType.IRON

	for pos in [Vector2i(10, 3), Vector2i(11, 3), Vector2i(10, 10), Vector2i(12, 4)]:
		if grid.has(pos) and int(grid[pos]) == TileType.GROUND:
			grid[pos] = TileType.TREE
	for pos in [Vector2i(11, 9), Vector2i(12, 10), Vector2i(13, 3)]:
		if grid.has(pos) and int(grid[pos]) == TileType.GROUND:
			grid[pos] = TileType.IRON

	_ensure_solvable_path(grid, width, height, Vector2i(6, 6), Vector2i(39, 6))

	var bolt_pos := Vector2i(rng.randi_range(25, 34), rng.randi_range(2, height - 3))
	if int(grid.get(bolt_pos, TileType.ROCK)) == TileType.ROCK or int(grid.get(bolt_pos, TileType.WATER)) == TileType.WATER:
		grid[bolt_pos] = TileType.GROUND

	return {"grid": grid, "bolt_pos": bolt_pos}

static func generate_versus(width: int, height: int, biome: int = BiomeData.Biome.GRASSLAND) -> Dictionary:
	var rng := RandomNumberGenerator.new()
	rng.randomize()

	var cfg: Dictionary = BiomeData.get_config(biome)
	var grid: Dictionary = {}
	for x in range(width):
		for z in range(height):
			grid[Vector2i(x, z)] = TileType.GROUND

	# Top border, center divider (z=7), bottom border
	for x in range(width):
		grid[Vector2i(x, 0)] = TileType.ROCK
		grid[Vector2i(x, 7)] = TileType.ROCK
		grid[Vector2i(x, height - 1)] = TileType.ROCK

	# Top lane (Blue) stations at z=3
	for x in range(1, 5):
		grid[Vector2i(x, 3)] = TileType.START_STATION
	for x in range(40, 43):
		grid[Vector2i(x, 3)] = TileType.END_STATION

	# Carve river in top lane (z=1..6)
	var river_x: int = rng.randi_range(18, 21)
	for z in range(1, 7):
		grid[Vector2i(river_x, z)] = TileType.WATER
		river_x = clampi(river_x + rng.randi_range(-1, 1), 16, 23)

	var rock_chance: float = float(cfg["rock_chance"])
	var tree_chance: float = float(cfg["tree_chance"])
	var iron_chance: float = float(cfg["iron_chance"])

	for x in range(1, width - 1):
		for z in range(1, 7):
			var pos := Vector2i(x, z)
			if int(grid[pos]) != TileType.GROUND:
				continue
			if x <= 9 or x >= 38:
				continue
			var r: float = rng.randf()
			if r < rock_chance:
				grid[pos] = TileType.ROCK
			elif r < rock_chance + tree_chance:
				grid[pos] = TileType.TREE
			elif r < rock_chance + tree_chance + iron_chance:
				grid[pos] = TileType.IRON

	for pos in [Vector2i(10, 2), Vector2i(11, 2), Vector2i(10, 5)]:
		if grid.has(pos) and int(grid[pos]) == TileType.GROUND:
			grid[pos] = TileType.TREE
	for pos in [Vector2i(11, 5), Vector2i(12, 2), Vector2i(13, 5)]:
		if grid.has(pos) and int(grid[pos]) == TileType.GROUND:
			grid[pos] = TileType.IRON

	_ensure_solvable_path(grid, width, 7, Vector2i(6, 3), Vector2i(39, 3))

	# Mirror top lane (z=1..6) to bottom lane (z=8..13) for fair 1v1/2v2
	for x in range(width):
		for z in range(1, 7):
			var mirror_z: int = (height - 1) - z
			grid[Vector2i(x, mirror_z)] = int(grid[Vector2i(x, z)])

	return {"grid": grid}

static func _ensure_solvable_path(grid: Dictionary, width: int, height: int, start: Vector2i, goal: Vector2i) -> void:
	if _bfs_reachable(grid, width, height, start, goal):
		return

	var cur := start
	while cur != goal:
		if cur.x < goal.x:
			cur.x += 1
		elif cur.y < goal.y:
			cur.y += 1
		elif cur.y > goal.y:
			cur.y -= 1
		if int(grid.get(cur, TileType.ROCK)) == TileType.ROCK:
			grid[cur] = TileType.GROUND

static func _bfs_reachable(grid: Dictionary, width: int, height: int, start: Vector2i, goal: Vector2i) -> bool:
	var queue: Array[Vector2i] = [start]
	var visited: Dictionary = {start: true}
	var dirs := [Vector2i.RIGHT, Vector2i.LEFT, Vector2i.UP, Vector2i.DOWN]

	while not queue.is_empty():
		var cur: Vector2i = queue.pop_front()
		if cur == goal:
			return true
		for d in dirs:
			var nxt: Vector2i = cur + d
			if nxt.x < 0 or nxt.x >= width or nxt.y < 0 or nxt.y >= height:
				continue
			if visited.has(nxt):
				continue
			var t: int = int(grid.get(nxt, TileType.ROCK))
			if t == TileType.ROCK:
				continue
			visited[nxt] = true
			queue.append(nxt)
	return false

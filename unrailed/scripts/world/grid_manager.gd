class_name GridManager
extends Node3D

const WIDTH: int = 44
const HEIGHT: int = 14
const TILE_SIZE: float = 1.0

const TileType = MapGenerator.TileType

var map_height: int = HEIGHT
var current_biome: int = BiomeData.Biome.GRASSLAND
var tiles: Dictionary = {}
var _ground_root: Node3D
var _props_root: Node3D
var _mats: Dictionary = {}
var _water_nodes: Array[MeshInstance3D] = []

func _ready() -> void:
	_init_materials()
	_ground_root = Node3D.new()
	_ground_root.name = "GroundRoot"
	add_child(_ground_root)

	_props_root = Node3D.new()
	_props_root.name = "PropsRoot"
	add_child(_props_root)

func _init_materials() -> void:
	_mats["grass_a"] = _make_mat(Color(0.36, 0.72, 0.34))
	_mats["grass_b"] = _make_mat(Color(0.32, 0.67, 0.31))
	_mats["water"] = _make_mat(Color(0.18, 0.56, 0.88), 0.25)
	_mats["station_start"] = _make_mat(Color(0.75, 0.68, 0.50))
	_mats["station_end"] = _make_mat(Color(0.92, 0.76, 0.24))
	_mats["trunk"] = _make_mat(Color(0.45, 0.28, 0.14))
	_mats["leaves"] = _make_mat(Color(0.18, 0.52, 0.20))
	_mats["rock"] = _make_mat(Color(0.30, 0.31, 0.34))

func _make_mat(col: Color, rough: float = 0.85) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.roughness = rough
	return mat

func _apply_biome_colors(biome: int) -> void:
	current_biome = biome
	var cfg: Dictionary = BiomeData.get_config(biome)
	var cols: Dictionary = cfg["colors"]
	for key in ["grass_a", "grass_b", "water", "trunk", "leaves", "rock"]:
		if _mats.has(key) and cols.has(key):
			var mat: StandardMaterial3D = _mats[key]
			mat.albedo_color = cols[key]

func _process(_delta: float) -> void:
	if _water_nodes.is_empty():
		return
	var t: float = Time.get_ticks_msec() * 0.003
	for i in range(_water_nodes.size()):
		var w: MeshInstance3D = _water_nodes[i]
		if is_instance_valid(w):
			w.position.y = -0.27 + 0.025 * sin(t + float(i) * 0.6)

func generate_stage(stage_num: int, biome: int = BiomeData.Biome.GRASSLAND) -> Vector2i:
	map_height = HEIGHT
	_apply_biome_colors(biome)
	_clear_visuals()

	var result: Dictionary = MapGenerator.generate(WIDTH, map_height, stage_num, biome)
	_populate_tiles(result["grid"])
	return result["bolt_pos"]

func generate_versus_stage(biome: int = BiomeData.Biome.GRASSLAND) -> void:
	map_height = 15
	_apply_biome_colors(biome)
	_clear_visuals()

	var result: Dictionary = MapGenerator.generate_versus(WIDTH, map_height, biome)
	_populate_tiles(result["grid"])

func _clear_visuals() -> void:
	for child in _ground_root.get_children():
		child.queue_free()
	for child in _props_root.get_children():
		child.queue_free()
	_water_nodes.clear()
	tiles.clear()

func _populate_tiles(generated: Dictionary) -> void:
	for pos: Vector2i in generated.keys():
		var t: int = int(generated[pos])
		var hp: int = 3 if (t == TileType.TREE or t == TileType.IRON) else 0
		tiles[pos] = {"type": t, "hp": hp, "node": null}
		_spawn_ground_tile(pos, t)
		_spawn_prop_node(pos, t)

func _spawn_ground_tile(pos: Vector2i, t: int) -> void:
	var mesh_inst := MeshInstance3D.new()
	var box := BoxMesh.new()
	var is_water := (t == TileType.WATER)
	box.size = Vector3(TILE_SIZE, 0.25 if is_water else 0.4, TILE_SIZE)
	mesh_inst.mesh = box

	var mat_key := "grass_a" if ((pos.x + pos.y) % 2 == 0) else "grass_b"
	if is_water:
		mat_key = "water"
	elif t == TileType.START_STATION:
		mat_key = "station_start"
	elif t == TileType.END_STATION:
		mat_key = "station_end"

	mesh_inst.material_override = _mats[mat_key]
	var jitter: float = 0.0 if (is_water or t == TileType.START_STATION or t == TileType.END_STATION) else (((pos.x * 7 + pos.y * 13) % 5 - 2) * 0.01)
	var y_off := -0.27 if is_water else (-0.2 + jitter)
	mesh_inst.position = Vector3(pos.x * TILE_SIZE, y_off, pos.y * TILE_SIZE)
	_ground_root.add_child(mesh_inst)

	if is_water:
		_water_nodes.append(mesh_inst)
	elif t == TileType.GROUND and ((pos.x * 19 + pos.y * 31) % 9 == 0):
		var tuft := MeshInstance3D.new()
		var t_box := BoxMesh.new()
		t_box.size = Vector3(0.14, 0.12, 0.14)
		tuft.mesh = t_box
		var is_flower := ((pos.x + pos.y) % 4 == 0) and current_biome == BiomeData.Biome.GRASSLAND
		tuft.material_override = VoxelArt.mat(Color(0.98, 0.85, 0.25) if is_flower else (_mats["leaves"] as StandardMaterial3D).albedo_color.lightened(0.15))
		tuft.position = Vector3(pos.x * TILE_SIZE + 0.2, 0.05, pos.y * TILE_SIZE - 0.18)
		_ground_root.add_child(tuft)

func _spawn_prop_node(pos: Vector2i, t: int) -> void:
	if not tiles.has(pos):
		return
	var data: Dictionary = tiles[pos]
	var existing: Variant = data["node"]
	if existing != null and is_instance_valid(existing):
		(existing as Node3D).queue_free()
		data["node"] = null

	var prop: Node3D = null
	var trunk_col: Color = (_mats["trunk"] as StandardMaterial3D).albedo_color
	var leaf_col: Color = (_mats["leaves"] as StandardMaterial3D).albedo_color
	var rock_col: Color = (_mats["rock"] as StandardMaterial3D).albedo_color

	match t:
		TileType.BRIDGE:
			prop = VoxelArt.build_bridge()
		TileType.TREE:
			prop = VoxelArt.build_tree(current_biome, trunk_col, leaf_col)
		TileType.IRON:
			prop = VoxelArt.build_iron_ore()
		TileType.ROCK:
			prop = VoxelArt.build_rock(rock_col, current_biome)
		TileType.START_STATION:
			if pos.x == 2:
				prop = VoxelArt.build_station_building(false)
				prop.position = grid_to_world(pos) + Vector3(0, 0, -0.78)
		TileType.END_STATION:
			if pos.x == 41:
				prop = VoxelArt.build_station_building(true)
				prop.position = grid_to_world(pos) + Vector3(0, 0, -0.78)

	if prop != null:
		if t != TileType.START_STATION and t != TileType.END_STATION:
			prop.position = grid_to_world(pos)
		_props_root.add_child(prop)
		data["node"] = prop

func in_bounds(pos: Vector2i) -> bool:
	return pos.x >= 0 and pos.x < WIDTH and pos.y >= 0 and pos.y < map_height

func get_tile_type(pos: Vector2i) -> int:
	if not tiles.has(pos):
		return TileType.ROCK
	return int(tiles[pos]["type"])

func is_walkable(pos: Vector2i) -> bool:
	var t := get_tile_type(pos)
	return t == TileType.GROUND or t == TileType.BRIDGE or t == TileType.START_STATION or t == TileType.END_STATION

func can_place_track(pos: Vector2i) -> bool:
	var t := get_tile_type(pos)
	return t == TileType.GROUND or t == TileType.BRIDGE or t == TileType.END_STATION

func damage_resource(pos: Vector2i, tool_type: int) -> int:
	if not tiles.has(pos):
		return ItemData.Type.NONE
	var data: Dictionary = tiles[pos]
	var t: int = int(data["type"])
	if t == TileType.TREE and tool_type != ItemData.Type.AXE:
		return ItemData.Type.NONE
	if t == TileType.IRON and tool_type != ItemData.Type.PICKAXE:
		return ItemData.Type.NONE
	if t != TileType.TREE and t != TileType.IRON:
		return ItemData.Type.NONE

	data["hp"] = int(data["hp"]) - 1
	SfxManager.play("chop" if t == TileType.TREE else "mine")
	var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
	if fx != null:
		var burst_col := Color(0.28, 0.62, 0.24) if t == TileType.TREE else Color(0.75, 0.78, 0.85)
		fx.spawn_burst(grid_to_world(pos), burst_col, 5, 3.2)

	var prop: Variant = data["node"]
	if prop != null and is_instance_valid(prop):
		var prop_node := prop as Node3D
		var tw := create_tween()
		prop_node.scale = Vector3(1.22, 0.78, 1.22)
		tw.tween_property(prop_node, "scale", Vector3.ONE, 0.14)

	if int(data["hp"]) <= 0:
		var drop := ItemData.Type.WOOD if t == TileType.TREE else ItemData.Type.IRON
		data["type"] = TileType.GROUND
		data["hp"] = 0
		_spawn_prop_node(pos, TileType.GROUND)
		EventBus.tile_changed.emit(pos)
		return drop
	return ItemData.Type.NONE

func blast_area(center: Vector2i, radius: int = 1) -> Array[Dictionary]:
	var drops: Array[Dictionary] = []
	for dx in range(-radius, radius + 1):
		for dz in range(-radius, radius + 1):
			var pos := Vector2i(center.x + dx, center.y + dz)
			if pos.x <= 0 or pos.x >= WIDTH - 1 or pos.y <= 0 or pos.y >= map_height - 1:
				continue
			if not tiles.has(pos):
				continue
			var t: int = int(tiles[pos]["type"])
			if t == TileType.TREE or t == TileType.IRON or t == TileType.ROCK:
				var drop_type := ItemData.Type.NONE
				if t == TileType.TREE:
					drop_type = ItemData.Type.WOOD
				elif t == TileType.IRON:
					drop_type = ItemData.Type.IRON
				tiles[pos]["type"] = TileType.GROUND
				tiles[pos]["hp"] = 0
				_spawn_prop_node(pos, TileType.GROUND)
				EventBus.tile_changed.emit(pos)
				if drop_type != ItemData.Type.NONE:
					drops.append({"pos": pos, "drop_type": drop_type})
	return drops

func build_bridge(pos: Vector2i) -> bool:
	if not tiles.has(pos):
		return false
	if int(tiles[pos]["type"]) != TileType.WATER:
		return false
	tiles[pos]["type"] = TileType.BRIDGE
	_spawn_prop_node(pos, TileType.BRIDGE)
	SfxManager.play("track")
	EventBus.tile_changed.emit(pos)
	return true

func place_rock(pos: Vector2i) -> void:
	if not tiles.has(pos):
		return
	var t: int = int(tiles[pos]["type"])
	if t == TileType.GROUND or t == TileType.TREE or t == TileType.IRON:
		tiles[pos]["type"] = TileType.ROCK
		tiles[pos]["hp"] = 0
		_spawn_prop_node(pos, TileType.ROCK)
		EventBus.tile_changed.emit(pos)

func grid_to_world(pos: Vector2i) -> Vector3:
	return Vector3(pos.x * TILE_SIZE, 0.0, pos.y * TILE_SIZE)

func world_to_grid(world_pos: Vector3) -> Vector2i:
	return Vector2i(roundi(world_pos.x / TILE_SIZE), roundi(world_pos.z / TILE_SIZE))

class_name GridManager
extends Node3D

const WIDTH: int = 44
const HEIGHT: int = 14
const TILE_SIZE: float = 1.0

const TileType = MapGenerator.TileType

var map_height: int = HEIGHT
var tiles: Dictionary = {}
var _ground_root: Node3D
var _props_root: Node3D
var _mats: Dictionary = {}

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
	_mats["water"] = _make_mat(Color(0.18, 0.56, 0.88))
	_mats["bridge"] = _make_mat(Color(0.56, 0.38, 0.20))
	_mats["trunk"] = _make_mat(Color(0.45, 0.28, 0.14))
	_mats["leaves"] = _make_mat(Color(0.18, 0.52, 0.20))
	_mats["iron"] = _make_mat(Color(0.68, 0.72, 0.80))
	_mats["iron_ore"] = _make_mat(Color(0.42, 0.45, 0.50))
	_mats["rock"] = _make_mat(Color(0.30, 0.31, 0.34))
	_mats["station_start"] = _make_mat(Color(0.75, 0.68, 0.50))
	_mats["station_end"] = _make_mat(Color(0.92, 0.76, 0.24))

func _make_mat(col: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.roughness = 0.85
	return mat

func _apply_biome_colors(biome: int) -> void:
	var cfg: Dictionary = BiomeData.get_config(biome)
	var cols: Dictionary = cfg["colors"]
	for key in ["grass_a", "grass_b", "water", "trunk", "leaves", "rock"]:
		if _mats.has(key) and cols.has(key):
			var mat: StandardMaterial3D = _mats[key]
			mat.albedo_color = cols[key]

func generate_stage(stage_num: int, biome: int = BiomeData.Biome.GRASSLAND) -> Vector2i:
	map_height = HEIGHT
	_apply_biome_colors(biome)
	for child in _ground_root.get_children():
		child.queue_free()
	for child in _props_root.get_children():
		child.queue_free()
	tiles.clear()

	var result: Dictionary = MapGenerator.generate(WIDTH, map_height, stage_num, biome)
	var generated: Dictionary = result["grid"]
	for pos: Vector2i in generated.keys():
		var t: int = int(generated[pos])
		var hp: int = 3 if (t == TileType.TREE or t == TileType.IRON) else 0
		tiles[pos] = {"type": t, "hp": hp, "node": null}
		_spawn_ground_tile(pos, t)
		_spawn_prop_node(pos, t)
	return result["bolt_pos"]

func generate_versus_stage(biome: int = BiomeData.Biome.GRASSLAND) -> void:
	map_height = 15
	_apply_biome_colors(biome)
	for child in _ground_root.get_children():
		child.queue_free()
	for child in _props_root.get_children():
		child.queue_free()
	tiles.clear()

	var result: Dictionary = MapGenerator.generate_versus(WIDTH, map_height, biome)
	var generated: Dictionary = result["grid"]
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
	var y_off := -0.27 if is_water else -0.2
	mesh_inst.position = Vector3(pos.x * TILE_SIZE, y_off, pos.y * TILE_SIZE)
	_ground_root.add_child(mesh_inst)

func _spawn_prop_node(pos: Vector2i, t: int) -> void:
	if not tiles.has(pos):
		return
	var data: Dictionary = tiles[pos]
	var existing: Variant = data["node"]
	if existing != null and is_instance_valid(existing):
		(existing as Node3D).queue_free()
		data["node"] = null

	var prop: Node3D = null
	match t:
		TileType.BRIDGE:
			prop = _build_bridge_mesh()
		TileType.TREE:
			prop = _build_tree_mesh()
		TileType.IRON:
			prop = _build_iron_mesh()
		TileType.ROCK:
			prop = _build_rock_mesh()
		TileType.END_STATION:
			prop = _build_station_flag()

	if prop != null:
		prop.position = grid_to_world(pos)
		_props_root.add_child(prop)
		data["node"] = prop

func _build_bridge_mesh() -> Node3D:
	var root := Node3D.new()
	var plank := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.95, 0.14, 0.95)
	plank.mesh = box
	plank.material_override = _mats["bridge"]
	plank.position = Vector3(0, -0.05, 0)
	root.add_child(plank)
	return root

func _build_tree_mesh() -> Node3D:
	var root := Node3D.new()
	var trunk := MeshInstance3D.new()
	var t_box := BoxMesh.new()
	t_box.size = Vector3(0.32, 0.55, 0.32)
	trunk.mesh = t_box
	trunk.material_override = _mats["trunk"]
	trunk.position = Vector3(0, 0.275, 0)
	root.add_child(trunk)

	var leaves := MeshInstance3D.new()
	var l_box := BoxMesh.new()
	l_box.size = Vector3(0.76, 0.68, 0.76)
	leaves.mesh = l_box
	leaves.material_override = _mats["leaves"]
	leaves.position = Vector3(0, 0.78, 0)
	root.add_child(leaves)
	return root

func _build_iron_mesh() -> Node3D:
	var root := Node3D.new()
	var base := MeshInstance3D.new()
	var b_box := BoxMesh.new()
	b_box.size = Vector3(0.76, 0.55, 0.76)
	base.mesh = b_box
	base.material_override = _mats["iron_ore"]
	base.position = Vector3(0, 0.275, 0)
	root.add_child(base)

	var nugget := MeshInstance3D.new()
	var n_box := BoxMesh.new()
	n_box.size = Vector3(0.45, 0.35, 0.45)
	nugget.mesh = n_box
	nugget.material_override = _mats["iron"]
	nugget.position = Vector3(0.08, 0.58, -0.05)
	root.add_child(nugget)
	return root

func _build_rock_mesh() -> Node3D:
	var root := Node3D.new()
	var rock := MeshInstance3D.new()
	var r_box := BoxMesh.new()
	r_box.size = Vector3(0.84, 0.75, 0.84)
	rock.mesh = r_box
	rock.material_override = _mats["rock"]
	rock.position = Vector3(0, 0.375, 0)
	root.add_child(rock)
	return root

func _build_station_flag() -> Node3D:
	var root := Node3D.new()
	var pole := MeshInstance3D.new()
	var p_box := BoxMesh.new()
	p_box.size = Vector3(0.1, 1.4, 0.1)
	pole.mesh = p_box
	pole.material_override = _mats["iron"]
	pole.position = Vector3(0, 0.7, -0.38)
	root.add_child(pole)

	var banner := MeshInstance3D.new()
	var b_box := BoxMesh.new()
	b_box.size = Vector3(0.45, 0.3, 0.08)
	banner.mesh = b_box
	banner.material_override = _mats["station_end"]
	banner.position = Vector3(0.22, 1.2, -0.38)
	root.add_child(banner)
	return root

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

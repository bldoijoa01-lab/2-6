class_name Player
extends CharacterBody3D

const BASE_MOVE_SPEED: float = 6.5
const DASH_SPEED: float = 15.0
const DASH_DURATION: float = 0.14
const BASE_DASH_COOLDOWN: float = 0.65
const BASE_HARVEST_INTERVAL: float = 0.34

var player_id: int = 1
var team_id: int = 0
var facing: Vector3 = Vector3.RIGHT
var held_type: int = ItemData.Type.NONE
var held_count: int = 0

var _dash_timer: float = 0.0
var _dash_cd: float = 0.0
var _harvest_timer: float = 0.0
var _walk_phase: float = 0.0

var _grid: GridManager
var _tracks: TrackSystem
var _train: TrainManager
var _items_root: Node3D

var _cursor_mesh: MeshInstance3D
var _held_anchor: Node3D
var _char_parts: Dictionary = {}

func setup(p_id: int, grid: GridManager, tracks: TrackSystem, train: TrainManager, items_root: Node3D, p_team_id: int = 0) -> void:
	player_id = p_id
	team_id = p_team_id
	_grid = grid
	_tracks = tracks
	_train = train
	_items_root = items_root
	_build_visual()

func _build_visual() -> void:
	var body_col := Color(0.22, 0.62, 0.96) if (team_id == 1 or (team_id == 0 and player_id == 1)) else Color(0.95, 0.42, 0.25)
	_char_parts = VoxelArt.build_character(body_col, false)
	add_child(_char_parts["root"])

	_held_anchor = Node3D.new()
	_held_anchor.position = Vector3(0, 0.60, -0.34)
	add_child(_held_anchor)

	_cursor_mesh = MeshInstance3D.new()
	var c_box := BoxMesh.new()
	c_box.size = Vector3(0.92, 0.05, 0.92)
	_cursor_mesh.mesh = c_box
	_cursor_mesh.material_override = VoxelArt.mat(Color(1.0, 1.0, 1.0), 0.5, 0.0, Color(0.4, 0.4, 0.4), 0.34)
	add_child(_cursor_mesh)

func _get_max_stack() -> int:
	return 5 if bool(GameState.cartridges.get("power_throw", false)) else ItemData.MAX_STACK

func _physics_process(delta: float) -> void:
	if _grid == null or GameState.is_game_over or GameState.is_stage_clear:
		return

	var prefix := "p1_" if player_id == 1 else "p2_"
	var input_vec := Vector2(
		Input.get_axis(prefix + "left", prefix + "right"),
		Input.get_axis(prefix + "up", prefix + "down")
	)

	if input_vec.length_squared() > 0.01:
		var dir3 := Vector3(input_vec.x, 0.0, input_vec.y).normalized()
		facing = dir3
		look_at(position + facing, Vector3.UP)

	var dash_cd_limit: float = 0.28 if bool(GameState.cartridges.get("turbo_dash", false)) else BASE_DASH_COOLDOWN
	_dash_cd = maxf(0.0, _dash_cd - delta)
	if Input.is_action_just_pressed(prefix + "dash") and _dash_cd <= 0.0:
		_dash_timer = DASH_DURATION
		_dash_cd = dash_cd_limit
		var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
		if fx != null:
			fx.spawn_burst(position, Color(0.92, 0.94, 0.98), 4, 2.2)

	var cfg: Dictionary = BiomeData.get_config(GameState.current_biome)
	var biome_mult: float = float(cfg["move_mult"])
	if bool(GameState.cartridges.get("snow_boots", false)):
		biome_mult = maxf(biome_mult, 1.05)

	var spd: float = BASE_MOVE_SPEED * biome_mult
	if bool(GameState.cartridges.get("turbo_dash", false)):
		spd *= 1.12
	if _dash_timer > 0.0:
		_dash_timer -= delta
		spd = DASH_SPEED

	var move_dir := Vector3(input_vec.x, 0.0, input_vec.y)
	if move_dir.length() > 1.0:
		move_dir = move_dir.normalized()
	elif _dash_timer > 0.0 and move_dir.length_squared() < 0.01:
		move_dir = facing

	_move_with_grid_collision(move_dir * spd * delta)
	_animate_character(delta, move_dir.length_squared() > 0.01)
	_collect_nearby_bolts()
	_update_cursor()
	_process_auto_harvest(delta)

	if Input.is_action_just_pressed(prefix + "action"):
		_perform_context_action()
	if Input.is_action_just_pressed(prefix + "throw"):
		_perform_throw()

func _animate_character(delta: float, moving: bool) -> void:
	if _char_parts.is_empty():
		return
	var l_leg: Node3D = _char_parts["left_leg"]
	var r_leg: Node3D = _char_parts["right_leg"]
	var l_arm: Node3D = _char_parts["left_arm"]
	var r_arm: Node3D = _char_parts["right_arm"]
	var body: Node3D = _char_parts["body"]

	if moving:
		_walk_phase += delta * 14.0
		var sw: float = sin(_walk_phase) * 0.55
		l_leg.rotation.x = sw
		r_leg.rotation.x = -sw
		l_arm.rotation.x = -sw * 0.8
		r_arm.rotation.x = sw * 0.8
		body.position.y = 0.24 + absf(sin(_walk_phase)) * 0.06
	else:
		l_leg.rotation.x = lerpf(l_leg.rotation.x, 0.0, 12.0 * delta)
		r_leg.rotation.x = lerpf(r_leg.rotation.x, 0.0, 12.0 * delta)
		l_arm.rotation.x = lerpf(l_arm.rotation.x, 0.0, 12.0 * delta)
		r_arm.rotation.x = lerpf(r_arm.rotation.x, 0.0, 12.0 * delta)
		body.position.y = 0.24

func _collect_nearby_bolts() -> void:
	if _items_root == null:
		return
	for c in _items_root.get_children():
		if c is DroppedItem and not c.is_flying and c.item_type == ItemData.Type.BOLT:
			if position.distance_to(c.position) < 0.95:
				GameState.add_bolts(c.count)
				SfxManager.play("bolt")
				c.queue_free()

func _move_with_grid_collision(step: Vector3) -> void:
	var try_x := position + Vector3(step.x, 0, 0)
	if _can_stand_at(try_x):
		position.x = try_x.x
	var try_z := position + Vector3(0, 0, step.z)
	if _can_stand_at(try_z):
		position.z = try_z.z

func _can_stand_at(pos: Vector3) -> bool:
	var cell := _grid.world_to_grid(pos)
	if not _grid.in_bounds(cell):
		return false
	return _grid.is_walkable(cell)

func _get_front_cell() -> Vector2i:
	var base_cell := _grid.world_to_grid(position)
	var step := Vector2i(roundi(facing.x), roundi(facing.z))
	if step == Vector2i.ZERO:
		step = Vector2i.RIGHT
	return base_cell + step

func _update_cursor() -> void:
	if _cursor_mesh == null:
		return
	var fc := _get_front_cell()
	var world_fc := _grid.grid_to_world(fc)
	_cursor_mesh.global_position = Vector3(world_fc.x, 0.04, world_fc.z)
	_cursor_mesh.global_rotation = Vector3.ZERO

func _process_auto_harvest(delta: float) -> void:
	if held_type != ItemData.Type.AXE and held_type != ItemData.Type.PICKAXE:
		_harvest_timer = 0.0
		return
	var fc := _get_front_cell()
	var t := _grid.get_tile_type(fc)
	var valid := (held_type == ItemData.Type.AXE and t == GridManager.TileType.TREE) or (held_type == ItemData.Type.PICKAXE and t == GridManager.TileType.IRON)
	if not valid:
		_harvest_timer = 0.0
		return

	var interval: float = 0.19 if bool(GameState.cartridges.get("fast_harvest", false)) else BASE_HARVEST_INTERVAL
	_harvest_timer += delta
	if _harvest_timer >= interval:
		_harvest_timer = 0.0
		if _char_parts.has("right_arm"):
			(_char_parts["right_arm"] as Node3D).rotation.x = -1.1
		var dropped := _grid.damage_resource(fc, held_type)
		if dropped != ItemData.Type.NONE:
			_spawn_dropped_item(dropped, 1, _grid.grid_to_world(fc) + Vector3(0, 0.15, 0))

func _perform_context_action() -> void:
	var fc := _get_front_cell()

	if held_type == ItemData.Type.TRACK and _tracks.can_append_track(fc, _grid):
		if _tracks.append_track(fc, _grid):
			NetManager.send_event("track_placed", {"x": fc.x, "y": fc.y})
			_consume_held(1)
			return

	if held_type == ItemData.Type.WOOD and _grid.get_tile_type(fc) == GridManager.TileType.WATER:
		if _grid.build_bridge(fc):
			NetManager.send_event("bridge_built", {"x": fc.x, "y": fc.y})
			_consume_held(1)
			return

	if (held_type == ItemData.Type.WOOD or held_type == ItemData.Type.IRON) and position.distance_to(_train.get_storage_pos()) < 1.85:
		if _train.deposit_resource(held_type):
			_consume_held(1)
			return

	if held_type == ItemData.Type.BUCKET_EMPTY and _grid.get_tile_type(fc) == GridManager.TileType.WATER:
		held_type = ItemData.Type.BUCKET_WATER
		_refresh_held_visual()
		return
	if held_type == ItemData.Type.BUCKET_WATER:
		if position.distance_to(_train.get_engine_pos()) < 2.0:
			_train.cool_down()
			SfxManager.play("splash")
			held_type = ItemData.Type.BUCKET_EMPTY
			_refresh_held_visual()
			return
		if _train.has_wagon("tank") and position.distance_to(_train.get_wagon_pos("tank")) < 2.0:
			if _train.refill_tank():
				SfxManager.play("splash")
				held_type = ItemData.Type.BUCKET_EMPTY
				_refresh_held_visual()
				return

	var max_stk: int = _get_max_stack()
	if (held_type == ItemData.Type.NONE or (held_type == ItemData.Type.TRACK and held_count < max_stk)) and position.distance_to(_train.get_crafter_pos()) < 1.85:
		if _train.take_track():
			if held_type == ItemData.Type.NONE:
				held_type = ItemData.Type.TRACK
				held_count = 1
			else:
				held_count += 1
			_refresh_held_visual()
			return

	if held_type == ItemData.Type.NONE and _train.has_wagon("dynamite") and position.distance_to(_train.get_wagon_pos("dynamite")) < 1.85:
		if _train.take_dynamite():
			held_type = ItemData.Type.DYNAMITE
			held_count = 1
			_refresh_held_visual()
			return

	if held_type == ItemData.Type.DYNAMITE:
		_perform_throw()
		return

	if _try_pickup_nearby():
		return

	if held_type != ItemData.Type.NONE:
		var drop_cell := fc if _grid.is_walkable(fc) else _grid.world_to_grid(position)
		_spawn_dropped_item(held_type, held_count, _grid.grid_to_world(drop_cell) + Vector3(0, 0.12, 0))
		held_type = ItemData.Type.NONE
		held_count = 0
		_refresh_held_visual()

func _try_pickup_nearby() -> bool:
	if _items_root == null:
		return false
	var max_stk: int = _get_max_stack()
	var best: DroppedItem = null
	var best_d := 1.45
	for c in _items_root.get_children():
		if c is DroppedItem and not c.is_flying and not c.is_lit_dynamite:
			var d := position.distance_to(c.position)
			if d < best_d:
				if held_type == ItemData.Type.NONE or (ItemData.is_stackable(held_type) and c.item_type == held_type and held_count < max_stk):
					best = c
					best_d = d
	if best == null:
		return false

	if held_type == ItemData.Type.NONE:
		held_type = best.item_type
		held_count = mini(best.count, max_stk)
		best.count -= held_count
	else:
		var add := mini(best.count, max_stk - held_count)
		held_count += add
		best.count -= add

	if best.count <= 0:
		best.queue_free()
	else:
		best.setup(best.item_type, best.count, _grid, _train)
	SfxManager.play("pickup")
	_refresh_held_visual()
	return true

func _perform_throw() -> void:
	if held_type == ItemData.Type.NONE:
		return
	var speed_mult: float = 1.4 if bool(GameState.cartridges.get("power_throw", false)) else 1.0
	var item := _spawn_dropped_item(held_type, 1, position + Vector3(0, 0.6, 0))
	item.launch(facing, speed_mult)
	SfxManager.play("throw")
	_consume_held(1)

func _consume_held(amount: int) -> void:
	held_count -= amount
	if held_count <= 0:
		held_type = ItemData.Type.NONE
		held_count = 0
	_refresh_held_visual()

func _spawn_dropped_item(p_type: int, p_count: int, world_pos: Vector3) -> DroppedItem:
	var item := DroppedItem.new()
	item.position = world_pos
	_items_root.add_child(item)
	item.setup(p_type, p_count, _grid, _train)
	return item

func _refresh_held_visual() -> void:
	if _held_anchor == null:
		return
	for c in _held_anchor.get_children():
		c.queue_free()
	if held_type == ItemData.Type.NONE:
		return
	var model := VoxelArt.build_item_model(held_type, held_count)
	_held_anchor.add_child(model)

class_name AIBot
extends Node3D

enum Mode {
	AUTO,
	WOOD,
	IRON,
	TRACK,
	WATER,
}

const MOVE_SPEED: float = 5.2
const HARVEST_INTERVAL: float = 0.36
const THINK_INTERVAL: float = 0.25

var bot_active: bool = true
var mode: int = Mode.AUTO
var team_id: int = 0
var min_z: int = 1
var max_z: int = 12
var held_type: int = ItemData.Type.NONE
var held_count: int = 0
var facing: Vector3 = Vector3.RIGHT

var _grid: GridManager
var _tracks: TrackSystem
var _train: TrainManager
var _items_root: Node3D

var _target_pos: Vector3 = Vector3.ZERO
var _has_target: bool = false
var _think_timer: float = 0.0
var _harvest_timer: float = 0.0
var _walk_phase: float = 0.0
var _held_anchor: Node3D
var _char_parts: Dictionary = {}

func setup(grid: GridManager, tracks: TrackSystem, train: TrainManager, items_root: Node3D, p_team_id: int = 0, p_min_z: int = 1, p_max_z: int = 12) -> void:
	_grid = grid
	_tracks = tracks
	_train = train
	_items_root = items_root
	team_id = p_team_id
	min_z = p_min_z
	max_z = p_max_z
	_build_visual()
	if team_id == 0:
		EventBus.bot_mode_changed.emit(bot_active, get_mode_name())

func set_active(active: bool) -> void:
	bot_active = active
	visible = active
	EventBus.bot_mode_changed.emit(bot_active, get_mode_name())

func set_mode(new_mode: int) -> void:
	mode = new_mode
	if not bot_active:
		bot_active = true
		visible = true
	EventBus.bot_mode_changed.emit(bot_active, get_mode_name())

func get_mode_name() -> String:
	match mode:
		Mode.WOOD:
			return "나무"
		Mode.IRON:
			return "철"
		Mode.TRACK:
			return "선로"
		Mode.WATER:
			return "물"
		_:
			return "자동"

func _build_visual() -> void:
	var bot_col := Color(0.24, 0.84, 0.62)
	if team_id == 1:
		bot_col = Color(0.20, 0.68, 0.92)
	elif team_id == 2:
		bot_col = Color(0.92, 0.36, 0.24)
	_char_parts = VoxelArt.build_character(bot_col, true)
	add_child(_char_parts["root"])

	_held_anchor = Node3D.new()
	_held_anchor.position = Vector3(0, 0.56, -0.32)
	add_child(_held_anchor)

func _physics_process(delta: float) -> void:
	if not bot_active or _grid == null or _train == null:
		return
	if GameState.is_game_over or GameState.is_stage_clear:
		return

	_think_timer -= delta
	if _think_timer <= 0.0:
		_think_timer = THINK_INTERVAL
		_decide_and_act(delta)

	var moving := false
	if _has_target:
		var diff := _target_pos - position
		diff.y = 0.0
		if diff.length() > 0.25:
			moving = true
			var dir := diff.normalized()
			facing = dir
			look_at(position + facing, Vector3.UP)
			_move_step(dir * MOVE_SPEED * delta)

	_animate_bot(delta, moving)

func _animate_bot(delta: float, moving: bool) -> void:
	if _char_parts.is_empty():
		return
	var l_leg: Node3D = _char_parts["left_leg"]
	var r_leg: Node3D = _char_parts["right_leg"]
	var body: Node3D = _char_parts["body"]
	if moving:
		_walk_phase += delta * 12.0
		var sw: float = sin(_walk_phase) * 0.48
		l_leg.rotation.x = sw
		r_leg.rotation.x = -sw
		body.position.y = 0.24 + absf(sin(_walk_phase)) * 0.05
	else:
		l_leg.rotation.x = lerpf(l_leg.rotation.x, 0.0, 12.0 * delta)
		r_leg.rotation.x = lerpf(r_leg.rotation.x, 0.0, 12.0 * delta)
		body.position.y = 0.24

func _move_step(step: Vector3) -> void:
	var try_x := position + Vector3(step.x, 0, 0)
	if _can_stand(try_x):
		position.x = try_x.x
	var try_z := position + Vector3(0, 0, step.z)
	if _can_stand(try_z):
		position.z = try_z.z

func _can_stand(pos: Vector3) -> bool:
	var cell := _grid.world_to_grid(pos)
	return _grid.in_bounds(cell) and _grid.is_walkable(cell)

func _resolve_effective_mode() -> int:
	if mode != Mode.AUTO:
		return mode
	if _train.on_fire or _train.heat > 72.0:
		return Mode.WATER
	if (_train.track_count > 0 or held_type == ItemData.Type.TRACK) and float(_tracks.track_path.size()) - _train.head_dist < 6.0:
		return Mode.TRACK
	if _train.wood_count <= _train.iron_count:
		return Mode.WOOD
	return Mode.IRON

func _decide_and_act(step_dt: float) -> void:
	var role := _resolve_effective_mode()
	match role:
		Mode.WATER:
			_act_water()
		Mode.TRACK:
			_act_track()
		Mode.WOOD:
			_act_resource(ItemData.Type.WOOD, ItemData.Type.AXE, GridManager.TileType.TREE, step_dt)
		Mode.IRON:
			_act_resource(ItemData.Type.IRON, ItemData.Type.PICKAXE, GridManager.TileType.IRON, step_dt)

func _act_water() -> void:
	if held_type == ItemData.Type.BUCKET_WATER:
		var eng_pos := _train.get_engine_pos()
		_set_target(eng_pos)
		if position.distance_to(eng_pos) < 2.0:
			_train.cool_down()
			held_type = ItemData.Type.BUCKET_EMPTY
			_refresh_held_visual()
		return

	if held_type == ItemData.Type.BUCKET_EMPTY:
		var water_cell := _find_nearest_tile(GridManager.TileType.WATER)
		if water_cell.x >= 0:
			var adj := _find_walkable_adjacent(water_cell)
			if adj.x >= 0:
				var w_pos := _grid.grid_to_world(adj)
				_set_target(w_pos)
				if position.distance_to(w_pos) < 0.7:
					held_type = ItemData.Type.BUCKET_WATER
					_refresh_held_visual()
		return

	_ensure_pickup_item(ItemData.Type.BUCKET_WATER, ItemData.Type.BUCKET_EMPTY)

func _act_track() -> void:
	if held_type == ItemData.Type.TRACK:
		var next_cell := _find_next_track_cell()
		if next_cell.x >= 0:
			var adj := _find_walkable_adjacent(next_cell)
			var dest := _grid.grid_to_world(adj if adj.x >= 0 else next_cell)
			_set_target(dest)
			if position.distance_to(_grid.grid_to_world(next_cell)) < 1.75:
				if _tracks.append_track(next_cell, _grid):
					_consume_held(1)
		return

	if held_type != ItemData.Type.NONE:
		_drop_held()

	if _train.track_count > 0:
		var crafter_pos := _train.get_crafter_pos()
		_set_target(crafter_pos)
		if position.distance_to(crafter_pos) < 1.9:
			if _train.take_track():
				held_type = ItemData.Type.TRACK
				held_count = 1
				_refresh_held_visual()
		return

	_ensure_pickup_item(ItemData.Type.TRACK, ItemData.Type.NONE)

func _act_resource(res_type: int, tool_type: int, tile_type: int, step_dt: float) -> void:
	if held_type == res_type:
		var stor_pos := _train.get_storage_pos()
		_set_target(stor_pos)
		if position.distance_to(stor_pos) < 1.9:
			if _train.deposit_resource(res_type):
				_consume_held(1)
		return

	var dropped := _find_nearest_item(res_type)
	if dropped != null and (held_type == ItemData.Type.NONE or position.distance_to(dropped.position) < 4.5):
		if held_type != ItemData.Type.NONE and held_type != res_type:
			_drop_held()
		_set_target(dropped.position)
		if position.distance_to(dropped.position) < 1.2:
			_pickup_item(dropped)
		return

	if held_type != tool_type:
		_ensure_pickup_item(tool_type, ItemData.Type.NONE)
		return

	var res_cell := _find_nearest_tile(tile_type)
	if res_cell.x >= 0:
		var adj := _find_walkable_adjacent(res_cell)
		if adj.x >= 0:
			var adj_world := _grid.grid_to_world(adj)
			_set_target(adj_world)
			if position.distance_to(adj_world) < 0.75:
				_harvest_timer += step_dt
				if _harvest_timer >= HARVEST_INTERVAL:
					_harvest_timer = 0.0
					if _char_parts.has("right_arm"):
						(_char_parts["right_arm"] as Node3D).rotation.x = -1.0
					var drop := _grid.damage_resource(res_cell, tool_type)
					if drop != ItemData.Type.NONE:
						_spawn_dropped_item(drop, 1, _grid.grid_to_world(res_cell) + Vector3(0, 0.15, 0))

func _ensure_pickup_item(primary: int, secondary: int) -> void:
	var item := _find_nearest_item(primary)
	if item == null and secondary != ItemData.Type.NONE:
		item = _find_nearest_item(secondary)
	if item == null:
		_has_target = false
		return
	if held_type != ItemData.Type.NONE and held_type != item.item_type:
		_drop_held()
	_set_target(item.position)
	if position.distance_to(item.position) < 1.2:
		_pickup_item(item)

func _find_nearest_item(target_type: int) -> DroppedItem:
	if _items_root == null:
		return null
	var best: DroppedItem = null
	var best_d: float = 9999.0
	for c in _items_root.get_children():
		if c is DroppedItem and not c.is_flying and c.item_type == target_type:
			var item_cell := _grid.world_to_grid(c.position)
			if item_cell.y < min_z or item_cell.y > max_z:
				continue
			var d := position.distance_to(c.position)
			if d < best_d:
				best_d = d
				best = c
	return best

func _find_nearest_tile(target_tile: int) -> Vector2i:
	var me := _grid.world_to_grid(position)
	var best := Vector2i(-1, -1)
	var best_d := 99999
	for pos: Vector2i in _grid.tiles.keys():
		if pos.y < min_z or pos.y > max_z:
			continue
		if _grid.get_tile_type(pos) == target_tile:
			var d := absi(pos.x - me.x) + absi(pos.y - me.y)
			if d < best_d and _find_walkable_adjacent(pos).x >= 0:
				best_d = d
				best = pos
	return best

func _find_walkable_adjacent(cell: Vector2i) -> Vector2i:
	var me := _grid.world_to_grid(position)
	var best := Vector2i(-1, -1)
	var best_d := 99999
	for d in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
		var nxt: Vector2i = cell + d
		if _grid.in_bounds(nxt) and _grid.is_walkable(nxt):
			var dist := absi(nxt.x - me.x) + absi(nxt.y - me.y)
			if dist < best_d:
				best_d = dist
				best = nxt
	return best

func _find_next_track_cell() -> Vector2i:
	if _tracks.track_path.is_empty():
		return Vector2i(-1, -1)
	var last: Vector2i = _tracks.track_path.back()
	for d in [Vector2i.RIGHT, Vector2i.DOWN, Vector2i.UP, Vector2i.LEFT]:
		var cand: Vector2i = last + d
		if _tracks.can_append_track(cand, _grid):
			return cand
	return Vector2i(-1, -1)

func _pickup_item(item: DroppedItem) -> void:
	held_type = item.item_type
	held_count = 1
	item.count -= 1
	if item.count <= 0:
		item.queue_free()
	else:
		item.setup(item.item_type, item.count, _grid, _train)
	_refresh_held_visual()

func _drop_held() -> void:
	if held_type == ItemData.Type.NONE:
		return
	var cell := _grid.world_to_grid(position)
	_spawn_dropped_item(held_type, held_count, _grid.grid_to_world(cell) + Vector3(0, 0.12, 0))
	held_type = ItemData.Type.NONE
	held_count = 0
	_refresh_held_visual()

func _consume_held(amount: int) -> void:
	held_count -= amount
	if held_count <= 0:
		held_type = ItemData.Type.NONE
		held_count = 0
	_refresh_held_visual()

func _spawn_dropped_item(p_type: int, p_count: int, world_pos: Vector3) -> void:
	if _items_root == null:
		return
	var item := DroppedItem.new()
	item.position = world_pos
	_items_root.add_child(item)
	item.setup(p_type, p_count, _grid, _train)

func _set_target(pos: Vector3) -> void:
	_target_pos = pos
	_has_target = true

func _refresh_held_visual() -> void:
	if _held_anchor == null:
		return
	for c in _held_anchor.get_children():
		c.queue_free()
	if held_type == ItemData.Type.NONE:
		return
	var model := VoxelArt.build_item_model(held_type, held_count)
	_held_anchor.add_child(model)

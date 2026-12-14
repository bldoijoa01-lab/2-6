class_name TrackSystem
extends Node3D

var team_id: int = 0
var track_path: Array[Vector2i] = []
var _nodes: Dictionary = {} # Vector2i -> Node3D
var _wood_mat: StandardMaterial3D
var _rail_mat: StandardMaterial3D

func _ready() -> void:
	_wood_mat = StandardMaterial3D.new()
	_wood_mat.albedo_color = Color(0.45, 0.29, 0.16)
	_rail_mat = StandardMaterial3D.new()
	_rail_mat.albedo_color = Color(0.74, 0.78, 0.84)
	_rail_mat.metallic = 0.4

func reset_initial_tracks(grid: GridManager, start_row: int = 6) -> void:
	for child in get_children():
		child.queue_free()
	_nodes.clear()
	track_path.clear()

	for x in range(1, 9):
		var pos := Vector2i(x, start_row)
		track_path.append(pos)
		_spawn_track_visual(pos, grid)
	_refresh_orientations()

func has_track(pos: Vector2i) -> bool:
	return pos in track_path

func can_append_track(pos: Vector2i, grid: GridManager) -> bool:
	if track_path.is_empty():
		return false
	if pos in track_path:
		return false
	if not grid.can_place_track(pos):
		return false
	var last: Vector2i = track_path.back()
	return absi(pos.x - last.x) + absi(pos.y - last.y) == 1

func append_track(pos: Vector2i, grid: GridManager) -> bool:
	if not can_append_track(pos, grid):
		return false
	track_path.append(pos)
	_spawn_track_visual(pos, grid)
	_refresh_orientations()
	SfxManager.play("track")
	EventBus.camera_shake_requested.emit(0.08)
	var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
	if fx != null:
		fx.spawn_burst(grid.grid_to_world(pos), Color(0.65, 0.55, 0.35), 4, 2.5)
	EventBus.track_placed.emit(pos)
	if grid.get_tile_type(pos) == GridManager.TileType.END_STATION:
		if team_id == 0:
			EventBus.station_reached.emit()
		else:
			EventBus.team_station_reached.emit(team_id)
	return true

func _spawn_track_visual(pos: Vector2i, grid: GridManager) -> void:
	var root := Node3D.new()
	root.position = grid.grid_to_world(pos) + Vector3(0, 0.03, 0)
	add_child(root)
	_nodes[pos] = root

func _refresh_orientations() -> void:
	for i in range(track_path.size()):
		var pos := track_path[i]
		var node: Node3D = _nodes.get(pos)
		if node == null:
			continue
		for c in node.get_children():
			c.queue_free()

		var prev_dir := Vector2i.RIGHT
		var next_dir := Vector2i.RIGHT
		if i > 0:
			prev_dir = pos - track_path[i - 1]
		if i < track_path.size() - 1:
			next_dir = track_path[i + 1] - pos
		else:
			next_dir = prev_dir

		_build_track_segment(node, prev_dir, next_dir)

func _build_track_segment(root: Node3D, prev_dir: Vector2i, next_dir: Vector2i) -> void:
	# Sleepers
	for off in [-0.28, 0.0, 0.28]:
		var sleeper := MeshInstance3D.new()
		var s_box := BoxMesh.new()
		if prev_dir.y != 0 and next_dir.y != 0:
			s_box.size = Vector3(0.68, 0.05, 0.14)
			sleeper.position = Vector3(0, 0.01, off)
		else:
			s_box.size = Vector3(0.14, 0.05, 0.68)
			sleeper.position = Vector3(off, 0.01, 0)
		sleeper.mesh = s_box
		sleeper.material_override = _wood_mat
		root.add_child(sleeper)

	# Straight or corner rails
	if prev_dir == next_dir:
		var vertical := (next_dir.y != 0)
		for side in [-0.22, 0.22]:
			var rail := MeshInstance3D.new()
			var r_box := BoxMesh.new()
			if vertical:
				r_box.size = Vector3(0.08, 0.07, 1.0)
				rail.position = Vector3(side, 0.06, 0)
			else:
				r_box.size = Vector3(1.0, 0.07, 0.08)
				rail.position = Vector3(0, 0.06, side)
			rail.mesh = r_box
			rail.material_override = _rail_mat
			root.add_child(rail)
	else:
		# Corner connector hub
		var hub := MeshInstance3D.new()
		var h_box := BoxMesh.new()
		h_box.size = Vector3(0.56, 0.07, 0.56)
		hub.mesh = h_box
		hub.material_override = _rail_mat
		hub.position = Vector3(0, 0.05, 0)
		root.add_child(hub)

func sample_pose(dist: float, grid: GridManager) -> Dictionary:
	if track_path.is_empty():
		return {"pos": Vector3.ZERO, "dir": Vector3.RIGHT, "finished": true}

	var max_dist := float(track_path.size() - 1)
	if dist >= max_dist:
		var last_pos := grid.grid_to_world(track_path.back())
		var prev_pos := grid.grid_to_world(track_path[maxi(0, track_path.size() - 2)])
		var d := (last_pos - prev_pos).normalized()
		if d.length_squared() < 0.01:
			d = Vector3.RIGHT
		return {"pos": last_pos + d * (dist - max_dist), "dir": d, "finished": true}

	var clamped := maxf(0.0, dist)
	var idx := mini(int(floor(clamped)), track_path.size() - 2)
	var frac := clamped - float(idx)
	var p0 := grid.grid_to_world(track_path[idx])
	var p1 := grid.grid_to_world(track_path[idx + 1])
	var dir := (p1 - p0).normalized()
	return {"pos": p0.lerp(p1, frac), "dir": dir, "finished": false}

class_name TrainManager
extends Node3D

const WAGON_SPACING: float = 1.15
const FIRE_LIMIT: float = 14.0

var team_id: int = 0
var head_dist: float = 7.0
var base_speed: float = 0.34
var heat_mult: float = 1.0

var heat: float = 0.0
var on_fire: bool = false
var fire_timer: float = 0.0

var wood_count: int = 0
var iron_count: int = 0
var track_count: int = 1
var craft_timer: float = 0.0

var max_storage: int = 4
var max_tracks: int = 4
var craft_time: float = 2.2

var tank_water: float = 0.0
var dynamite_ready: bool = false
var dynamite_timer: float = 0.0
var dynamite_interval: float = 14.0

var _grid: GridManager
var _tracks: TrackSystem
var _wagon_nodes: Array[Node3D] = []
var _wagon_by_type: Dictionary = {}
var _flame_node: MeshInstance3D

func setup(grid: GridManager, tracks: TrackSystem, stage: int, biome: int = BiomeData.Biome.GRASSLAND, p_team_id: int = 0) -> void:
	_grid = grid
	_tracks = tracks
	team_id = p_team_id
	head_dist = 7.0
	base_speed = 0.32 + float(stage - 1) * 0.05
	var cfg: Dictionary = BiomeData.get_config(biome)
	heat_mult = float(cfg["heat_mult"])

	heat = 0.0
	on_fire = false
	fire_timer = 0.0
	wood_count = 1
	iron_count = 1
	track_count = 1
	craft_timer = 0.0
	tank_water = 100.0 if (team_id == 0 and GameState.find_wagon_index("tank") != -1) else 0.0
	dynamite_ready = (team_id == 0 and GameState.find_wagon_index("dynamite") != -1)
	dynamite_timer = 0.0

	_configure_wagon_stats()
	_build_wagons()
	_update_transforms()
	_emit_hud()

func _get_active_wagons() -> Array[Dictionary]:
	if team_id != 0:
		return [
			{"type": "engine", "level": 1},
			{"type": "storage", "level": 1},
			{"type": "crafter", "level": 1},
		]
	return GameState.wagons

func _configure_wagon_stats() -> void:
	max_storage = 4
	max_tracks = 4
	craft_time = 2.2
	dynamite_interval = 14.0

	for w in _get_active_wagons():
		var t: String = String(w["type"])
		var lvl: int = int(w["level"])
		if t == "storage":
			max_storage = 4 + (lvl - 1) * 2
		elif t == "crafter":
			craft_time = maxf(0.9, 2.2 - float(lvl - 1) * 0.6)
			max_tracks = 4 + (lvl - 1)
		elif t == "dynamite":
			dynamite_interval = maxf(6.0, 14.0 - float(lvl - 1) * 3.0)

func _build_wagons() -> void:
	for c in get_children():
		c.queue_free()
	_wagon_nodes.clear()
	_wagon_by_type.clear()
	_flame_node = null

	for w in _get_active_wagons():
		var t: String = String(w["type"])
		var node: Node3D = null
		match t:
			"engine":
				var eng_col := Color(0.86, 0.24, 0.20)
				if team_id == 1:
					eng_col = Color(0.20, 0.50, 0.92)
				node = _make_wagon_box(eng_col, Vector3(0.85, 0.72, 0.72))
				var chimney := MeshInstance3D.new()
				var c_box := BoxMesh.new()
				c_box.size = Vector3(0.24, 0.42, 0.24)
				chimney.mesh = c_box
				chimney.material_override = _make_mat(Color(0.18, 0.18, 0.20))
				chimney.position = Vector3(0.2, 0.52, 0)
				node.add_child(chimney)

				_flame_node = MeshInstance3D.new()
				var f_box := BoxMesh.new()
				f_box.size = Vector3(0.45, 0.6, 0.45)
				_flame_node.mesh = f_box
				_flame_node.material_override = _make_mat(Color(1.0, 0.55, 0.08))
				_flame_node.position = Vector3(0, 0.75, 0)
				_flame_node.visible = false
				node.add_child(_flame_node)
			"storage":
				node = _make_wagon_box(Color(0.55, 0.36, 0.20), Vector3(0.82, 0.46, 0.70))
			"crafter":
				node = _make_wagon_box(Color(0.28, 0.52, 0.78), Vector3(0.82, 0.56, 0.70))
			"tank":
				node = _make_wagon_box(Color(0.22, 0.68, 0.90), Vector3(0.82, 0.60, 0.70))
			"dynamite":
				node = _make_wagon_box(Color(0.88, 0.42, 0.16), Vector3(0.82, 0.52, 0.70))
			_:
				node = _make_wagon_box(Color(0.5, 0.5, 0.5), Vector3(0.8, 0.5, 0.7))

		add_child(node)
		_wagon_nodes.append(node)
		_wagon_by_type[t] = node

func _make_wagon_box(col: Color, sz: Vector3) -> Node3D:
	var root := Node3D.new()
	var body := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = sz
	body.mesh = box
	body.material_override = _make_mat(col)
	body.position = Vector3(0, sz.y * 0.5 + 0.12, 0)
	root.add_child(body)
	return root

func _make_mat(col: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	return mat

func _process(delta: float) -> void:
	if _grid == null or _tracks == null:
		return
	if GameState.is_game_over or GameState.is_stage_clear:
		return

	head_dist += base_speed * delta
	base_speed += 0.002 * delta
	_update_transforms()

	if head_dist > float(_tracks.track_path.size() - 1) + 0.45:
		if team_id == 0:
			EventBus.train_derailed.emit("선로 끝에서 기차가 탈선했습니다!")
		else:
			EventBus.team_derailed.emit(team_id, "선로 끝 탈선")
		return

	# Passive Water Tank cooling
	if has_wagon("tank") and tank_water > 0.0 and (on_fire or heat > 35.0):
		tank_water = maxf(0.0, tank_water - 10.0 * delta)
		heat = maxf(0.0, heat - 14.0 * delta)
		if on_fire and heat < 80.0:
			on_fire = false
			fire_timer = 0.0
			if _flame_node != null:
				_flame_node.visible = false

	# Engine heat & fire
	if not on_fire:
		heat = minf(100.0, heat + 3.4 * heat_mult * delta)
		if heat >= 100.0:
			on_fire = true
			fire_timer = 0.0
	else:
		fire_timer += delta
		if _flame_node != null:
			_flame_node.visible = true
			_flame_node.scale = Vector3.ONE * (0.9 + 0.25 * sin(Time.get_ticks_msec() * 0.02))
		if fire_timer >= FIRE_LIMIT:
			if team_id == 0:
				EventBus.train_derailed.emit("엔진 과열 화재로 기차가 멈췄습니다!")
			else:
				EventBus.team_derailed.emit(team_id, "엔진 화재")
			return

	# Crafter production
	if wood_count >= 1 and iron_count >= 1 and track_count < max_tracks:
		craft_timer += delta
		if craft_timer >= craft_time:
			craft_timer = 0.0
			wood_count -= 1
			iron_count -= 1
			track_count += 1
	else:
		craft_timer = 0.0

	# Dynamite wagon production
	if has_wagon("dynamite") and not dynamite_ready:
		dynamite_timer += delta
		if dynamite_timer >= dynamite_interval:
			dynamite_timer = 0.0
			dynamite_ready = true

	_emit_hud()

func _update_transforms() -> void:
	for i in range(_wagon_nodes.size()):
		var n: Node3D = _wagon_nodes[i]
		if n == null:
			continue
		var pose: Dictionary = _tracks.sample_pose(head_dist - float(i) * WAGON_SPACING, _grid)
		n.position = pose["pos"]
		var dir: Vector3 = pose["dir"]
		if dir.length_squared() > 0.01:
			n.look_at(n.position + dir, Vector3.UP)

func _emit_hud() -> void:
	if team_id == 0:
		EventBus.train_heat_changed.emit(heat, on_fire)
		EventBus.train_progress_changed.emit(head_dist, 40.0)
		EventBus.wagon_inventory_changed.emit(wood_count, iron_count, track_count, craft_timer / craft_time)
	else:
		EventBus.versus_status_changed.emit(team_id, head_dist, heat, on_fire, wood_count, iron_count, track_count)

func deposit_resource(item_type: int) -> bool:
	if item_type == ItemData.Type.WOOD and wood_count < max_storage:
		wood_count += 1
		_emit_hud()
		return true
	if item_type == ItemData.Type.IRON and iron_count < max_storage:
		iron_count += 1
		_emit_hud()
		return true
	return false

func take_track() -> bool:
	if track_count > 0:
		track_count -= 1
		_emit_hud()
		return true
	return false

func refill_tank() -> bool:
	if not has_wagon("tank"):
		return false
	tank_water = 100.0
	return true

func take_dynamite() -> bool:
	if not has_wagon("dynamite") or not dynamite_ready:
		return false
	dynamite_ready = false
	dynamite_timer = 0.0
	return true

func cool_down() -> void:
	heat = 0.0
	on_fire = false
	fire_timer = 0.0
	if _flame_node != null:
		_flame_node.visible = false
	_emit_hud()

func has_wagon(w_type: String) -> bool:
	return _wagon_by_type.has(w_type)

func get_wagon_pos(w_type: String) -> Vector3:
	if _wagon_by_type.has(w_type):
		return (_wagon_by_type[w_type] as Node3D).position
	return Vector3.ZERO

func get_engine_pos() -> Vector3:
	return get_wagon_pos("engine")

func get_storage_pos() -> Vector3:
	return get_wagon_pos("storage")

func get_crafter_pos() -> Vector3:
	return get_wagon_pos("crafter")

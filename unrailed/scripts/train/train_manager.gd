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
var _all_wheels: Array[Node3D] = []
var _cargo_roots: Dictionary = {}
var _flame_node: MeshInstance3D
var _smoke_timer: float = 0.0
var _last_cargo_sig: String = ""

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
	_last_cargo_sig = ""

	_configure_wagon_stats()
	_build_wagons()
	_update_transforms()
	_refresh_cargo_visuals()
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
	_all_wheels.clear()
	_cargo_roots.clear()
	_flame_node = null

	var eng_col := Color(0.86, 0.24, 0.20)
	if team_id == 1:
		eng_col = Color(0.20, 0.50, 0.92)

	for w in _get_active_wagons():
		var t: String = String(w["type"])
		var built: Dictionary = VoxelArt.build_wagon(t, eng_col)
		var node: Node3D = built["root"]
		add_child(node)
		_wagon_nodes.append(node)
		_wagon_by_type[t] = node
		_cargo_roots[t] = built["cargo_root"]
		var w_list: Array = built["wheels"]
		for wh in w_list:
			_all_wheels.append(wh as Node3D)
		if t == "engine":
			_flame_node = built["flame"]

func _process(delta: float) -> void:
	if _grid == null or _tracks == null:
		return
	if GameState.is_game_over or GameState.is_stage_clear:
		return

	head_dist += base_speed * delta
	base_speed += 0.002 * delta
	_update_transforms()

	# Spin wagon wheels
	for wh in _all_wheels:
		if is_instance_valid(wh):
			wh.rotation.x = -head_dist * 4.5

	# Engine chimney smoke puffs
	_smoke_timer -= delta
	if _smoke_timer <= 0.0:
		_smoke_timer = 0.24 if not on_fire else 0.12
		var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
		var eng := _wagon_by_type.get("engine") as Node3D
		if fx != null and eng != null:
			var smoke_col := Color(0.95, 0.42, 0.12) if on_fire else (Color(0.35, 0.35, 0.38) if heat > 65.0 else Color(0.90, 0.92, 0.96))
			fx.spawn_burst(eng.position + Vector3(0, 1.05, 0), smoke_col, 2, 1.6)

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

	_refresh_cargo_visuals()
	_emit_hud()

func _refresh_cargo_visuals() -> void:
	var sig := "%d_%d_%d_%d_%s" % [wood_count, iron_count, track_count, int(tank_water * 0.1), str(dynamite_ready)]
	if sig == _last_cargo_sig:
		return
	_last_cargo_sig = sig

	if _cargo_roots.has("storage"):
		var sr: Node3D = _cargo_roots["storage"]
		for c in sr.get_children():
			c.queue_free()
		for i in range(mini(wood_count, 4)):
			VoxelArt.add_box(sr, Vector3(0.24, 0.10, 0.56), Vector3(-0.16, 0.06 + float(i) * 0.11, 0), VoxelArt.mat(Color(0.58, 0.36, 0.18)))
		for i in range(mini(iron_count, 4)):
			VoxelArt.add_box(sr, Vector3(0.24, 0.10, 0.52), Vector3(0.16, 0.06 + float(i) * 0.11, 0), VoxelArt.mat(Color(0.78, 0.84, 0.92), 0.35, 0.65))

	if _cargo_roots.has("crafter"):
		var cr: Node3D = _cargo_roots["crafter"]
		for c in cr.get_children():
			c.queue_free()
		for i in range(mini(track_count, 4)):
			var tr := VoxelArt.build_item_model(ItemData.Type.TRACK, 1)
			tr.position = Vector3(0, 0.14 + float(i) * 0.12, -0.14)
			cr.add_child(tr)

	if _cargo_roots.has("tank"):
		var tr_root: Node3D = _cargo_roots["tank"]
		for c in tr_root.get_children():
			c.queue_free()
		var h_frac: float = clampf(tank_water / 100.0, 0.05, 1.0)
		VoxelArt.add_box(tr_root, Vector3(0.54, 0.38 * h_frac, 0.60), Vector3(0, 0.04 + 0.19 * h_frac, 0), VoxelArt.mat(Color(0.15, 0.68, 1.0), 0.2, 0.0, Color(0.08, 0.38, 0.82)))

	if _cargo_roots.has("dynamite"):
		var dr: Node3D = _cargo_roots["dynamite"]
		for c in dr.get_children():
			c.queue_free()
		if dynamite_ready:
			var dyn := VoxelArt.build_item_model(ItemData.Type.DYNAMITE, 1)
			dyn.position = Vector3(0, 0.25, 0)
			dr.add_child(dyn)

func _update_transforms() -> void:
	for i in range(_wagon_nodes.size()):
		var n: Node3D = _wagon_nodes[i]
		if n == null:
			continue
		var pose: Dictionary = _tracks.sample_pose(head_dist - float(i) * WAGON_SPACING, _grid)
		n.position = pose["pos"]
		if i == 0:
			n.position.y += 0.025 * absf(sin(head_dist * 6.0))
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
		_refresh_cargo_visuals()
		_emit_hud()
		return true
	if item_type == ItemData.Type.IRON and iron_count < max_storage:
		iron_count += 1
		_refresh_cargo_visuals()
		_emit_hud()
		return true
	return false

func take_track() -> bool:
	if track_count > 0:
		track_count -= 1
		_refresh_cargo_visuals()
		_emit_hud()
		return true
	return false

func refill_tank() -> bool:
	if not has_wagon("tank"):
		return false
	tank_water = 100.0
	_refresh_cargo_visuals()
	return true

func take_dynamite() -> bool:
	if not has_wagon("dynamite") or not dynamite_ready:
		return false
	dynamite_ready = false
	dynamite_timer = 0.0
	_refresh_cargo_visuals()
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

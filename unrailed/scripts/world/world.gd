extends Node3D

var _grid: GridManager
var _tracks: TrackSystem
var _train: TrainManager
var _tracks_red: TrackSystem
var _train_red: TrainManager
var _fx: FxManager
var _boss: BossManager
var _players_root: Node3D
var _items_root: Node3D
var _remote_root: Node3D
var _p1: Player
var _bot: AIBot
var _p2_spawned: bool = false
var _shake_amount: float = 0.0
var _remote_avatars: Dictionary = {}

@onready var _camera_rig: Node3D = $CameraRig
@onready var _camera: Camera3D = $CameraRig/Camera3D
@onready var _world_env: WorldEnvironment = $WorldEnvironment
@onready var _hud: CanvasLayer = $HUD

func _ready() -> void:
	_grid = GridManager.new()
	_grid.name = "GridManager"
	add_child(_grid)

	_tracks = TrackSystem.new()
	_tracks.name = "TrackSystem"
	add_child(_tracks)

	_train = TrainManager.new()
	_train.name = "TrainManager"
	add_child(_train)

	_tracks_red = TrackSystem.new()
	_tracks_red.name = "TrackSystemRed"
	add_child(_tracks_red)

	_train_red = TrainManager.new()
	_train_red.name = "TrainManagerRed"
	add_child(_train_red)

	_fx = FxManager.new()
	_fx.name = "FxManager"
	_fx.add_to_group("fx_manager")
	add_child(_fx)

	_boss = BossManager.new()
	_boss.name = "BossManager"
	add_child(_boss)

	_players_root = Node3D.new()
	_players_root.name = "Players"
	add_child(_players_root)

	_remote_root = Node3D.new()
	_remote_root.name = "RemotePlayers"
	add_child(_remote_root)

	_items_root = Node3D.new()
	_items_root.name = "DroppedItems"
	add_child(_items_root)

	EventBus.station_reached.connect(_on_station_reached)
	EventBus.train_derailed.connect(_on_train_derailed)
	EventBus.team_station_reached.connect(_on_team_station_reached)
	EventBus.team_derailed.connect(_on_team_derailed)
	EventBus.camera_shake_requested.connect(_on_camera_shake)
	NetManager.remote_event_received.connect(_on_remote_event)
	_hud.restart_requested.connect(_restart_current_mode)
	_hud.next_biome_selected.connect(_start_next_biome)
	_hud.mode_selected.connect(set_game_mode)

	_boss.setup(_grid, _tracks, _train)
	if GameState.is_versus():
		_start_versus_stage(GameState.current_biome)
	else:
		_start_stage(GameState.stage, GameState.current_biome)

func set_game_mode(new_mode: int) -> void:
	GameState.game_mode = new_mode
	GameState.reset_full_run()
	GameState.game_mode = new_mode
	if GameState.is_versus():
		_start_versus_stage(BiomeData.Biome.GRASSLAND)
	else:
		_start_stage(1, BiomeData.Biome.GRASSLAND)

func _clear_entities() -> void:
	for c in _players_root.get_children():
		c.queue_free()
	for c in _items_root.get_children():
		c.queue_free()
	_p1 = null
	_bot = null

func _start_stage(stage_num: int, biome: int) -> void:
	GameState.stage = stage_num
	GameState.current_biome = biome
	GameState.reset_run_flags()
	_p2_spawned = false

	var cfg: Dictionary = BiomeData.get_config(biome)
	var cols: Dictionary = cfg["colors"]
	if _world_env != null and _world_env.environment != null:
		_world_env.environment.background_color = cols["sky"]

	_clear_entities()
	_tracks_red.visible = false
	_train_red.visible = false
	_train_red.set_process(false)
	_tracks.team_id = 0

	if _camera != null:
		_camera.position = Vector3(0, 15.5, 13.5)

	var bolt_pos: Vector2i = _grid.generate_stage(stage_num, biome)
	_tracks.reset_initial_tracks(_grid, 6)
	_train.setup(_grid, _tracks, stage_num, biome, 0)
	_boss.clear_boss()
	if stage_num % 2 == 0:
		_boss.spawn_boss(stage_num)

	_p1 = _spawn_player(1, Vector2i(5, 7), _tracks, _train, 0)
	_bot = _spawn_bot(Vector2i(4, 5), _tracks, _train, 0, 1, 12)
	_spawn_starter_items(6, bolt_pos)

	_camera_rig.position = Vector3(8.0, 0.0, 6.5)
	_hud.refresh_stage(stage_num, biome)

func _start_versus_stage(biome: int) -> void:
	GameState.stage = 1
	GameState.current_biome = biome
	GameState.reset_run_flags()
	_p2_spawned = (GameState.game_mode == GameState.GameMode.VERSUS_2V2)

	var cfg: Dictionary = BiomeData.get_config(biome)
	var cols: Dictionary = cfg["colors"]
	if _world_env != null and _world_env.environment != null:
		_world_env.environment.background_color = cols["sky"]

	_clear_entities()
	_boss.clear_boss()
	_tracks.team_id = 1
	_tracks_red.team_id = 2
	_tracks_red.visible = true
	_train_red.visible = true
	_train_red.set_process(true)

	if _camera != null:
		_camera.position = Vector3(0, 17.5, 15.2)

	_grid.generate_versus_stage(biome)
	_tracks.reset_initial_tracks(_grid, 3)
	_tracks_red.reset_initial_tracks(_grid, 10)
	_train.setup(_grid, _tracks, 1, biome, 1)
	_train_red.setup(_grid, _tracks_red, 1, biome, 2)

	# Blue team (top lane z=1..6)
	_p1 = _spawn_player(1, Vector2i(5, 4), _tracks, _train, 1)
	if GameState.game_mode == GameState.GameMode.VERSUS_2V2:
		_bot = _spawn_bot(Vector2i(4, 2), _tracks, _train, 1, 1, 6)

	# Red team (bottom lane z=8..13)
	_spawn_bot(Vector2i(4, 9), _tracks_red, _train_red, 2, 8, 13)
	if GameState.game_mode == GameState.GameMode.VERSUS_2V2:
		_spawn_player(2, Vector2i(5, 11), _tracks_red, _train_red, 2)

	_spawn_starter_items(3, Vector2i(-1, -1))
	_spawn_starter_items(10, Vector2i(-1, -1))

	_camera_rig.position = Vector3(8.0, 0.0, 7.0)
	_hud.refresh_stage(1, biome)

func _spawn_player(p_id: int, cell: Vector2i, p_tracks: TrackSystem, p_train: TrainManager, p_team: int) -> Player:
	var p := Player.new()
	p.position = _grid.grid_to_world(cell)
	_players_root.add_child(p)
	p.setup(p_id, _grid, p_tracks, p_train, _items_root, p_team)
	return p

func _spawn_bot(cell: Vector2i, p_tracks: TrackSystem, p_train: TrainManager, p_team: int, min_z: int, max_z: int) -> AIBot:
	var b := AIBot.new()
	b.position = _grid.grid_to_world(cell)
	_players_root.add_child(b)
	b.setup(_grid, p_tracks, p_train, _items_root, p_team, min_z, max_z)
	return b

func _spawn_starter_items(center_row: int, bolt_pos: Vector2i) -> void:
	var starters := [
		{"type": ItemData.Type.AXE, "cell": Vector2i(5, center_row - 1)},
		{"type": ItemData.Type.PICKAXE, "cell": Vector2i(6, center_row - 1)},
		{"type": ItemData.Type.BUCKET_EMPTY, "cell": Vector2i(7, center_row - 1)},
		{"type": ItemData.Type.WOOD, "cell": Vector2i(6, center_row + 2)},
		{"type": ItemData.Type.IRON, "cell": Vector2i(7, center_row + 2)},
		{"type": ItemData.Type.TRACK, "cell": Vector2i(8, center_row + 1)},
	]
	if bolt_pos.x >= 0:
		starters.append({"type": ItemData.Type.BOLT, "cell": bolt_pos})
	for entry in starters:
		var cell: Vector2i = entry["cell"]
		if not _grid.in_bounds(cell):
			continue
		var item := DroppedItem.new()
		item.position = _grid.grid_to_world(cell) + Vector3(0, 0.12, 0)
		_items_root.add_child(item)
		item.setup(entry["type"], 1, _grid, _train)

func _process(delta: float) -> void:
	if Input.is_action_just_pressed("restart"):
		_restart_current_mode()
		return

	if Input.is_action_just_pressed("toggle_multiplayer"):
		_hud.toggle_multiplayer_modal()
	if not GameState.is_versus() and Input.is_action_just_pressed("debug_boss") and _boss != null and not _boss.active:
		_boss.spawn_boss(GameState.stage)

	if _bot != null:
		if Input.is_action_just_pressed("bot_toggle"):
			_bot.set_active(not _bot.bot_active)
		elif Input.is_action_just_pressed("bot_auto"):
			_bot.set_mode(AIBot.Mode.AUTO)
		elif Input.is_action_just_pressed("bot_wood"):
			_bot.set_mode(AIBot.Mode.WOOD)
		elif Input.is_action_just_pressed("bot_iron"):
			_bot.set_mode(AIBot.Mode.IRON)
		elif Input.is_action_just_pressed("bot_track"):
			_bot.set_mode(AIBot.Mode.TRACK)
		elif Input.is_action_just_pressed("bot_water"):
			_bot.set_mode(AIBot.Mode.WATER)

	if not _p2_spawned:
		for act in ["p2_up", "p2_down", "p2_left", "p2_right", "p2_action"]:
			if Input.is_action_just_pressed(act):
				_p2_spawned = true
				if GameState.is_versus():
					_spawn_player(2, Vector2i(5, 11), _tracks_red, _train_red, 2)
				else:
					_spawn_player(2, Vector2i(5, 5), _tracks, _train, 0)
				break

	if _p1 != null and NetManager.net_connected:
		NetManager.send_player_state(_p1.position, _p1.facing, _p1.held_type, _p1.held_count)
	_sync_remote_avatars(delta)

	var lead_x: float = _train.get_engine_pos().x
	if GameState.is_versus():
		lead_x = maxf(lead_x, _train_red.get_engine_pos().x)
	var base_z: float = 7.0 if GameState.is_versus() else 6.5
	var target_x: float = clampf(lead_x + 4.5, 8.0, float(GridManager.WIDTH - 9))
	_camera_rig.position.x = lerpf(_camera_rig.position.x, target_x, 3.0 * delta)
	_shake_amount = maxf(0.0, _shake_amount - 1.8 * delta)
	if _shake_amount > 0.001:
		_camera_rig.position.z = base_z + randf_range(-_shake_amount, _shake_amount)
		_camera_rig.position.y = randf_range(-_shake_amount * 0.6, _shake_amount * 0.6)
	else:
		_camera_rig.position.z = base_z
		_camera_rig.position.y = 0.0

	_push_broadcast(false)

func _push_broadcast(force: bool, winner_txt: String = "") -> void:
	var cfg: Dictionary = BiomeData.get_config(GameState.current_biome)
	var mode_str := "coop"
	if GameState.game_mode == GameState.GameMode.VERSUS_1V1:
		mode_str = "1v1"
	elif GameState.game_mode == GameState.GameMode.VERSUS_2V2:
		mode_str = "2v2"
	var status_str := "playing"
	if not winner_txt.is_empty():
		status_str = "ended"
	elif GameState.is_stage_clear:
		status_str = "shop"
	elif GameState.is_game_over:
		status_str = "derailed"

	var payload: Dictionary = {
		"mode": mode_str,
		"biome": String(cfg["name"]),
		"stage": GameState.stage,
		"status": status_str,
		"winner": winner_txt,
		"blue": {
			"pct": clampi(int((_train.head_dist / 40.0) * 100.0), 0, 100),
			"heat": int(_train.heat),
			"fire": _train.on_fire,
			"wood": _train.wood_count,
			"iron": _train.iron_count,
			"tracks": _train.track_count,
		},
		"boss": {
			"active": _boss != null and _boss.active,
			"hp": _boss.hp if _boss != null else 0,
			"max_hp": _boss.max_hp if _boss != null else 0,
		},
	}
	if GameState.is_versus():
		payload["red"] = {
			"pct": clampi(int((_train_red.head_dist / 40.0) * 100.0), 0, 100),
			"heat": int(_train_red.heat),
			"fire": _train_red.on_fire,
			"wood": _train_red.wood_count,
			"iron": _train_red.iron_count,
			"tracks": _train_red.track_count,
		}
	BroadcastManager.send_snapshot(payload, force)

func _sync_remote_avatars(delta: float) -> void:
	for pid in _remote_avatars.keys():
		if not NetManager.remote_peers.has(pid):
			(_remote_avatars[pid] as Node3D).queue_free()
			_remote_avatars.erase(pid)

	for pid in NetManager.remote_peers.keys():
		var data: Dictionary = NetManager.remote_peers[pid]
		var avatar: Node3D = _remote_avatars.get(pid)
		if avatar == null:
			avatar = _create_remote_avatar()
			_remote_root.add_child(avatar)
			_remote_avatars[pid] = avatar
		var target_pos: Vector3 = data["pos"]
		avatar.position = avatar.position.lerp(target_pos, 12.0 * delta)

func _create_remote_avatar() -> Node3D:
	var root := Node3D.new()
	var body := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.56, 0.72, 0.56)
	body.mesh = box
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.68, 0.36, 0.92)
	body.material_override = mat
	body.position = Vector3(0, 0.36, 0)
	root.add_child(body)
	return root

func _on_remote_event(_peer_id: String, event_type: String, payload: Dictionary) -> void:
	var cell := Vector2i(int(payload.get("x", 0)), int(payload.get("y", 0)))
	if event_type == "track_placed":
		_tracks.append_track(cell, _grid)
	elif event_type == "bridge_built":
		_grid.build_bridge(cell)

func _on_camera_shake(intensity: float) -> void:
	_shake_amount = maxf(_shake_amount, intensity)

func _on_station_reached() -> void:
	GameState.is_stage_clear = true
	SfxManager.play("clear")
	_boss.clear_boss()
	var cfg: Dictionary = BiomeData.get_config(GameState.current_biome)
	GameState.add_bolts(int(cfg["bolt_reward"]))
	GameState.begin_shop_snapshot()
	_push_broadcast(true)

func _on_train_derailed(_reason: String) -> void:
	GameState.is_game_over = true
	SfxManager.play("derail")
	_on_camera_shake(0.55)
	_push_broadcast(true)

func _on_team_station_reached(team_id: int) -> void:
	if GameState.is_game_over or GameState.is_stage_clear:
		return
	GameState.is_stage_clear = true
	SfxManager.play("clear")
	var winner: String = "🔵 블루 팀 승리! (역 먼저 도착)" if team_id == 1 else "🔴 레드 팀 승리! (역 먼저 도착)"
	_hud.show_versus_result(winner)
	_push_broadcast(true, winner)

func _on_team_derailed(team_id: int, reason: String) -> void:
	if GameState.is_game_over or GameState.is_stage_clear:
		return
	GameState.is_game_over = true
	SfxManager.play("derail")
	_on_camera_shake(0.55)
	var winner: String = ("🔴 레드 팀 승리! (블루 팀 %s)" % reason) if team_id == 1 else ("🔵 블루 팀 승리! (레드 팀 %s)" % reason)
	_hud.show_versus_result(winner)
	_push_broadcast(true, winner)

func _restart_current_mode() -> void:
	if GameState.is_versus():
		_start_versus_stage(GameState.current_biome)
	else:
		GameState.reset_full_run()
		_start_stage(1, BiomeData.Biome.GRASSLAND)

func _start_next_biome(biome: int) -> void:
	_start_stage(GameState.stage + 1, biome)

class_name BossManager
extends Node3D

const BOSS_NAME: String = "볼더 골렘"
const ATTACK_INTERVAL: float = 5.5
const TELEGRAPH_TIME: float = 1.5

var active: bool = false
var hp: int = 5
var max_hp: int = 5

var _grid: GridManager
var _tracks: TrackSystem
var _train: TrainManager

var _attack_timer: float = 3.2
var _attack_count: int = 0
var _telegraph_active: bool = false
var _telegraph_timer: float = 0.0
var _telegraph_cell: Vector2i = Vector2i.ZERO
var _telegraph_mesh: MeshInstance3D
var _body_root: Node3D
var _torso_mesh: MeshInstance3D

func setup(grid: GridManager, tracks: TrackSystem, train: TrainManager) -> void:
	_grid = grid
	_tracks = tracks
	_train = train
	add_to_group("boss_manager")
	_build_visuals()
	clear_boss()

func _build_visuals() -> void:
	if _body_root != null:
		_body_root.queue_free()
	_body_root = Node3D.new()
	add_child(_body_root)

	_torso_mesh = MeshInstance3D.new()
	var t_box := BoxMesh.new()
	t_box.size = Vector3(1.5, 1.7, 1.5)
	_torso_mesh.mesh = t_box
	_torso_mesh.material_override = _make_mat(Color(0.42, 0.14, 0.16))
	_torso_mesh.position = Vector3(0, 1.0, 0)
	_body_root.add_child(_torso_mesh)

	for eye_z in [-0.32, 0.32]:
		var eye := MeshInstance3D.new()
		var e_box := BoxMesh.new()
		e_box.size = Vector3(0.22, 0.22, 0.22)
		eye.mesh = e_box
		eye.material_override = _make_mat(Color(1.0, 0.88, 0.18))
		eye.position = Vector3(-0.72, 1.35, eye_z)
		_body_root.add_child(eye)

	_telegraph_mesh = MeshInstance3D.new()
	var w_box := BoxMesh.new()
	w_box.size = Vector3(0.95, 0.08, 0.95)
	_telegraph_mesh.mesh = w_box
	var w_mat := StandardMaterial3D.new()
	w_mat.albedo_color = Color(1.0, 0.15, 0.12, 0.72)
	w_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_telegraph_mesh.material_override = w_mat
	_telegraph_mesh.visible = false
	add_child(_telegraph_mesh)

func _make_mat(col: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	return mat

func spawn_boss(stage: int) -> void:
	if active:
		return
	active = true
	max_hp = 4 + mini(4, stage)
	hp = max_hp
	_attack_timer = 3.0
	_attack_count = 0
	_telegraph_active = false
	if _body_root != null:
		_body_root.visible = true
	if _telegraph_mesh != null:
		_telegraph_mesh.visible = false
	visible = true
	var start_x: float = clampf(_train.get_engine_pos().x + 8.0, 12.0, float(GridManager.WIDTH - 4))
	position = Vector3(start_x, 0.0, 6.5)
	EventBus.boss_state_changed.emit(true, hp, max_hp, BOSS_NAME)

func clear_boss() -> void:
	active = false
	_telegraph_active = false
	visible = false
	if _telegraph_mesh != null:
		_telegraph_mesh.visible = false
	EventBus.boss_state_changed.emit(false, 0, max_hp, "")

func _process(delta: float) -> void:
	if not active or _grid == null or _train == null:
		return
	if GameState.is_game_over or GameState.is_stage_clear:
		return

	var target_x: float = clampf(_train.get_engine_pos().x + 8.5, 12.0, float(GridManager.WIDTH - 3))
	position.x = lerpf(position.x, target_x, 2.0 * delta)
	if _body_root != null:
		_body_root.position.y = 0.18 * sin(Time.get_ticks_msec() * 0.004)

	if _telegraph_active:
		_telegraph_timer -= delta
		if _telegraph_mesh != null:
			_telegraph_mesh.visible = true
			_telegraph_mesh.global_position = _grid.grid_to_world(_telegraph_cell) + Vector3(0, 0.06, 0)
			_telegraph_mesh.scale = Vector3.ONE * (0.9 + 0.15 * sin(Time.get_ticks_msec() * 0.02))
		if _telegraph_timer <= 0.0:
			_execute_slam()
		return

	_attack_timer -= delta
	if _attack_timer <= 0.0:
		_attack_timer = ATTACK_INTERVAL
		_begin_telegraph()

func _begin_telegraph() -> void:
	if _tracks == null or _tracks.track_path.is_empty():
		return
	var last_cell: Vector2i = _tracks.track_path.back()
	var rng := RandomNumberGenerator.new()
	rng.randomize()
	var cx: int = clampi(last_cell.x + rng.randi_range(2, 4), 10, GridManager.WIDTH - 6)
	var cz: int = clampi(last_cell.y + rng.randi_range(-1, 1), 2, GridManager.HEIGHT - 3)
	_telegraph_cell = Vector2i(cx, cz)
	_telegraph_active = true
	_telegraph_timer = TELEGRAPH_TIME

func _execute_slam() -> void:
	_telegraph_active = false
	if _telegraph_mesh != null:
		_telegraph_mesh.visible = false
	_attack_count += 1

	_grid.place_rock(_telegraph_cell)
	SfxManager.play("explode")
	EventBus.camera_shake_requested.emit(0.35)
	var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
	if fx != null:
		var world_p := _grid.grid_to_world(_telegraph_cell)
		fx.spawn_burst(world_p, Color(0.75, 0.25, 0.20), 10, 5.0)
		fx.spawn_ring(world_p, Color(1.0, 0.35, 0.18), 1.8)

	if _attack_count % 2 == 0:
		_train.heat = minf(100.0, _train.heat + 22.0)

func take_damage(amount: int, hit_pos: Vector3) -> void:
	if not active:
		return
	hp = maxi(0, hp - amount)
	SfxManager.play("boss_hit")
	EventBus.camera_shake_requested.emit(0.28)
	var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
	if fx != null:
		fx.spawn_burst(hit_pos, Color(1.0, 0.72, 0.22), 10, 5.5)

	if _torso_mesh != null:
		var tw := create_tween()
		_torso_mesh.scale = Vector3(1.25, 0.8, 1.25)
		tw.tween_property(_torso_mesh, "scale", Vector3.ONE, 0.16)

	if hp <= 0:
		GameState.add_bolts(2)
		SfxManager.play("clear")
		if fx != null:
			fx.spawn_burst(position + Vector3(0, 1.0, 0), Color(1.0, 0.85, 0.2), 18, 7.0)
		clear_boss()
	else:
		EventBus.boss_state_changed.emit(true, hp, max_hp, BOSS_NAME)

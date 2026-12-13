class_name DroppedItem
extends Node3D

var item_type: int = ItemData.Type.NONE
var count: int = 1
var vel: Vector3 = Vector3.ZERO
var is_flying: bool = false
var is_lit_dynamite: bool = false

var _fuse_timer: float = 0.0
var _grid: GridManager
var _train: TrainManager
var _visual_root: Node3D

func setup(p_type: int, p_count: int, p_grid: GridManager, p_train: TrainManager) -> void:
	item_type = p_type
	count = p_count
	_grid = p_grid
	_train = p_train
	_rebuild_mesh()

func launch(dir: Vector3, speed_mult: float = 1.0) -> void:
	var flat := Vector3(dir.x, 0.0, dir.z).normalized()
	if flat.length_squared() < 0.01:
		flat = Vector3.RIGHT
	vel = flat * (6.5 * speed_mult) + Vector3(0, 4.5, 0)
	is_flying = true
	if item_type == ItemData.Type.DYNAMITE:
		is_lit_dynamite = true
		_fuse_timer = 1.2

func _physics_process(delta: float) -> void:
	if item_type == ItemData.Type.BOLT and not is_flying:
		rotation.y += 2.2 * delta

	if is_lit_dynamite and not is_flying:
		_fuse_timer -= delta
		if _visual_root != null:
			var s: float = 1.0 + 0.25 * absf(sin(Time.get_ticks_msec() * 0.03))
			_visual_root.scale = Vector3.ONE * s
		if _fuse_timer <= 0.0:
			_explode_dynamite()
			return

	if not is_flying:
		return
	vel.y -= 15.0 * delta
	position += vel * delta

	# Boss hit check with thrown Iron (1 dmg) or Dynamite (3 dmg)
	if item_type == ItemData.Type.IRON or item_type == ItemData.Type.DYNAMITE:
		var boss := get_tree().get_first_node_in_group("boss_manager") as BossManager
		if boss != null and boss.active:
			var boss_center: Vector3 = boss.position + Vector3(0, 0.9, 0)
			if position.distance_to(boss_center) < 1.65:
				var dmg: int = 3 if item_type == ItemData.Type.DYNAMITE else 1
				boss.take_damage(dmg, position)
				queue_free()
				return

	if (item_type == ItemData.Type.WOOD or item_type == ItemData.Type.IRON) and _train != null:
		if position.distance_to(_train.get_storage_pos()) < 1.1:
			if _train.deposit_resource(item_type):
				SfxManager.play("pickup")
				queue_free()
				return

	if item_type == ItemData.Type.BUCKET_WATER and _train != null:
		if position.distance_to(_train.get_engine_pos()) < 1.2:
			_train.cool_down()
			SfxManager.play("splash")
			item_type = ItemData.Type.BUCKET_EMPTY
			_rebuild_mesh()

	if position.y <= 0.15:
		is_flying = false
		vel = Vector3.ZERO
		var cell := _grid.world_to_grid(position)
		cell.x = clampi(cell.x, 1, GridManager.WIDTH - 2)
		cell.y = clampi(cell.y, 1, GridManager.HEIGHT - 2)
		var snapped := _grid.grid_to_world(cell)
		position = Vector3(snapped.x, 0.12, snapped.z)

func _explode_dynamite() -> void:
	SfxManager.play("explode")
	EventBus.camera_shake_requested.emit(0.45)
	var fx := get_tree().get_first_node_in_group("fx_manager") as FxManager
	if fx != null:
		fx.spawn_burst(position, Color(1.0, 0.45, 0.12), 14, 6.5)
		fx.spawn_ring(position, Color(1.0, 0.65, 0.15), 2.0)

	var cell := _grid.world_to_grid(position)
	var drops: Array[Dictionary] = _grid.blast_area(cell, 1)
	var parent_root := get_parent()
	for d in drops:
		var drop_cell: Vector2i = d["pos"]
		var drop_type: int = int(d["drop_type"])
		var item := DroppedItem.new()
		item.position = _grid.grid_to_world(drop_cell) + Vector3(0, 0.15, 0)
		if parent_root != null:
			parent_root.add_child(item)
			item.setup(drop_type, 1, _grid, _train)
	queue_free()

func _rebuild_mesh() -> void:
	if _visual_root != null:
		_visual_root.queue_free()
	_visual_root = Node3D.new()
	add_child(_visual_root)

	var mat := StandardMaterial3D.new()
	mat.albedo_color = ItemData.get_color(item_type)

	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	if item_type == ItemData.Type.TRACK:
		box.size = Vector3(0.48, 0.14, 0.42)
	elif item_type == ItemData.Type.BOLT:
		box.size = Vector3(0.32, 0.32, 0.32)
	elif item_type == ItemData.Type.DYNAMITE:
		box.size = Vector3(0.24, 0.44, 0.24)
	elif ItemData.is_tool_type(item_type):
		box.size = Vector3(0.28, 0.42, 0.28)
	else:
		box.size = Vector3(0.42, 0.24 * count, 0.34)
	mesh.mesh = box
	mesh.material_override = mat
	mesh.position = Vector3(0, box.size.y * 0.5, 0)
	_visual_root.add_child(mesh)

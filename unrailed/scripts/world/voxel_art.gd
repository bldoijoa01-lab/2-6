class_name VoxelArt
extends RefCounted

static var _mat_cache: Dictionary = {}

static func mat(col: Color, rough: float = 0.82, metal: float = 0.0, emit: Color = Color.BLACK, alpha: float = 1.0) -> StandardMaterial3D:
	var key := "%s_%.2f_%.2f_%s_%.2f" % [col.to_html(), rough, metal, emit.to_html(), alpha]
	if _mat_cache.has(key):
		return _mat_cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(col.r, col.g, col.b, alpha)
	m.roughness = rough
	m.metallic = metal
	if emit != Color.BLACK:
		m.emission_enabled = true
		m.emission = emit
		m.emission_energy_multiplier = 1.4
	if alpha < 0.99:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mat_cache[key] = m
	return m

static func add_box(parent: Node3D, sz: Vector3, pos: Vector3, material: StandardMaterial3D, rot_deg: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = sz
	mi.mesh = box
	mi.material_override = material
	mi.position = pos
	if rot_deg != Vector3.ZERO:
		mi.rotation_degrees = rot_deg
	parent.add_child(mi)
	return mi

static func build_tree(biome: int, trunk_col: Color, leaf_col: Color) -> Node3D:
	var root := Node3D.new()
	if biome == BiomeData.Biome.DESERT:
		var c_mat := mat(leaf_col, 0.78)
		var c_dark := mat(leaf_col.darkened(0.16), 0.78)
		add_box(root, Vector3(0.32, 0.95, 0.32), Vector3(0, 0.475, 0), c_mat)
		add_box(root, Vector3(0.36, 0.14, 0.36), Vector3(0, 0.07, 0), c_dark)
		# Left & right arms
		add_box(root, Vector3(0.26, 0.16, 0.18), Vector3(-0.24, 0.46, 0), c_dark)
		add_box(root, Vector3(0.18, 0.36, 0.18), Vector3(-0.32, 0.62, 0), c_mat)
		add_box(root, Vector3(0.24, 0.16, 0.18), Vector3(0.22, 0.56, 0), c_dark)
		add_box(root, Vector3(0.18, 0.30, 0.18), Vector3(0.30, 0.70, 0), c_mat)
		# Top blossom
		add_box(root, Vector3(0.14, 0.12, 0.14), Vector3(0, 1.0, 0), mat(Color(0.95, 0.36, 0.55), 0.5))
		return root

	if biome == BiomeData.Biome.SNOW:
		var t_mat := mat(trunk_col, 0.9)
		var l_mat := mat(leaf_col, 0.85)
		var s_mat := mat(Color(0.95, 0.98, 1.0), 0.7)
		add_box(root, Vector3(0.26, 0.44, 0.26), Vector3(0, 0.22, 0), t_mat)
		add_box(root, Vector3(0.84, 0.26, 0.84), Vector3(0, 0.50, 0), l_mat)
		add_box(root, Vector3(0.86, 0.08, 0.86), Vector3(0, 0.65, 0), s_mat)
		add_box(root, Vector3(0.62, 0.26, 0.62), Vector3(0, 0.78, 0), l_mat)
		add_box(root, Vector3(0.64, 0.08, 0.64), Vector3(0, 0.92, 0), s_mat)
		add_box(root, Vector3(0.38, 0.24, 0.38), Vector3(0, 1.06, 0), l_mat)
		add_box(root, Vector3(0.40, 0.10, 0.40), Vector3(0, 1.20, 0), s_mat)
		return root

	# Grassland leafy voxel tree
	var tr_mat := mat(trunk_col, 0.9)
	var lf1 := mat(leaf_col, 0.82)
	var lf2 := mat(leaf_col.lightened(0.14), 0.82)
	add_box(root, Vector3(0.36, 0.12, 0.36), Vector3(0, 0.06, 0), tr_mat)
	add_box(root, Vector3(0.26, 0.52, 0.26), Vector3(0, 0.28, 0), tr_mat)
	add_box(root, Vector3(0.82, 0.42, 0.82), Vector3(0, 0.72, 0), lf1)
	add_box(root, Vector3(0.64, 0.32, 0.64), Vector3(0.05, 1.04, -0.04), lf2)
	add_box(root, Vector3(0.42, 0.20, 0.42), Vector3(-0.06, 1.24, 0.04), lf1)
	add_box(root, Vector3(0.12, 0.12, 0.12), Vector3(0.36, 0.74, 0.22), mat(Color(0.95, 0.28, 0.24), 0.5))
	add_box(root, Vector3(0.12, 0.12, 0.12), Vector3(-0.34, 0.84, -0.20), mat(Color(0.98, 0.82, 0.22), 0.5))
	return root

static func build_iron_ore() -> Node3D:
	var root := Node3D.new()
	var slate := mat(Color(0.34, 0.37, 0.42), 0.88)
	var slate_d := mat(Color(0.26, 0.28, 0.33), 0.9)
	var ore := mat(Color(0.76, 0.84, 0.95), 0.35, 0.65)
	add_box(root, Vector3(0.80, 0.36, 0.78), Vector3(0, 0.18, 0), slate_d)
	add_box(root, Vector3(0.58, 0.32, 0.58), Vector3(-0.06, 0.42, 0.04), slate)
	add_box(root, Vector3(0.26, 0.28, 0.26), Vector3(0.16, 0.48, -0.10), ore, Vector3(12, 22, -10))
	add_box(root, Vector3(0.22, 0.24, 0.22), Vector3(-0.18, 0.54, 0.14), ore, Vector3(-14, 15, 18))
	add_box(root, Vector3(0.18, 0.22, 0.18), Vector3(0.02, 0.64, 0.02), ore, Vector3(8, -18, 12))
	return root

static func build_rock(rock_col: Color, biome: int) -> Node3D:
	var root := Node3D.new()
	var r1 := mat(rock_col, 0.92)
	var r2 := mat(rock_col.lightened(0.12), 0.9)
	add_box(root, Vector3(0.86, 0.42, 0.84), Vector3(0, 0.21, 0), r1)
	add_box(root, Vector3(0.62, 0.32, 0.60), Vector3(-0.06, 0.54, 0.05), r2)
	add_box(root, Vector3(0.38, 0.20, 0.36), Vector3(0.10, 0.74, -0.06), r1)
	if biome == BiomeData.Biome.SNOW:
		add_box(root, Vector3(0.56, 0.08, 0.54), Vector3(-0.04, 0.72, 0.04), mat(Color(0.95, 0.98, 1.0), 0.7))
	elif biome == BiomeData.Biome.GRASSLAND:
		add_box(root, Vector3(0.32, 0.07, 0.30), Vector3(-0.10, 0.72, 0.08), mat(Color(0.26, 0.58, 0.24), 0.85))
	return root

static func build_bridge() -> Node3D:
	var root := Node3D.new()
	var plank := mat(Color(0.58, 0.39, 0.21), 0.85)
	var rail := mat(Color(0.42, 0.27, 0.13), 0.9)
	for x_off in [-0.34, -0.11, 0.12, 0.35]:
		add_box(root, Vector3(0.17, 0.10, 0.92), Vector3(x_off, -0.03, 0), plank)
	for z_off in [-0.38, 0.38]:
		add_box(root, Vector3(0.96, 0.08, 0.10), Vector3(0, -0.07, z_off), rail)
	for px in [-0.40, 0.40]:
		for pz in [-0.40, 0.40]:
			add_box(root, Vector3(0.10, 0.24, 0.10), Vector3(px, 0.06, pz), rail)
	return root

static func build_station_building(is_end: bool) -> Node3D:
	var root := Node3D.new()
	var wall := mat(Color(0.88, 0.82, 0.70), 0.85)
	var timber := mat(Color(0.44, 0.27, 0.15), 0.88)
	var roof := mat(Color(0.86, 0.26, 0.22) if not is_end else Color(0.94, 0.68, 0.18), 0.75)
	var win := mat(Color(1.0, 0.90, 0.50), 0.3, 0.0, Color(1.0, 0.82, 0.32))
	add_box(root, Vector3(0.86, 0.56, 0.62), Vector3(0, 0.28, -0.12), wall)
	add_box(root, Vector3(0.92, 0.10, 0.68), Vector3(0, 0.58, -0.12), timber)
	add_box(root, Vector3(0.96, 0.16, 0.74), Vector3(0, 0.70, -0.12), roof)
	add_box(root, Vector3(0.68, 0.16, 0.50), Vector3(0, 0.84, -0.12), roof)
	add_box(root, Vector3(0.22, 0.20, 0.06), Vector3(-0.20, 0.32, 0.20), win)
	add_box(root, Vector3(0.22, 0.20, 0.06), Vector3(0.20, 0.32, 0.20), win)
	if is_end:
		add_box(root, Vector3(0.08, 1.35, 0.08), Vector3(0.44, 0.68, -0.34), mat(Color(0.78, 0.82, 0.88), 0.4, 0.5))
		add_box(root, Vector3(0.42, 0.26, 0.06), Vector3(0.66, 1.18, -0.34), mat(Color(0.98, 0.80, 0.18), 0.5))
	return root

static func build_item_model(item_type: int, count: int = 1) -> Node3D:
	var root := Node3D.new()
	var wood_m := mat(Color(0.56, 0.34, 0.16), 0.85)
	var steel_m := mat(Color(0.80, 0.84, 0.92), 0.32, 0.68)
	match item_type:
		ItemData.Type.AXE:
			add_box(root, Vector3(0.10, 0.52, 0.10), Vector3(0, 0.26, 0), wood_m, Vector3(0, 0, -14))
			add_box(root, Vector3(0.26, 0.22, 0.10), Vector3(0.12, 0.44, 0), steel_m)
			add_box(root, Vector3(0.08, 0.24, 0.08), Vector3(0.24, 0.44, 0), mat(Color(0.95, 0.98, 1.0), 0.2, 0.8))
		ItemData.Type.PICKAXE:
			add_box(root, Vector3(0.10, 0.52, 0.10), Vector3(0, 0.26, 0), wood_m, Vector3(0, 0, -12))
			add_box(root, Vector3(0.44, 0.10, 0.10), Vector3(0.06, 0.48, 0), mat(Color(0.32, 0.72, 0.96), 0.35, 0.5))
		ItemData.Type.BUCKET_EMPTY, ItemData.Type.BUCKET_WATER:
			var b_mat := mat(Color(0.66, 0.70, 0.76), 0.4, 0.55)
			add_box(root, Vector3(0.32, 0.32, 0.32), Vector3(0, 0.16, 0), b_mat)
			add_box(root, Vector3(0.36, 0.06, 0.36), Vector3(0, 0.33, 0), steel_m)
			if item_type == ItemData.Type.BUCKET_WATER:
				add_box(root, Vector3(0.26, 0.08, 0.26), Vector3(0, 0.34, 0), mat(Color(0.18, 0.68, 1.0), 0.2, 0.0, Color(0.1, 0.45, 0.85)))
		ItemData.Type.WOOD:
			var tip_m := mat(Color(0.84, 0.68, 0.46), 0.85)
			for i in range(maxi(1, count)):
				var y: float = 0.09 + float(i) * 0.16
				add_box(root, Vector3(0.44, 0.14, 0.22), Vector3(0, y, 0), wood_m)
				add_box(root, Vector3(0.46, 0.10, 0.16), Vector3(0, y, 0), tip_m)
		ItemData.Type.IRON:
			for i in range(maxi(1, count)):
				var y: float = 0.09 + float(i) * 0.15
				add_box(root, Vector3(0.38, 0.13, 0.22), Vector3(0, y, 0), steel_m)
		ItemData.Type.TRACK:
			add_box(root, Vector3(0.44, 0.06, 0.10), Vector3(0, 0.03, -0.14), wood_m)
			add_box(root, Vector3(0.44, 0.06, 0.10), Vector3(0, 0.03, 0.14), wood_m)
			add_box(root, Vector3(0.07, 0.08, 0.44), Vector3(-0.14, 0.08, 0), steel_m)
			add_box(root, Vector3(0.07, 0.08, 0.44), Vector3(0.14, 0.08, 0), steel_m)
		ItemData.Type.DYNAMITE:
			var red_m := mat(Color(0.92, 0.18, 0.14), 0.6)
			add_box(root, Vector3(0.24, 0.38, 0.16), Vector3(0, 0.19, 0), red_m)
			add_box(root, Vector3(0.26, 0.08, 0.18), Vector3(0, 0.19, 0), mat(Color(0.15, 0.15, 0.18), 0.8))
			add_box(root, Vector3(0.08, 0.10, 0.08), Vector3(0, 0.42, 0), mat(Color(1.0, 0.82, 0.16), 0.3, 0.0, Color(1.0, 0.65, 0.1)))
		ItemData.Type.BOLT:
			var gold_m := mat(Color(0.98, 0.80, 0.18), 0.28, 0.72, Color(0.7, 0.5, 0.08))
			add_box(root, Vector3(0.30, 0.14, 0.30), Vector3(0, 0.30, 0), gold_m)
			add_box(root, Vector3(0.16, 0.24, 0.16), Vector3(0, 0.14, 0), gold_m)
	return root

static func build_character(body_col: Color, is_bot: bool) -> Dictionary:
	var root := Node3D.new()
	var body_m := mat(body_col, 0.72)
	var dark_m := mat(Color(0.18, 0.20, 0.24), 0.85)

	var left_leg := add_box(root, Vector3(0.18, 0.24, 0.20), Vector3(-0.13, 0.12, 0), dark_m)
	var right_leg := add_box(root, Vector3(0.18, 0.24, 0.20), Vector3(0.13, 0.12, 0), dark_m)

	var body := Node3D.new()
	body.position = Vector3(0, 0.24, 0)
	root.add_child(body)

	add_box(body, Vector3(0.48, 0.44, 0.34), Vector3(0, 0.22, 0), body_m)
	add_box(body, Vector3(0.32, 0.28, 0.16), Vector3(0, 0.22, 0.22), mat(body_col.darkened(0.22), 0.8))

	var left_arm := add_box(body, Vector3(0.14, 0.32, 0.14), Vector3(-0.31, 0.24, 0), body_m)
	var right_arm := add_box(body, Vector3(0.14, 0.32, 0.14), Vector3(0.31, 0.24, 0), body_m)

	var head := Node3D.new()
	head.position = Vector3(0, 0.46, 0)
	body.add_child(head)

	if is_bot:
		add_box(head, Vector3(0.42, 0.34, 0.38), Vector3(0, 0.17, 0), mat(body_col.lightened(0.12), 0.5, 0.35))
		add_box(head, Vector3(0.34, 0.12, 0.08), Vector3(0, 0.18, -0.18), mat(Color(1.0, 0.88, 0.22), 0.2, 0.0, Color(1.0, 0.8, 0.15)))
		add_box(head, Vector3(0.06, 0.18, 0.06), Vector3(0, 0.42, 0), dark_m)
		add_box(head, Vector3(0.12, 0.10, 0.12), Vector3(0, 0.52, 0), mat(Color(0.3, 0.95, 0.85), 0.3, 0.0, Color(0.2, 0.9, 0.8)))
	else:
		var skin_m := mat(Color(0.96, 0.82, 0.68), 0.8)
		add_box(head, Vector3(0.38, 0.32, 0.36), Vector3(0, 0.16, 0), skin_m)
		# Eyes facing -Z (Godot look_at forward)
		add_box(head, Vector3(0.07, 0.08, 0.05), Vector3(-0.09, 0.18, -0.18), dark_m)
		add_box(head, Vector3(0.07, 0.08, 0.05), Vector3(0.09, 0.18, -0.18), dark_m)
		# Engineer cap
		var cap_m := mat(body_col.darkened(0.15), 0.75)
		add_box(head, Vector3(0.42, 0.12, 0.40), Vector3(0, 0.34, 0), cap_m)
		add_box(head, Vector3(0.40, 0.06, 0.16), Vector3(0, 0.29, -0.22), cap_m)

	return {
		"root": root,
		"body": body,
		"head": head,
		"left_leg": left_leg,
		"right_leg": right_leg,
		"left_arm": left_arm,
		"right_arm": right_arm,
	}

static func build_wagon(w_type: String, engine_col: Color) -> Dictionary:
	var root := Node3D.new()
	var wheels: Array[Node3D] = []
	var wheel_m := mat(Color(0.16, 0.17, 0.20), 0.7, 0.3)
	var hub_m := mat(Color(0.75, 0.78, 0.84), 0.4, 0.6)
	var chassis_m := mat(Color(0.24, 0.25, 0.29), 0.8)

	# Undercarriage + 4 wheels
	add_box(root, Vector3(0.68, 0.12, 0.86), Vector3(0, 0.18, 0), chassis_m)
	for wx in [-0.34, 0.34]:
		for wz in [-0.26, 0.26]:
			var w_pivot := Node3D.new()
			w_pivot.position = Vector3(wx, 0.14, wz)
			root.add_child(w_pivot)
			add_box(w_pivot, Vector3(0.08, 0.24, 0.24), Vector3.ZERO, wheel_m)
			add_box(w_pivot, Vector3(0.10, 0.10, 0.10), Vector3.ZERO, hub_m)
			wheels.append(w_pivot)

	var cargo_root := Node3D.new()
	cargo_root.position = Vector3(0, 0.28, 0)
	root.add_child(cargo_root)

	var flame: MeshInstance3D = null
	if w_type == "engine":
		var e_m := mat(engine_col, 0.62)
		var brass_m := mat(Color(0.95, 0.76, 0.22), 0.35, 0.65)
		var win_m := mat(Color(1.0, 0.92, 0.55), 0.2, 0.0, Color(1.0, 0.82, 0.35))
		# Cab (rear, -Z since look_at faces -Z forward? Wait: in TrainManager look_at(pos + dir) makes -Z forward! Let's orient forward = -Z!)
		add_box(root, Vector3(0.74, 0.62, 0.38), Vector3(0, 0.54, 0.22), e_m)
		add_box(root, Vector3(0.80, 0.10, 0.46), Vector3(0, 0.88, 0.22), chassis_m)
		add_box(root, Vector3(0.50, 0.22, 0.42), Vector3(0, 0.62, 0.22), win_m)
		# Boiler (front, -Z)
		add_box(root, Vector3(0.56, 0.44, 0.48), Vector3(0, 0.44, -0.18), e_m)
		add_box(root, Vector3(0.58, 0.46, 0.08), Vector3(0, 0.44, -0.18), brass_m)
		# Chimney & Headlight
		add_box(root, Vector3(0.22, 0.34, 0.22), Vector3(0, 0.80, -0.28), chassis_m)
		add_box(root, Vector3(0.28, 0.08, 0.28), Vector3(0, 0.98, -0.28), brass_m)
		add_box(root, Vector3(0.22, 0.16, 0.08), Vector3(0, 0.48, -0.44), win_m)
		# Cowcatcher
		add_box(root, Vector3(0.66, 0.16, 0.16), Vector3(0, 0.20, -0.46), brass_m)
		# Flame
		flame = add_box(root, Vector3(0.42, 0.58, 0.42), Vector3(0, 0.98, -0.05), mat(Color(1.0, 0.48, 0.08), 0.2, 0.0, Color(1.0, 0.35, 0.05)))
		flame.visible = false
	elif w_type == "storage":
		var fence_m := mat(Color(0.56, 0.36, 0.18), 0.85)
		add_box(root, Vector3(0.74, 0.08, 0.82), Vector3(0, 0.26, 0), fence_m)
		add_box(root, Vector3(0.08, 0.24, 0.82), Vector3(-0.34, 0.38, 0), fence_m)
		add_box(root, Vector3(0.08, 0.24, 0.82), Vector3(0.34, 0.38, 0), fence_m)
	elif w_type == "crafter":
		var craft_m := mat(Color(0.24, 0.48, 0.78), 0.7)
		add_box(root, Vector3(0.74, 0.18, 0.82), Vector3(0, 0.32, 0), craft_m)
		add_box(root, Vector3(0.26, 0.22, 0.26), Vector3(-0.18, 0.50, 0.16), mat(Color(0.36, 0.38, 0.44), 0.5, 0.5))
		add_box(root, Vector3(0.22, 0.18, 0.22), Vector3(0.18, 0.48, 0.18), mat(Color(0.95, 0.68, 0.20), 0.4, 0.5))
	elif w_type == "tank":
		var tank_shell := mat(Color(0.22, 0.68, 0.92), 0.3, 0.1, Color.BLACK, 0.45)
		add_box(root, Vector3(0.70, 0.08, 0.80), Vector3(0, 0.26, 0), chassis_m)
		add_box(root, Vector3(0.64, 0.46, 0.70), Vector3(0, 0.52, 0), tank_shell)
	elif w_type == "dynamite":
		var crate_m := mat(Color(0.82, 0.38, 0.14), 0.8)
		add_box(root, Vector3(0.72, 0.14, 0.80), Vector3(0, 0.28, 0), crate_m)
		add_box(root, Vector3(0.52, 0.20, 0.52), Vector3(0, 0.42, 0), mat(Color(0.94, 0.74, 0.18), 0.75))

	return {
		"root": root,
		"wheels": wheels,
		"cargo_root": cargo_root,
		"flame": flame,
		"chimney_pos": Vector3(0, 1.04, -0.28),
	}

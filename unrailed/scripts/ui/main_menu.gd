extends Control

var _name_edit: LineEdit
var _sound_btn: Button
var _diorama_wagons: Array[Node3D] = []
var _diorama_wheels: Array[Node3D] = []
var _train_x: float = -7.0

func _ready() -> void:
	_build_diorama()
	_build_ui()

func _build_diorama() -> void:
	var svc := SubViewportContainer.new()
	svc.set_anchors_preset(Control.PRESET_FULL_RECT)
	svc.stretch = true
	add_child(svc)

	var vp := SubViewport.new()
	vp.size = Vector2i(1280, 720)
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	svc.add_child(vp)

	var scene := Node3D.new()
	vp.add_child(scene)

	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.45, 0.72, 0.94)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.86, 0.90, 0.96)
	env.ambient_light_energy = 0.85
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	var we := WorldEnvironment.new()
	we.environment = env
	scene.add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, 32, 0)
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	scene.add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0, 6.2, 8.2)
	cam.rotation_degrees = Vector3(-36, 0, 0)
	cam.fov = 32.0
	scene.add_child(cam)

	# Meadow floor + tracks
	for x in range(-10, 11):
		for z in range(-4, 4):
			var col := Color(0.36, 0.72, 0.34) if ((x + z) % 2 == 0) else Color(0.32, 0.67, 0.31)
			VoxelArt.add_box(scene, Vector3(1.0, 0.4, 1.0), Vector3(x, -0.2, z), VoxelArt.mat(col))
		# Track sleepers & rails along z=0
		VoxelArt.add_box(scene, Vector3(0.16, 0.05, 0.70), Vector3(x - 0.25, 0.02, 0), VoxelArt.mat(Color(0.45, 0.29, 0.16)))
		VoxelArt.add_box(scene, Vector3(0.16, 0.05, 0.70), Vector3(x + 0.25, 0.02, 0), VoxelArt.mat(Color(0.45, 0.29, 0.16)))
		VoxelArt.add_box(scene, Vector3(1.0, 0.07, 0.08), Vector3(x, 0.06, -0.22), VoxelArt.mat(Color(0.78, 0.82, 0.88), 0.35, 0.6))
		VoxelArt.add_box(scene, Vector3(1.0, 0.07, 0.08), Vector3(x, 0.06, 0.22), VoxelArt.mat(Color(0.78, 0.82, 0.88), 0.35, 0.6))

	# Decorative trees & iron
	for tx in [-7, -4, -1, 3, 6, 8]:
		var tree := VoxelArt.build_tree(BiomeData.Biome.GRASSLAND, Color(0.45, 0.28, 0.14), Color(0.18, 0.54, 0.22))
		tree.position = Vector3(tx, 0, -2.5 if (tx % 2 == 0) else 2.2)
		scene.add_child(tree)
	for ix in [-5, 2, 5]:
		var iron := VoxelArt.build_iron_ore()
		iron.position = Vector3(ix, 0, 2.5 if (ix < 0) else -2.2)
		scene.add_child(iron)

	# Chugging train
	for wt in ["engine", "storage", "crafter"]:
		var built: Dictionary = VoxelArt.build_wagon(wt, Color(0.86, 0.24, 0.20))
		var w_node: Node3D = built["root"]
		w_node.rotation_degrees.y = -90.0 # face +X
		scene.add_child(w_node)
		_diorama_wagons.append(w_node)
		var wl: Array = built["wheels"]
		for wh in wl:
			_diorama_wheels.append(wh as Node3D)

func _process(delta: float) -> void:
	_train_x += 1.6 * delta
	if _train_x > 11.5:
		_train_x = -9.5
	for i in range(_diorama_wagons.size()):
		var w: Node3D = _diorama_wagons[i]
		w.position = Vector3(_train_x - float(i) * 1.15, 0.02 * absf(sin(_train_x * 5.0)), 0.0)
	for wh in _diorama_wheels:
		wh.rotation.x = -_train_x * 4.5

func _build_ui() -> void:
	theme = PixelTheme.build()

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(560, 480)
	panel.add_theme_stylebox_override("panel", PixelTheme.make_box(Color(0.06, 0.09, 0.16, 0.90), Color(0.98, 0.76, 0.22), 4, 7, 24, 20, 8))
	center.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 13)
	panel.add_child(vbox)

	var badge := Label.new()
	badge.text = "2학년 6반 에디션 · 전자칠판 실시간 중계 지원"
	badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	badge.modulate = Color(0.98, 0.78, 0.25)
	vbox.add_child(badge)

	var title := Label.new()
	title.text = "UNRAILED 2 : BACK ON TRACK"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 28)
	vbox.add_child(title)

	var sub := Label.new()
	sub.text = "달리는 기차 앞에서 선로를 잇고, 상점·보스전·대전을 즐기세요!"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.modulate = Color(0.84, 0.90, 0.96)
	vbox.add_child(sub)

	var info_row := HBoxContainer.new()
	info_row.add_theme_constant_override("separation", 10)
	vbox.add_child(info_row)

	var name_lbl := Label.new()
	name_lbl.text = "닉네임:"
	info_row.add_child(name_lbl)

	_name_edit = LineEdit.new()
	_name_edit.text = BroadcastManager.player_name
	_name_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_name_edit.text_changed.connect(func(t: String) -> void:
		var trimmed := t.strip_edges()
		if not trimmed.is_empty():
			BroadcastManager.player_name = trimmed
	)
	info_row.add_child(_name_edit)

	var room_lbl := Label.new()
	room_lbl.text = "[LIVE] 코드: %s" % BroadcastManager.room_code
	room_lbl.modulate = Color(1.0, 0.55, 0.50)
	info_row.add_child(room_lbl)

	var coop_btn := Button.new()
	coop_btn.custom_minimum_size = Vector2(0, 52)
	coop_btn.text = "[협동] 협동 모드 시작 (바이옴 · 상점 · 보스전 · AI 봇)"
	PixelTheme.style_accent_button(coop_btn, Color(0.76, 0.44, 0.10), Color(1.0, 0.82, 0.30))
	coop_btn.pressed.connect(func() -> void: _launch_mode(GameState.GameMode.COOP))
	vbox.add_child(coop_btn)

	var v1_btn := Button.new()
	v1_btn.custom_minimum_size = Vector2(0, 46)
	v1_btn.text = "[1v1] 1v1 대전 (블루 1P vs 레드 AI / 2P)"
	PixelTheme.style_accent_button(v1_btn, Color(0.68, 0.18, 0.20), Color(0.98, 0.45, 0.45))
	v1_btn.pressed.connect(func() -> void: _launch_mode(GameState.GameMode.VERSUS_1V1))
	vbox.add_child(v1_btn)

	var v2_btn := Button.new()
	v2_btn.custom_minimum_size = Vector2(0, 46)
	v2_btn.text = "[2v2] 2v2 대전 (블루 1P+봇 vs 레드 2P+봇)"
	PixelTheme.style_accent_button(v2_btn, Color(0.16, 0.38, 0.74), Color(0.42, 0.72, 1.0))
	v2_btn.pressed.connect(func() -> void: _launch_mode(GameState.GameMode.VERSUS_2V2))
	vbox.add_child(v2_btn)

	var util_row := HBoxContainer.new()
	util_row.add_theme_constant_override("separation", 10)
	vbox.add_child(util_row)

	_sound_btn = Button.new()
	_sound_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_refresh_sound_btn()
	_sound_btn.pressed.connect(func() -> void:
		SfxManager.muted = not SfxManager.muted
		_refresh_sound_btn()
	)
	util_row.add_child(_sound_btn)

	var guide := Label.new()
	guide.text = "조작: 1P(WASD · Space 액션 · Shift 대시 · E 던지기) | 2P(방향키 · Enter · / · K)\n봇 명령: B(토글) · 0(자동) · 1(나무) · 2(철) · 3(선로) · 4(물) | M 멀티 · F9 보스"
	guide.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	guide.modulate = Color(0.76, 0.82, 0.90)
	vbox.add_child(guide)

func _refresh_sound_btn() -> void:
	_sound_btn.text = "[소리 OFF]" if SfxManager.muted else "[소리 ON]"

func _launch_mode(mode: int) -> void:
	var n := _name_edit.text.strip_edges()
	if not n.is_empty():
		BroadcastManager.player_name = n
	GameState.reset_full_run()
	GameState.game_mode = mode
	get_tree().change_scene_to_file("res://scenes/world.tscn")

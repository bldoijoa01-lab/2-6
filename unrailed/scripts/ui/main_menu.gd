extends Control

var _name_edit: LineEdit
var _sound_btn: Button

func _ready() -> void:
	_build_ui()

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.07, 0.11, 0.19, 1.0)
	add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(540, 480)
	center.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 14)
	panel.add_child(vbox)

	var badge := Label.new()
	badge.text = "2학년 6반 에디션 · 전자칠판 실시간 중계 지원"
	badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	badge.modulate = Color(0.98, 0.78, 0.25)
	vbox.add_child(badge)

	var title := Label.new()
	title.text = "🚂 UNRAILED 2 : BACK ON TRACK"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 28)
	vbox.add_child(title)

	var sub := Label.new()
	sub.text = "달리는 기차 앞에서 선로를 잇고, 상점·보스전·대전을 즐기세요!"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.modulate = Color(0.80, 0.86, 0.94)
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
	room_lbl.text = "🔴 중계 코드: %s" % BroadcastManager.room_code
	room_lbl.modulate = Color(1.0, 0.55, 0.50)
	info_row.add_child(room_lbl)

	var coop_btn := Button.new()
	coop_btn.custom_minimum_size = Vector2(0, 54)
	coop_btn.text = "🚂 협동 모드 시작 (바이옴 · 상점 · 보스전 · AI 봇)"
	coop_btn.pressed.connect(func() -> void: _launch_mode(GameState.GameMode.COOP))
	vbox.add_child(coop_btn)

	var v1_btn := Button.new()
	v1_btn.custom_minimum_size = Vector2(0, 48)
	v1_btn.text = "⚔️ 1v1 대전 (블루 1P vs 레드 AI / 2P)"
	v1_btn.pressed.connect(func() -> void: _launch_mode(GameState.GameMode.VERSUS_1V1))
	vbox.add_child(v1_btn)

	var v2_btn := Button.new()
	v2_btn.custom_minimum_size = Vector2(0, 48)
	v2_btn.text = "👥 2v2 대전 (블루 1P+봇 vs 레드 2P+봇)"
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
	guide.modulate = Color(0.72, 0.78, 0.88)
	vbox.add_child(guide)

func _refresh_sound_btn() -> void:
	_sound_btn.text = "🔇 소리 꺼짐" if SfxManager.muted else "🔊 소리 켜짐"

func _launch_mode(mode: int) -> void:
	var n := _name_edit.text.strip_edges()
	if not n.is_empty():
		BroadcastManager.player_name = n
	GameState.reset_full_run()
	GameState.game_mode = mode
	get_tree().change_scene_to_file("res://scenes/world.tscn")

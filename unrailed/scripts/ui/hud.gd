extends CanvasLayer

signal restart_requested()
signal next_biome_selected(biome: int)
signal mode_selected(mode: int)

var _stage_label: Label
var _bolts_label: Label
var _bot_label: Label
var _net_btn: Button
var _progress_bar: ProgressBar
var _heat_bar: ProgressBar
var _inv_label: Label

var _versus_panel: PanelContainer
var _blue_lbl: Label
var _red_lbl: Label

var _boss_panel: PanelContainer
var _boss_label: Label
var _boss_bar: ProgressBar

var _derail_overlay: PanelContainer
var _derail_title: Label

var _shop_overlay: PanelContainer
var _shop_bolts_lbl: Label
var _wagon_list_box: VBoxContainer
var _cartridge_list_box: VBoxContainer
var _branch_list_box: VBoxContainer

var _net_modal: PanelContainer
var _url_edit: LineEdit
var _room_edit: LineEdit
var _net_status_lbl: Label
var _net_connect_btn: Button

func _ready() -> void:
	_build_ui()
	EventBus.train_heat_changed.connect(_on_heat_changed)
	EventBus.train_progress_changed.connect(_on_progress_changed)
	EventBus.wagon_inventory_changed.connect(_on_inventory_changed)
	EventBus.station_reached.connect(_on_station_reached)
	EventBus.train_derailed.connect(_on_train_derailed)
	EventBus.bolts_changed.connect(_on_bolts_changed)
	EventBus.bot_mode_changed.connect(_on_bot_mode_changed)
	EventBus.shop_state_changed.connect(_refresh_shop_ui)
	EventBus.boss_state_changed.connect(_on_boss_state_changed)
	EventBus.net_status_changed.connect(_on_net_status_changed)
	EventBus.versus_status_changed.connect(_on_versus_status_changed)

func _build_ui() -> void:
	var ui_root := Control.new()
	ui_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	ui_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui_root.theme = PixelTheme.build()
	add_child(ui_root)

	var top_bar := PanelContainer.new()
	top_bar.anchor_left = 0.02
	top_bar.anchor_right = 0.98
	top_bar.anchor_top = 0.02
	top_bar.anchor_bottom = 0.11
	ui_root.add_child(top_bar)

	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 10)
	top_bar.add_child(hbox)

	_stage_label = Label.new()
	_stage_label.text = "STAGE 1 · 초원"
	hbox.add_child(_stage_label)

	var menu_btn := Button.new()
	menu_btn.text = "🏠 메인"
	menu_btn.pressed.connect(func() -> void: get_tree().change_scene_to_file("res://scenes/main_menu.tscn"))
	hbox.add_child(menu_btn)

	var live_lbl := Label.new()
	live_lbl.text = "🔴 " + BroadcastManager.room_code
	live_lbl.modulate = Color(1.0, 0.55, 0.50)
	hbox.add_child(live_lbl)

	_bolts_label = Label.new()
	_bolts_label.text = "⚙ 0"
	hbox.add_child(_bolts_label)

	_bot_label = Label.new()
	_bot_label.text = "🤖 자동"
	hbox.add_child(_bot_label)

	for m_def in [
		{"label": "협동", "mode": GameState.GameMode.COOP},
		{"label": "1v1", "mode": GameState.GameMode.VERSUS_1V1},
		{"label": "2v2", "mode": GameState.GameMode.VERSUS_2V2},
	]:
		var m_btn := Button.new()
		m_btn.text = String(m_def["label"])
		var m_val: int = int(m_def["mode"])
		m_btn.pressed.connect(func() -> void: mode_selected.emit(m_val))
		hbox.add_child(m_btn)

	_net_btn = Button.new()
	_net_btn.text = "🌐 멀티"
	_net_btn.pressed.connect(toggle_multiplayer_modal)
	hbox.add_child(_net_btn)

	var prog_lbl := Label.new()
	prog_lbl.text = "역:"
	hbox.add_child(prog_lbl)

	_progress_bar = ProgressBar.new()
	_progress_bar.custom_minimum_size = Vector2(110, 22)
	_progress_bar.max_value = 100.0
	hbox.add_child(_progress_bar)

	var heat_lbl := Label.new()
	heat_lbl.text = "온도:"
	hbox.add_child(heat_lbl)

	_heat_bar = ProgressBar.new()
	_heat_bar.custom_minimum_size = Vector2(90, 22)
	_heat_bar.max_value = 100.0
	hbox.add_child(_heat_bar)

	_inv_label = Label.new()
	_inv_label.text = "나무 0 | 철 0 | 선로 0"
	_inv_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inv_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	hbox.add_child(_inv_label)

	# Versus scoreboard bar
	_versus_panel = PanelContainer.new()
	_versus_panel.anchor_left = 0.14
	_versus_panel.anchor_right = 0.86
	_versus_panel.anchor_top = 0.12
	_versus_panel.anchor_bottom = 0.19
	_versus_panel.visible = false
	ui_root.add_child(_versus_panel)

	var v_hbox := HBoxContainer.new()
	v_hbox.add_theme_constant_override("separation", 20)
	_versus_panel.add_child(v_hbox)

	_blue_lbl = Label.new()
	_blue_lbl.text = "🔵 블루: 0% · 온도 0% · 선로 1"
	_blue_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v_hbox.add_child(_blue_lbl)

	var vs_lbl := Label.new()
	vs_lbl.text = "VS"
	v_hbox.add_child(vs_lbl)

	_red_lbl = Label.new()
	_red_lbl.text = "🔴 레드: 0% · 온도 0% · 선로 1"
	_red_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_red_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	v_hbox.add_child(_red_lbl)

	# Boss HP bar
	_boss_panel = PanelContainer.new()
	_boss_panel.anchor_left = 0.28
	_boss_panel.anchor_right = 0.72
	_boss_panel.anchor_top = 0.13
	_boss_panel.anchor_bottom = 0.21
	_boss_panel.visible = false
	ui_root.add_child(_boss_panel)

	var b_hbox := HBoxContainer.new()
	b_hbox.add_theme_constant_override("separation", 12)
	_boss_panel.add_child(b_hbox)

	_boss_label = Label.new()
	_boss_label.text = "👹 볼더 골렘 (철·다이너마이트 투척!)"
	b_hbox.add_child(_boss_label)

	_boss_bar = ProgressBar.new()
	_boss_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_boss_bar.max_value = 5.0
	_boss_bar.value = 5.0
	_boss_bar.modulate = Color(1.0, 0.35, 0.30)
	b_hbox.add_child(_boss_bar)

	var hint := Label.new()
	hint.anchor_left = 0.02
	hint.anchor_top = 0.92
	hint.anchor_right = 0.98
	hint.anchor_bottom = 0.98
	hint.text = "1P(블루): WASD·Space·Shift·E | 2P(레드): 방향키·Enter·/·K | 봇: B·0~4 | R 재시작 · M 멀티 · F9 보스"
	ui_root.add_child(hint)

	# Derail / Versus winner overlay
	_derail_overlay = PanelContainer.new()
	_derail_overlay.anchor_left = 0.32
	_derail_overlay.anchor_right = 0.68
	_derail_overlay.anchor_top = 0.35
	_derail_overlay.anchor_bottom = 0.65
	_derail_overlay.visible = false
	ui_root.add_child(_derail_overlay)

	var d_vbox := VBoxContainer.new()
	d_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	d_vbox.add_theme_constant_override("separation", 14)
	_derail_overlay.add_child(d_vbox)

	_derail_title = Label.new()
	_derail_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	d_vbox.add_child(_derail_title)

	var d_btn := Button.new()
	d_btn.text = "다시 시작 (R)"
	PixelTheme.style_accent_button(d_btn, Color(0.76, 0.22, 0.20), Color(1.0, 0.50, 0.45))
	d_btn.pressed.connect(func() -> void: restart_requested.emit())
	d_vbox.add_child(d_btn)

	# Station Shop + Branching Route Overlay
	_shop_overlay = PanelContainer.new()
	_shop_overlay.anchor_left = 0.08
	_shop_overlay.anchor_right = 0.92
	_shop_overlay.anchor_top = 0.14
	_shop_overlay.anchor_bottom = 0.88
	_shop_overlay.visible = false
	ui_root.add_child(_shop_overlay)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 12)
	_shop_overlay.add_child(root_v)

	var header_h := HBoxContainer.new()
	root_v.add_child(header_h)

	var title_lbl := Label.new()
	title_lbl.text = "역 도착! 기차 정비소 & 다음 경로 선택"
	title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header_h.add_child(title_lbl)

	_shop_bolts_lbl = Label.new()
	_shop_bolts_lbl.text = "보유 볼트: ⚙ 0"
	header_h.add_child(_shop_bolts_lbl)

	var reset_btn := Button.new()
	reset_btn.text = "↩ 상점 되돌리기 (Reset)"
	PixelTheme.style_accent_button(reset_btn, Color(0.72, 0.20, 0.20), Color(1.0, 0.48, 0.42))
	reset_btn.pressed.connect(func() -> void: GameState.reset_shop_snapshot())
	header_h.add_child(reset_btn)

	var cols := HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 16)
	root_v.add_child(cols)

	_wagon_list_box = VBoxContainer.new()
	_wagon_list_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_wagon_list_box.add_theme_constant_override("separation", 8)
	cols.add_child(_wagon_list_box)

	_cartridge_list_box = VBoxContainer.new()
	_cartridge_list_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_cartridge_list_box.add_theme_constant_override("separation", 8)
	cols.add_child(_cartridge_list_box)

	_branch_list_box = VBoxContainer.new()
	_branch_list_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_branch_list_box.add_theme_constant_override("separation", 10)
	cols.add_child(_branch_list_box)

	# Multiplayer Modal
	_net_modal = PanelContainer.new()
	_net_modal.anchor_left = 0.32
	_net_modal.anchor_right = 0.68
	_net_modal.anchor_top = 0.28
	_net_modal.anchor_bottom = 0.72
	_net_modal.visible = false
	ui_root.add_child(_net_modal)

	var n_vbox := VBoxContainer.new()
	n_vbox.add_theme_constant_override("separation", 10)
	_net_modal.add_child(n_vbox)

	var n_title := Label.new()
	n_title.text = "온라인 멀티플레이 (WebSocket 릴레이)"
	n_vbox.add_child(n_title)

	_url_edit = LineEdit.new()
	_url_edit.text = "ws://localhost:8787"
	_url_edit.placeholder_text = "WebSocket 서버 주소"
	n_vbox.add_child(_url_edit)

	_room_edit = LineEdit.new()
	_room_edit.text = "room1"
	_room_edit.placeholder_text = "방 코드"
	n_vbox.add_child(_room_edit)

	_net_status_lbl = Label.new()
	_net_status_lbl.text = "상태: 연결 안 됨"
	n_vbox.add_child(_net_status_lbl)

	var n_btns := HBoxContainer.new()
	n_btns.add_theme_constant_override("separation", 10)
	n_vbox.add_child(n_btns)

	_net_connect_btn = Button.new()
	_net_connect_btn.text = "연결하기"
	_net_connect_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_net_connect_btn.pressed.connect(_on_net_connect_pressed)
	n_btns.add_child(_net_connect_btn)

	var close_btn := Button.new()
	close_btn.text = "닫기"
	close_btn.pressed.connect(func() -> void: _net_modal.visible = false)
	n_btns.add_child(close_btn)

func toggle_multiplayer_modal() -> void:
	_net_modal.visible = not _net_modal.visible

func _on_net_connect_pressed() -> void:
	if NetManager.net_connected:
		NetManager.disconnect_net()
	else:
		NetManager.connect_to_room(_url_edit.text, _room_edit.text)

func _on_net_status_changed(connected: bool, room: String, peer_count: int) -> void:
	if connected:
		_net_btn.text = "🌐 %s (%d)" % [room, peer_count]
		_net_status_lbl.text = "상태: 연결됨 (%s · %d명)" % [room, peer_count]
		_net_connect_btn.text = "연결 끊기"
	else:
		_net_btn.text = "🌐 멀티"
		_net_status_lbl.text = "상태: 연결 안 됨"
		_net_connect_btn.text = "연결하기"

func _on_boss_state_changed(active: bool, hp: int, max_hp: int, boss_name: String) -> void:
	_boss_panel.visible = active
	if active:
		_boss_label.text = "👹 %s (%d/%d) — 철·다이너마이트 투척!" % [boss_name, hp, max_hp]
		_boss_bar.max_value = float(max_hp)
		_boss_bar.value = float(hp)

func _on_versus_status_changed(team_id: int, dist: float, heat: float, on_fire: bool, _wood: int, _iron: int, tracks: int) -> void:
	var pct: int = clampi(int((dist / 40.0) * 100.0), 0, 100)
	var fire_txt: String = "🔥화재!" if on_fire else ("%d%%" % int(heat))
	var txt: String = "%s: %d%% · 온도 %s · 선로 %d" % [("🔵 블루" if team_id == 1 else "🔴 레드"), pct, fire_txt, tracks]
	if team_id == 1:
		_blue_lbl.text = txt
	elif team_id == 2:
		_red_lbl.text = txt

func show_versus_result(winner_text: String) -> void:
	_derail_title.text = winner_text
	_derail_overlay.visible = true

func refresh_stage(stage_num: int, biome: int) -> void:
	var cfg: Dictionary = BiomeData.get_config(biome)
	var mode_txt: String = "STAGE %d · %s" % [stage_num, String(cfg["name"])]
	if GameState.game_mode == GameState.GameMode.VERSUS_1V1:
		mode_txt = "대전 1v1 · %s" % String(cfg["name"])
	elif GameState.game_mode == GameState.GameMode.VERSUS_2V2:
		mode_txt = "대전 2v2 · %s" % String(cfg["name"])

	_stage_label.text = mode_txt
	_bolts_label.text = "⚙ %d" % GameState.bolts
	_versus_panel.visible = GameState.is_versus()
	_derail_overlay.visible = false
	_shop_overlay.visible = false

func _on_bolts_changed(b: int) -> void:
	_bolts_label.text = "⚙ %d" % b
	if _shop_bolts_lbl != null:
		_shop_bolts_lbl.text = "보유 볼트: ⚙ %d" % b

func _on_bot_mode_changed(active: bool, mode_name: String) -> void:
	_bot_label.text = ("🤖 %s" % mode_name) if active else "🤖 꺼짐"

func _on_heat_changed(heat: float, on_fire: bool) -> void:
	_heat_bar.value = heat
	_heat_bar.modulate = Color(1.0, 0.25, 0.2) if on_fire else Color(1.0, 0.85, 0.4)

func _on_progress_changed(dist: float, total: float) -> void:
	_progress_bar.value = clampf((dist / maxf(1.0, total)) * 100.0, 0.0, 100.0)

func _on_inventory_changed(wood: int, iron: int, tracks: int, _craft_progress: float) -> void:
	_inv_label.text = "나무 %d | 철 %d | 선로 %d" % [wood, iron, tracks]

func _on_station_reached() -> void:
	_refresh_shop_ui()
	_shop_overlay.visible = true

func _on_train_derailed(reason: String) -> void:
	_derail_title.text = reason
	_derail_overlay.visible = true

func _refresh_shop_ui() -> void:
	_shop_bolts_lbl.text = "보유 볼트: ⚙ %d" % GameState.bolts

	for c in _wagon_list_box.get_children():
		c.queue_free()
	var w_title := Label.new()
	w_title.text = "[화차 편성 / 업그레이드]"
	_wagon_list_box.add_child(w_title)

	for i in range(GameState.wagons.size()):
		var w: Dictionary = GameState.wagons[i]
		var w_type: String = String(w["type"])
		var lvl: int = int(w["level"])
		var row := HBoxContainer.new()
		var lbl := Label.new()
		lbl.text = "%d. %s (Lv.%d)" % [i + 1, _wagon_label(w_type), lvl]
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(lbl)

		if i > 1:
			var up_btn := Button.new()
			up_btn.text = "▲"
			var idx_cap := i
			up_btn.pressed.connect(func() -> void: GameState.move_wagon(idx_cap, -1))
			row.add_child(up_btn)
		if i > 0 and i < GameState.wagons.size() - 1:
			var dn_btn := Button.new()
			dn_btn.text = "▼"
			var idx_cap := i
			dn_btn.pressed.connect(func() -> void: GameState.move_wagon(idx_cap, 1))
			row.add_child(dn_btn)

		if w_type != "engine" and lvl < 3:
			var u_btn := Button.new()
			u_btn.text = "강화 (2⚙)"
			u_btn.disabled = GameState.bolts < 2
			u_btn.pressed.connect(func() -> void: GameState.buy_or_upgrade_wagon(w_type, 2))
			row.add_child(u_btn)

		_wagon_list_box.add_child(row)

	if GameState.find_wagon_index("tank") == -1:
		var buy_tank := Button.new()
		buy_tank.text = "+ 물탱크 화차 구매 (2⚙)"
		buy_tank.disabled = GameState.bolts < 2
		buy_tank.pressed.connect(func() -> void: GameState.buy_or_upgrade_wagon("tank", 2))
		_wagon_list_box.add_child(buy_tank)

	if GameState.find_wagon_index("dynamite") == -1:
		var buy_dyn := Button.new()
		buy_dyn.text = "+ 다이너마이트 화차 구매 (3⚙)"
		buy_dyn.disabled = GameState.bolts < 3
		buy_dyn.pressed.connect(func() -> void: GameState.buy_or_upgrade_wagon("dynamite", 3))
		_wagon_list_box.add_child(buy_dyn)

	for c in _cartridge_list_box.get_children():
		c.queue_free()
	var c_title := Label.new()
	c_title.text = "[카트리지 능력]"
	_cartridge_list_box.add_child(c_title)

	var cart_defs := [
		{"id": "fast_harvest", "label": "⚡ 빠른 채집 (2⚙)"},
		{"id": "turbo_dash", "label": "💨 터보 대시 (2⚙)"},
		{"id": "power_throw", "label": "💪 파워 투척·5스택 (2⚙)"},
		{"id": "snow_boots", "label": "❄️ 설원 부츠 (2⚙)"},
	]
	for cd in cart_defs:
		var cid: String = String(cd["id"])
		var owned: bool = bool(GameState.cartridges.get(cid, false))
		var btn := Button.new()
		btn.text = ("✓ " + String(cd["label"]) + " [장착됨]") if owned else String(cd["label"])
		btn.disabled = owned or GameState.bolts < 2
		btn.pressed.connect(func() -> void: GameState.buy_cartridge(cid, 2))
		_cartridge_list_box.add_child(btn)

	for c in _branch_list_box.get_children():
		c.queue_free()
	var b_title := Label.new()
	b_title.text = "[다음 경로 선택 (월드맵)]"
	_branch_list_box.add_child(b_title)

	var options: Array[int] = BiomeData.pick_branch_options(GameState.current_biome, GameState.stage)
	for b_opt in options:
		var b_cfg: Dictionary = BiomeData.get_config(b_opt)
		var b_btn := Button.new()
		b_btn.custom_minimum_size = Vector2(0, 74)
		b_btn.text = "▶ %s행 출발!\n(%s)" % [String(b_cfg["name"]), String(b_cfg["desc"])]
		var biome_cap: int = b_opt
		b_btn.pressed.connect(func() -> void: next_biome_selected.emit(biome_cap))
		_branch_list_box.add_child(b_btn)

func _wagon_label(w_type: String) -> String:
	match w_type:
		"engine":
			return "엔진"
		"storage":
			return "보관 화차"
		"crafter":
			return "제작 화차"
		"tank":
			return "물탱크 화차"
		"dynamite":
			return "다이너마이트"
		_:
			return w_type

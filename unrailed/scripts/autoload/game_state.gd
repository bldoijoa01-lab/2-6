extends Node

enum GameMode {
	COOP,
	VERSUS_1V1,
	VERSUS_2V2,
}

var stage: int = 1
var bolts: int = 0
var current_biome: int = BiomeData.Biome.GRASSLAND
var game_mode: int = GameMode.COOP
var is_game_over: bool = false
var is_stage_clear: bool = false

func is_versus() -> bool:
	return game_mode != GameMode.COOP

var wagons: Array[Dictionary] = [
	{"type": "engine", "level": 1},
	{"type": "storage", "level": 1},
	{"type": "crafter", "level": 1},
]

var cartridges: Dictionary = {
	"fast_harvest": false,
	"turbo_dash": false,
	"power_throw": false,
	"snow_boots": false,
}

var _shop_snapshot: Dictionary = {}

func _ready() -> void:
	_register_inputs()

func reset_run_flags() -> void:
	is_game_over = false
	is_stage_clear = false

func reset_full_run() -> void:
	stage = 1
	bolts = 0
	current_biome = BiomeData.Biome.GRASSLAND
	wagons = [
		{"type": "engine", "level": 1},
		{"type": "storage", "level": 1},
		{"type": "crafter", "level": 1},
	]
	cartridges = {
		"fast_harvest": false,
		"turbo_dash": false,
		"power_throw": false,
		"snow_boots": false,
	}
	_shop_snapshot.clear()
	reset_run_flags()
	EventBus.bolts_changed.emit(bolts)

func begin_shop_snapshot() -> void:
	_shop_snapshot = {
		"bolts": bolts,
		"wagons": wagons.duplicate(true),
		"cartridges": cartridges.duplicate(true),
	}

func reset_shop_snapshot() -> void:
	if _shop_snapshot.is_empty():
		return
	bolts = int(_shop_snapshot["bolts"])
	var saved_wagons: Array = _shop_snapshot["wagons"]
	wagons.clear()
	for w in saved_wagons:
		wagons.append(w.duplicate(true))
	cartridges = _shop_snapshot["cartridges"].duplicate(true)
	EventBus.bolts_changed.emit(bolts)
	EventBus.shop_state_changed.emit()

func find_wagon_index(w_type: String) -> int:
	for i in range(wagons.size()):
		if String(wagons[i]["type"]) == w_type:
			return i
	return -1

func buy_or_upgrade_wagon(w_type: String, cost: int) -> bool:
	if bolts < cost:
		return false
	var idx: int = find_wagon_index(w_type)
	if idx == -1:
		bolts -= cost
		wagons.append({"type": w_type, "level": 1})
	else:
		var lvl: int = int(wagons[idx]["level"])
		if lvl >= 3:
			return false
		bolts -= cost
		wagons[idx]["level"] = lvl + 1
	EventBus.bolts_changed.emit(bolts)
	EventBus.shop_state_changed.emit()
	return true

func move_wagon(idx: int, delta: int) -> void:
	if idx <= 0 or idx >= wagons.size():
		return
	var target: int = idx + delta
	if target <= 0 or target >= wagons.size():
		return
	var tmp: Dictionary = wagons[idx]
	wagons[idx] = wagons[target]
	wagons[target] = tmp
	EventBus.shop_state_changed.emit()

func buy_cartridge(c_id: String, cost: int) -> bool:
	if bool(cartridges.get(c_id, false)):
		return false
	if bolts < cost:
		return false
	bolts -= cost
	cartridges[c_id] = true
	EventBus.bolts_changed.emit(bolts)
	EventBus.shop_state_changed.emit()
	return true

func add_bolts(amount: int) -> void:
	bolts += amount
	EventBus.bolts_changed.emit(bolts)

func _register_inputs() -> void:
	_bind_key("p1_up", KEY_W)
	_bind_key("p1_down", KEY_S)
	_bind_key("p1_left", KEY_A)
	_bind_key("p1_right", KEY_D)
	_bind_key("p1_action", KEY_SPACE)
	_bind_key("p1_dash", KEY_SHIFT)
	_bind_key("p1_throw", KEY_E)

	_bind_key("p2_up", KEY_UP)
	_bind_key("p2_down", KEY_DOWN)
	_bind_key("p2_left", KEY_LEFT)
	_bind_key("p2_right", KEY_RIGHT)
	_bind_key("p2_action", KEY_ENTER)
	_bind_key("p2_dash", KEY_SLASH)
	_bind_key("p2_throw", KEY_K)

	_bind_key("restart", KEY_R)
	_bind_key("bot_toggle", KEY_B)
	_bind_key("bot_auto", KEY_0)
	_bind_key("bot_wood", KEY_1)
	_bind_key("bot_iron", KEY_2)
	_bind_key("bot_track", KEY_3)
	_bind_key("bot_water", KEY_4)
	_bind_key("toggle_multiplayer", KEY_M)
	_bind_key("debug_boss", KEY_F9)

func _bind_key(action_name: String, keycode: Key) -> void:
	if not InputMap.has_action(action_name):
		InputMap.add_action(action_name)
	for ev in InputMap.action_get_events(action_name):
		if ev is InputEventKey and ev.physical_keycode == keycode:
			return
	var key_ev := InputEventKey.new()
	key_ev.physical_keycode = keycode
	InputMap.action_add_event(action_name, key_ev)

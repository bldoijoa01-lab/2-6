extends Node

var room_code: String = ""
var player_name: String = "2-6 친구"
var api_base: String = "https://class-26.bldoijoa01.workers.dev"
var broadcast_enabled: bool = true

var _http: HTTPRequest
var _last_sent_msec: int = 0
var _in_flight: bool = false

func _ready() -> void:
	var rng := RandomNumberGenerator.new()
	rng.randomize()
	room_code = "U%d" % rng.randi_range(100, 999)

	if OS.has_feature("web"):
		var qs: Variant = JavaScriptBridge.eval("window.location.search || ''")
		if qs is String:
			_parse_query(String(qs))

	_http = HTTPRequest.new()
	_http.timeout = 4.0
	_http.request_completed.connect(_on_request_completed)
	add_child(_http)

func _parse_query(qs: String) -> void:
	var raw: String = qs.trim_prefix("?")
	if raw.is_empty():
		return
	for part in raw.split("&"):
		var kv: PackedStringArray = part.split("=", true, 1)
		if kv.size() != 2:
			continue
		var k: String = kv[0]
		var v: String = kv[1].uri_decode()
		if k == "name" and not v.is_empty():
			player_name = v
		elif k == "api" and v.begins_with("http"):
			api_base = v.trim_suffix("/")

func send_snapshot(payload: Dictionary, force: bool = false) -> void:
	if not broadcast_enabled or DisplayServer.get_name() == "headless":
		return
	var now_ms: int = Time.get_ticks_msec()
	if not force and (now_ms - _last_sent_msec < 1200):
		return
	if _in_flight:
		return

	_last_sent_msec = now_ms
	_in_flight = true
	var body_dict: Dictionary = payload.duplicate(true)
	body_dict["code"] = room_code
	body_dict["host"] = player_name

	var json_str: String = JSON.stringify(body_dict)
	var headers := PackedStringArray(["Content-Type: application/json"])
	var err: int = _http.request(api_base + "/api/unrailed/state", headers, HTTPClient.METHOD_POST, json_str)
	if err != OK:
		_in_flight = false

func _on_request_completed(_result: int, _response_code: int, _headers: PackedStringArray, _body: PackedByteArray) -> void:
	_in_flight = false

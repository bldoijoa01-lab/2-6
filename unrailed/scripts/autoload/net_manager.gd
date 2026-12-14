extends Node

signal remote_event_received(peer_id: String, event_type: String, payload: Dictionary)

var _peer := WebSocketPeer.new()
var net_connected: bool = false
var _connecting: bool = false
var room_code: String = "room1"
var my_id: String = ""
var remote_peers: Dictionary = {} # peer_id -> { pos: Vector3, facing: Vector3, held_type: int, held_count: int }
var peer_count: int = 1
var _send_timer: float = 0.0

func connect_to_room(ws_url: String, p_room: String) -> void:
	disconnect_net()
	room_code = p_room.strip_edges()
	if room_code.is_empty():
		room_code = "room1"
	var err: int = _peer.connect_to_url(ws_url.strip_edges())
	if err == OK:
		_connecting = true
	else:
		EventBus.net_status_changed.emit(false, room_code, 1)

func disconnect_net() -> void:
	if _peer.get_ready_state() != WebSocketPeer.STATE_CLOSED:
		_peer.close()
	net_connected = false
	_connecting = false
	my_id = ""
	remote_peers.clear()
	peer_count = 1
	EventBus.net_status_changed.emit(false, room_code, 1)

func _process(delta: float) -> void:
	if not _connecting and not net_connected:
		return
	_peer.poll()
	var state := _peer.get_ready_state()

	if state == WebSocketPeer.STATE_OPEN:
		if _connecting:
			_connecting = false
			net_connected = true
			_send_json({"type": "join", "room": room_code})
			EventBus.net_status_changed.emit(true, room_code, peer_count)
		while _peer.get_available_packet_count() > 0:
			var pkt: PackedByteArray = _peer.get_packet()
			_handle_packet(pkt.get_string_from_utf8())
	elif state == WebSocketPeer.STATE_CLOSED:
		if _connecting or net_connected:
			disconnect_net()

	if _send_timer > 0.0:
		_send_timer -= delta

func send_player_state(pos: Vector3, facing: Vector3, held_type: int, held_count: int) -> void:
	if not net_connected or _send_timer > 0.0:
		return
	_send_timer = 0.05
	_send_json({
		"type": "state",
		"pos": [pos.x, pos.y, pos.z],
		"facing": [facing.x, facing.y, facing.z],
		"held_type": held_type,
		"held_count": held_count,
	})

func send_event(event_type: String, payload: Dictionary) -> void:
	if not net_connected:
		return
	_send_json({
		"type": "event",
		"event_type": event_type,
		"payload": payload,
	})

func _send_json(dict: Dictionary) -> void:
	if _peer.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_peer.send_text(JSON.stringify(dict))

func _handle_packet(raw: String) -> void:
	var parsed: Variant = JSON.parse_string(raw)
	if not (parsed is Dictionary):
		return
	var msg: Dictionary = parsed
	var t: String = String(msg.get("type", ""))
	match t:
		"welcome":
			my_id = String(msg.get("id", ""))
			peer_count = int(msg.get("count", 1))
			EventBus.net_status_changed.emit(true, room_code, peer_count)
		"peers":
			peer_count = int(msg.get("count", 1))
			var active_ids: Array = msg.get("ids", [])
			for pid in remote_peers.keys():
				if not (pid in active_ids):
					remote_peers.erase(pid)
			EventBus.net_status_changed.emit(true, room_code, peer_count)
		"state":
			var pid: String = String(msg.get("id", ""))
			if pid.is_empty() or pid == my_id:
				return
			var p_arr: Array = msg.get("pos", [5.0, 0.0, 7.0])
			var f_arr: Array = msg.get("facing", [1.0, 0.0, 0.0])
			remote_peers[pid] = {
				"pos": Vector3(float(p_arr[0]), float(p_arr[1]), float(p_arr[2])),
				"facing": Vector3(float(f_arr[0]), float(f_arr[1]), float(f_arr[2])),
				"held_type": int(msg.get("held_type", 0)),
				"held_count": int(msg.get("held_count", 0)),
			}
		"event":
			var pid: String = String(msg.get("id", ""))
			if pid.is_empty() or pid == my_id:
				return
			var ev_type: String = String(msg.get("event_type", ""))
			var payload: Dictionary = msg.get("payload", {})
			remote_event_received.emit(pid, ev_type, payload)

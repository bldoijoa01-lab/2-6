class_name ItemData
extends RefCounted

enum Type {
	NONE,
	AXE,
	PICKAXE,
	BUCKET_EMPTY,
	BUCKET_WATER,
	WOOD,
	IRON,
	TRACK,
	DYNAMITE,
	BOLT,
}

const MAX_STACK: int = 3

static func is_stackable(t: int) -> bool:
	return t == Type.WOOD or t == Type.IRON or t == Type.TRACK

static func is_tool_type(t: int) -> bool:
	return t == Type.AXE or t == Type.PICKAXE or t == Type.BUCKET_EMPTY or t == Type.BUCKET_WATER

static func get_color(t: int) -> Color:
	match t:
		Type.AXE:
			return Color(0.85, 0.35, 0.25)
		Type.PICKAXE:
			return Color(0.35, 0.65, 0.90)
		Type.BUCKET_EMPTY:
			return Color(0.65, 0.68, 0.72)
		Type.BUCKET_WATER:
			return Color(0.20, 0.65, 0.98)
		Type.WOOD:
			return Color(0.58, 0.36, 0.18)
		Type.IRON:
			return Color(0.75, 0.78, 0.85)
		Type.TRACK:
			return Color(0.45, 0.32, 0.22)
		Type.DYNAMITE:
			return Color(0.95, 0.18, 0.15)
		Type.BOLT:
			return Color(0.98, 0.82, 0.18)
		_:
			return Color.WHITE

static func get_label(t: int) -> String:
	match t:
		Type.AXE:
			return "도끼"
		Type.PICKAXE:
			return "곡괭이"
		Type.BUCKET_EMPTY:
			return "빈 양동이"
		Type.BUCKET_WATER:
			return "물 양동이"
		Type.WOOD:
			return "나무"
		Type.IRON:
			return "철"
		Type.TRACK:
			return "선로"
		Type.DYNAMITE:
			return "다이너마이트"
		Type.BOLT:
			return "볼트"
		_:
			return ""

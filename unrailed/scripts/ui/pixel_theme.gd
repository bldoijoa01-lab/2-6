class_name PixelTheme
extends RefCounted

const PIXEL_FONT: Font = preload("res://assets/fonts/DungGeunMo.ttf")

static func make_box(bg: Color, border: Color, border_w: int = 3, bottom_w: int = 5, pad_h: int = 10, pad_v: int = 7, shadow_off: int = 4) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.border_width_left = border_w
	sb.border_width_top = border_w
	sb.border_width_right = border_w
	sb.border_width_bottom = bottom_w
	sb.corner_radius_top_left = 0
	sb.corner_radius_top_right = 0
	sb.corner_radius_bottom_left = 0
	sb.corner_radius_bottom_right = 0
	sb.anti_aliasing = false
	sb.content_margin_left = float(pad_h)
	sb.content_margin_right = float(pad_h)
	sb.content_margin_top = float(pad_v)
	sb.content_margin_bottom = float(pad_v)
	if shadow_off > 0:
		sb.shadow_color = Color(0.02, 0.03, 0.06, 0.88)
		sb.shadow_size = 0
		sb.shadow_offset = Vector2(float(shadow_off), float(shadow_off))
	return sb

static func build() -> Theme:
	var t := Theme.new()
	t.default_font = PIXEL_FONT
	t.default_font_size = 16

	# PanelContainer
	t.set_stylebox("panel", "PanelContainer", make_box(Color(0.08, 0.11, 0.19, 0.94), Color(0.32, 0.42, 0.58), 3, 5, 12, 10, 5))

	# Button
	t.set_stylebox("normal", "Button", make_box(Color(0.15, 0.21, 0.34), Color(0.42, 0.54, 0.72), 3, 5, 12, 7, 3))
	t.set_stylebox("hover", "Button", make_box(Color(0.22, 0.30, 0.48), Color(0.98, 0.78, 0.24), 3, 5, 12, 7, 3))
	t.set_stylebox("pressed", "Button", make_box(Color(0.10, 0.14, 0.24), Color(0.98, 0.78, 0.24), 3, 3, 12, 8, 1))
	t.set_stylebox("disabled", "Button", make_box(Color(0.11, 0.13, 0.20, 0.75), Color(0.24, 0.28, 0.36), 3, 3, 12, 7, 0))
	t.set_stylebox("focus", "Button", make_box(Color(0.22, 0.30, 0.48), Color(0.98, 0.78, 0.24), 3, 5, 12, 7, 3))
	t.set_color("font_color", "Button", Color(0.96, 0.98, 1.0))
	t.set_color("font_hover_color", "Button", Color(1.0, 0.92, 0.55))
	t.set_color("font_pressed_color", "Button", Color(1.0, 0.85, 0.35))
	t.set_color("font_disabled_color", "Button", Color(0.50, 0.56, 0.66))
	t.set_constant("outline_size", "Button", 3)
	t.set_color("font_outline_color", "Button", Color(0.03, 0.05, 0.09, 1.0))

	# ProgressBar
	t.set_stylebox("background", "ProgressBar", make_box(Color(0.05, 0.07, 0.13), Color(0.32, 0.42, 0.58), 3, 3, 2, 2, 0))
	t.set_stylebox("fill", "ProgressBar", make_box(Color(0.96, 0.65, 0.12), Color(1.0, 0.88, 0.45), 0, 0, 0, 0, 0))
	t.set_color("font_color", "ProgressBar", Color(1.0, 1.0, 1.0))
	t.set_constant("outline_size", "ProgressBar", 3)
	t.set_color("font_outline_color", "ProgressBar", Color(0.03, 0.05, 0.09, 1.0))

	# LineEdit
	t.set_stylebox("normal", "LineEdit", make_box(Color(0.05, 0.08, 0.15), Color(0.36, 0.48, 0.66), 3, 3, 10, 6, 0))
	t.set_stylebox("focus", "LineEdit", make_box(Color(0.06, 0.10, 0.18), Color(0.98, 0.78, 0.24), 3, 3, 10, 6, 0))
	t.set_color("font_color", "LineEdit", Color(0.96, 0.98, 1.0))

	# Label
	t.set_color("font_color", "Label", Color(0.96, 0.98, 1.0))
	t.set_constant("outline_size", "Label", 3)
	t.set_color("font_outline_color", "Label", Color(0.03, 0.05, 0.09, 1.0))
	t.set_constant("shadow_offset_x", "Label", 2)
	t.set_constant("shadow_offset_y", "Label", 2)
	t.set_color("font_shadow_color", "Label", Color(0.0, 0.0, 0.0, 0.8))

	return t

static func style_accent_button(btn: Button, bg: Color, border: Color) -> void:
	btn.add_theme_stylebox_override("normal", make_box(bg, border, 3, 5, 12, 7, 3))
	btn.add_theme_stylebox_override("hover", make_box(bg.lightened(0.15), Color(1.0, 0.90, 0.35), 3, 5, 12, 7, 3))
	btn.add_theme_stylebox_override("pressed", make_box(bg.darkened(0.18), Color(1.0, 0.90, 0.35), 3, 3, 12, 8, 1))
	btn.add_theme_stylebox_override("focus", make_box(bg.lightened(0.15), Color(1.0, 0.90, 0.35), 3, 5, 12, 7, 3))

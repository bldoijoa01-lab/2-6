class_name FxManager
extends Node3D

func spawn_burst(pos: Vector3, color: Color, count: int = 8, speed: float = 4.0) -> void:
	var rng := RandomNumberGenerator.new()
	rng.randomize()

	for i in range(count):
		var cube := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3.ONE * rng.randf_range(0.12, 0.22)
		cube.mesh = box
		var mat := StandardMaterial3D.new()
		mat.albedo_color = color
		cube.material_override = mat
		cube.position = pos + Vector3(rng.randf_range(-0.18, 0.18), 0.2, rng.randf_range(-0.18, 0.18))
		add_child(cube)

		var target := cube.position + Vector3(
			rng.randf_range(-1.0, 1.0) * speed * 0.28,
			rng.randf_range(0.35, 1.15),
			rng.randf_range(-1.0, 1.0) * speed * 0.28
		)
		var tw := create_tween()
		tw.set_parallel(true)
		tw.tween_property(cube, "position", target, 0.35).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_property(cube, "scale", Vector3.ZERO, 0.42)
		tw.chain().tween_callback(cube.queue_free)

func spawn_ring(pos: Vector3, color: Color, radius: float = 1.6) -> void:
	var ring := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.5, 0.06, 0.5)
	ring.mesh = box
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(color.r, color.g, color.b, 0.72)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ring.material_override = mat
	ring.position = Vector3(pos.x, 0.06, pos.z)
	add_child(ring)

	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(ring, "scale", Vector3(radius * 2.0, 1.0, radius * 2.0), 0.32)
	tw.tween_property(mat, "albedo_color:a", 0.0, 0.32)
	tw.chain().tween_callback(ring.queue_free)

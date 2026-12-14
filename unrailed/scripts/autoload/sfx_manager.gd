extends Node

const SAMPLE_RATE: int = 22050
const POOL_SIZE: int = 6

var muted: bool = false
var _streams: Dictionary = {}
var _pool: Array[AudioStreamPlayer] = []
var _pool_idx: int = 0

func _ready() -> void:
	for i in range(POOL_SIZE):
		var p := AudioStreamPlayer.new()
		p.volume_db = -6.0
		add_child(p)
		_pool.append(p)

	_streams["chop"] = _synth_tone(210.0, 110.0, 0.08, false)
	_streams["mine"] = _synth_tone(640.0, 420.0, 0.09, false)
	_streams["track"] = _synth_tone(340.0, 520.0, 0.07, false)
	_streams["pickup"] = _synth_tone(480.0, 720.0, 0.07, false)
	_streams["throw"] = _synth_tone(320.0, 600.0, 0.11, false)
	_streams["splash"] = _synth_tone(420.0, 180.0, 0.18, true)
	_streams["explode"] = _synth_tone(150.0, 45.0, 0.34, true)
	_streams["bolt"] = _synth_tone(720.0, 1180.0, 0.14, false)
	_streams["boss_hit"] = _synth_tone(260.0, 95.0, 0.16, true)
	_streams["clear"] = _synth_tone(520.0, 980.0, 0.28, false)
	_streams["derail"] = _synth_tone(220.0, 70.0, 0.38, true)

func play(sfx_name: String) -> void:
	if muted or not _streams.has(sfx_name) or _pool.is_empty():
		return
	var player: AudioStreamPlayer = _pool[_pool_idx]
	_pool_idx = (_pool_idx + 1) % _pool.size()
	player.stream = _streams[sfx_name]
	player.play()

func _synth_tone(freq_start: float, freq_end: float, duration: float, add_noise: bool) -> AudioStreamWAV:
	var total_samples: int = maxi(1, int(SAMPLE_RATE * duration))
	var data := PackedByteArray()
	data.resize(total_samples * 2)

	var phase: float = 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(freq_start * 100.0)

	for i in range(total_samples):
		var t: float = float(i) / float(total_samples)
		var freq: float = lerpf(freq_start, freq_end, t)
		phase += (TAU * freq) / float(SAMPLE_RATE)
		var env: float = 1.0 - t
		var sample_val: float = sin(phase) * env
		if add_noise:
			sample_val = (sample_val * 0.55) + (rng.randf_range(-1.0, 1.0) * 0.45 * env)
		var pcm: int = clampi(int(sample_val * 22000.0), -32767, 32767)
		data.encode_s16(i * 2, pcm)

	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	wav.data = data
	return wav

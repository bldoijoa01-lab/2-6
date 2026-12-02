package kr.class26.board;

import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Scanner;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** 앱 안에서 직접 하는 받아쓰기(고성능): 마이크를 끊김 없이 계속 녹음(AudioRecord 16kHz)하면서 말이 있는 구간만 잘라
 *  우리 서버의 Whisper(/api/stt)에 보내 글자로 받음. 브라우저 방식과 달리 녹음을 껐다 켜는 순간이 없어 말이 빠지지 않고,
 *  말 시작 직전 0.4초도 함께 보내 첫 음절이 잘리지 않음. 결과는 말한 순서대로 칠판 화면(JS)에 전달. */
final class NativeStt {
    private static final int SR = 16000, FRAME = 320;   // 20ms
    private final WebView web; private final Handler ui = new Handler(Looper.getMainLooper());
    private volatile boolean run = false; private Thread th;
    private final ExecutorService pool = Executors.newFixedThreadPool(2);
    private long seqNext = 0, seqShown = 0; private final java.util.TreeMap<Long, String> done = new java.util.TreeMap<>();
    private int inflight = 0;

    NativeStt(WebView w) { web = w; }

    static boolean available() { return AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT) > 0; }

    synchronized void start() {
        if (run) return; run = true; seqNext = 0; seqShown = 0; done.clear(); inflight = 0;
        th = new Thread(new Runnable() { @Override public void run() { loop(); } }, "native-stt"); th.start();
    }

    synchronized void stop() { run = false; if (th != null) th.interrupt(); }

    private void ev(String type, String extra) {
        final String js = "window.__sttEvent && window.__sttEvent(" + "{type:'" + type + "'" + (extra == null ? "" : "," + extra) + "})";
        ui.post(new Runnable() { @Override public void run() { try { web.evaluateJavascript(js, null); } catch (Exception e) { } } });
    }

    private void loop() {
        AudioRecord ar = null;
        try {
            int min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            int src = MediaRecorder.AudioSource.VOICE_RECOGNITION;
            ar = new AudioRecord(src, SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, FRAME * 2 * 25));
            if (ar.getState() != AudioRecord.STATE_INITIALIZED) { ev("err", "msg:'마이크를 열지 못했어요 (마이크 권한 확인)'"); run = false; return; }
            ar.startRecording(); ev("on", null);
            short[] buf = new short[FRAME];
            final int PRE = 20;                                   // 말 시작 직전 0.4초
            short[][] ring = new short[PRE][FRAME]; int rp = 0, rn = 0;
            ByteArrayOutputStream seg = null; int speechFrames = 0, quiet = 0, segFrames = 0; double peak = 0, nf = 0.008; int loud = 0;
            while (run) {
                int n = 0; while (n < FRAME && run) { int r = ar.read(buf, n, FRAME - n); if (r <= 0) { Thread.sleep(5); continue; } n += r; }
                if (!run) break;
                double sum = 0; for (int i = 0; i < FRAME; i++) { double v = buf[i] / 32768.0; sum += v * v; } double rms = Math.sqrt(sum / FRAME);
                double thr = Math.max(0.016, nf * 3.0); boolean talk = rms > thr;
                if (!talk) nf = nf * 0.985 + rms * 0.015;        // 조용할 때 주변 소음 크기를 계속 갱신 → 교실 소음에 맞춰 기준이 자동 조절
                if (seg == null) {
                    System.arraycopy(buf, 0, ring[rp], 0, FRAME); rp = (rp + 1) % PRE; if (rn < PRE) rn++;
                    loud = talk ? loud + 1 : 0;
                    if (loud >= 3) {                                // 60ms 이상 말소리 → 구간 시작 (직전 소리부터 포함)
                        seg = new ByteArrayOutputStream(); int start = (rp - rn + PRE) % PRE;
                        for (int k = 0; k < rn; k++) put(seg, ring[(start + k) % PRE]);
                        speechFrames = loud; quiet = 0; segFrames = rn; peak = rms; ev("sp", null); rn = 0; loud = 0;
                    }
                } else {
                    put(seg, buf); segFrames++;
                    if (talk) { speechFrames++; quiet = 0; if (rms > peak) peak = rms; } else quiet++;
                    boolean sentenceEnd = (speechFrames >= 50 && quiet >= 18) || (speechFrames >= 10 && peak > 0.06 && quiet >= 30);   // 말이 1초 이상이면 0.36초 쉴 때, 짧은 한마디는 0.6초 쉴 때 끝냄
                    boolean tooLong = segFrames >= 600;             // 12초가 넘으면 강제로 끊음
                    boolean noise = segFrames >= 150 && speechFrames < 8;   // 3초가 지나도 말이 거의 없으면 잡음으로 보고 버림
                    if (sentenceEnd || tooLong || noise) {
                        if (!noise && (speechFrames >= 25 || (speechFrames >= 8 && peak > 0.06))) send(seg.toByteArray());   // 0.5초 이상의 말 또는 또렷한 짧은 한마디만 전송
                        else ev("drop", null);
                        seg = null; rn = 0; loud = 0;
                    }
                }
            }
        } catch (InterruptedException ie) {
        } catch (Throwable t) { ev("err", "msg:'받아쓰기 오류: " + String.valueOf(t.getMessage()).replace("'", "") + "'"); }
        finally { try { if (ar != null) { ar.stop(); ar.release(); } } catch (Exception e) { } run = false; ev("off", null); }
    }

    private static void put(ByteArrayOutputStream o, short[] s) { for (int i = 0; i < s.length; i++) { o.write(s[i] & 0xff); o.write((s[i] >> 8) & 0xff); } }

    private static byte[] wav(byte[] pcm) {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); int len = pcm.length;
        byte[] h = new byte[44];
        System.arraycopy("RIFF".getBytes(), 0, h, 0, 4); le(h, 4, 36 + len); System.arraycopy("WAVEfmt ".getBytes(), 0, h, 8, 8); le(h, 16, 16); h[20] = 1; h[22] = 1; le(h, 24, SR); le(h, 28, SR * 2); h[32] = 2; h[34] = 16;
        System.arraycopy("data".getBytes(), 0, h, 36, 4); le(h, 40, len);
        o.write(h, 0, 44); o.write(pcm, 0, len); return o.toByteArray();
    }
    private static void le(byte[] b, int off, int v) { b[off] = (byte) v; b[off + 1] = (byte) (v >> 8); b[off + 2] = (byte) (v >> 16); b[off + 3] = (byte) (v >> 24); }

    private synchronized void deliver(long seq, String text) {
        done.put(seq, text); inflight = Math.max(0, inflight - 1);
        while (done.containsKey(seqShown)) { String t = done.remove(seqShown); seqShown++; if (t != null && !t.isEmpty()) ev("text", "text:" + JSONObject.quote(t)); }
        ev("busy", "n:" + inflight);
    }

    private void send(final byte[] pcm) {
        final byte[] body = wav(pcm); final long seq; synchronized (this) { seq = seqNext++; inflight++; } ev("busy", "n:" + inflight);
        pool.execute(new Runnable() { @Override public void run() {
            String text = ""; String errMsg = null;
            for (int attempt = 0; attempt < 2 && text.isEmpty() && errMsg == null; attempt++) {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(Cfg.BASE + "/api/stt").openConnection(); c.setConnectTimeout(8000); c.setReadTimeout(25000); c.setRequestMethod("POST"); c.setDoOutput(true);
                    c.setRequestProperty("authorization", "Bearer " + Cfg.token(ctxless())); c.setRequestProperty("content-type", "audio/wav");
                    OutputStream os = c.getOutputStream(); os.write(body); os.close();
                    int code = c.getResponseCode(); InputStream is = code == 200 ? c.getInputStream() : c.getErrorStream();
                    String s = is == null ? "" : new Scanner(is, "UTF-8").useDelimiter("\\A").next(); if (is != null) is.close();
                    if (code == 200) { JSONObject j = new JSONObject(s); text = j.optString("text", "").trim(); break; }
                    if (code == 401 || code == 403) errMsg = "칠판 로그인이 필요해요"; else if (code == 501) errMsg = "서버에 AI 받아쓰기가 꺼져 있어요";
                } catch (Exception e) { /* 한 번 더 시도 */ }
            }
            if (errMsg != null) ev("err", "msg:'" + errMsg + "'");
            deliver(seq, text);
        } });
    }

    private static android.content.Context ctx = null;
    static void init(android.content.Context c) { ctx = c.getApplicationContext(); }
    private static android.content.Context ctxless() { return ctx; }
}

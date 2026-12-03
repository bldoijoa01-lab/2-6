package kr.class26.board;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.WebView;

import org.json.JSONObject;

import java.util.ArrayList;

/** 앱 안 '기본 인식': 안드로이드 기본 음성 인식(SpeechRecognizer)을 계속 이어 들으며, 말하는 대로 흐린 글자(partial)와 확정 문장(final)을 칠판 화면(JS)에 전달.
 *  인식이 끊기면(말이 없을 때 등) 바로 다시 시작하고, 끊기는 순간 아직 확정 안 된 말도 버리지 않고 확정 처리. */
final class NativeBasic {
    private final Context ctx; private final WebView web; private final Handler ui = new Handler(Looper.getMainLooper());
    private SpeechRecognizer sr; private volatile boolean run = false; private String lastPartial = ""; private int fails = 0; private long startedAt = 0;

    NativeBasic(Context c, WebView w) { ctx = c.getApplicationContext(); web = w; }

    static boolean available(Context c) { try { return SpeechRecognizer.isRecognitionAvailable(c); } catch (Throwable t) { return false; } }

    private void ev(String type, String extra) {
        final String js = "window.__sttEvent && window.__sttEvent({type:'" + type + "'" + (extra == null ? "" : "," + extra) + "})";
        ui.post(new Runnable() { @Override public void run() { try { web.evaluateJavascript(js, null); } catch (Exception e) { } } });
    }

    void start() { ui.post(new Runnable() { @Override public void run() { if (run) return; run = true; fails = 0; ev("on", null); begin(); } }); }
    void stop() { ui.post(new Runnable() { @Override public void run() { run = false; kill(); ev("off", null); } }); }

    private void kill() { try { if (sr != null) { sr.setRecognitionListener(null); sr.cancel(); sr.destroy(); } } catch (Throwable t) { } sr = null; }

    private void flushPartial() { if (!lastPartial.isEmpty()) { ev("final", "text:" + JSONObject.quote(lastPartial)); lastPartial = ""; } }

    private void again(long delay) { ui.postDelayed(new Runnable() { @Override public void run() { if (run) begin(); } }, delay); }

    private void begin() {
        if (!run) return; kill();
        try {
            sr = SpeechRecognizer.createSpeechRecognizer(ctx);
            sr.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle p) { startedAt = System.currentTimeMillis(); }
                @Override public void onBeginningOfSpeech() { ev("sp", null); }
                @Override public void onRmsChanged(float v) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onEvent(int t, Bundle b) { }
                @Override public void onPartialResults(Bundle b) {
                    ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (l == null || l.isEmpty()) return;
                    lastPartial = l.get(0); ev("partial", "text:" + JSONObject.quote(lastPartial));
                }
                @Override public void onResults(Bundle b) {
                    ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String t = (l == null || l.isEmpty()) ? lastPartial : l.get(0); lastPartial = "";
                    if (t != null && !t.trim().isEmpty()) ev("final", "text:" + JSONObject.quote(t.trim()));
                    fails = 0; again(120);
                }
                @Override public void onError(int code) {
                    flushPartial();
                    if (code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { run = false; kill(); ev("err", "msg:'마이크 권한을 허용해 주세요'"); ev("off", null); return; }
                    boolean quick = code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;   // 말이 없어서 끊긴 것: 바로 이어 듣기
                    long ran = System.currentTimeMillis() - startedAt; fails = (quick || ran > 4000) ? 0 : Math.min(fails + 1, 6);
                    if (code == SpeechRecognizer.ERROR_NETWORK || code == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || code == SpeechRecognizer.ERROR_SERVER) ev("err", "msg:'연결이 불안정해요 · 자동으로 다시 시도 중'");
                    again(quick ? 100 : Math.min(800 + fails * 800, 6000));
                }
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR"); i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true); i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, ctx.getPackageName());
            i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L);   // 말이 잠깐 끊겨도 문장을 너무 빨리 끝내지 않음
            i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
            sr.startListening(i);
        } catch (Throwable t) { ev("err", "msg:'기본 인식을 시작하지 못했어요'"); again(2500); }
    }
}

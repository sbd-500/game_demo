// === [The Way of the Fist · Web Audio 8-Bit Sound & BGM Engine] ===
(function () {
  'use strict';

  var SFX_VOL = 0.48;
  var BGM_VOL = 0.16; // 효과음 대비 약 33% 수준

  var ctx = null;
  var masterGain = null;
  var sfxGain = null;
  var bgmGain = null;
  var bgmTrackGain = null;
  var noiseBuf = null;

  var muted = false;
  var bgmPaused = false;
  var bgmFinished = false;
  var desiredBgm = null;
  var currentBgm = null;
  var bgmTimer = null;
  var bgmStep = 0;
  var nextNoteTime = 0;

  function ensureContext() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 1;
      masterGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = SFX_VOL;
      sfxGain.connect(masterGain);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = BGM_VOL;
      bgmGain.connect(masterGain);

      var len = Math.floor(ctx.sampleRate * 1.0);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function unlock() {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(function () {
        if (desiredBgm && !muted && !bgmPaused && !bgmFinished && !bgmTimer) {
          startScheduler();
        }
      }).catch(function () {});
    } else if (ctx.state === 'running') {
      if (desiredBgm && !muted && !bgmPaused && !bgmFinished && !bgmTimer) {
        startScheduler();
      }
    }
  }

  // 브라우저 자동재생 정책 해제용 최초 입력 리스너 (캡처 단계)
  window.addEventListener('keydown', unlock, true);
  window.addEventListener('pointerdown', unlock, true);

  function canPlaySfx() {
    return !muted && ctx && ctx.state === 'running' && sfxGain;
  }

  function mtof(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function tone(dest, type, freqStart, freqEnd, startTime, dur, vol, filterFreq) {
    if (!ctx || !dest || dur <= 0) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type;

    var f0 = Math.max(20, freqStart);
    var f1 = Math.max(20, freqEnd || freqStart);
    osc.frequency.setValueAtTime(f0, startTime);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(f1, startTime + dur);
    }

    var peak = Math.max(0.0005, vol);
    var attack = Math.min(0.006, dur * 0.2);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    if (filterFreq) {
      var flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.015);
  }

  function noise(dest, startTime, dur, vol, filterType, freqStart, freqEnd) {
    if (!ctx || !dest || !noiseBuf || dur <= 0) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    var flt = ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    var f0 = Math.max(40, freqStart || 1000);
    flt.frequency.setValueAtTime(f0, startTime);
    if (freqEnd && freqEnd !== f0) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + dur);
    }
    if (flt.type === 'bandpass') flt.Q.value = 1.2;

    var g = ctx.createGain();
    var peak = Math.max(0.0005, vol);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);

    src.start(startTime);
    src.stop(startTime + dur + 0.015);
  }

  // === [1. 8비트 아케이드 효과음 (SFX)] ===
  function sfxPunch() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'square', 290, 95, t, 0.055, 0.32, 2200);
    noise(sfxGain, t, 0.04, 0.26, 'bandpass', 1400, 700);
  }

  function sfxKick() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'triangle', 185, 48, t, 0.11, 0.45);
    tone(sfxGain, 'square', 140, 55, t, 0.08, 0.25, 1400);
    noise(sfxGain, t, 0.085, 0.32, 'lowpass', 900, 320);
  }

  function sfxHurt() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'sawtooth', 230, 110, t, 0.08, 0.34, 1500);
    tone(sfxGain, 'square', 140, 65, t + 0.05, 0.11, 0.30, 1100);
    noise(sfxGain, t, 0.07, 0.24, 'bandpass', 700, 300);
  }

  function sfxClash() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'square', 1520, 1440, t, 0.19, 0.22);
    tone(sfxGain, 'triangle', 2280, 2190, t, 0.21, 0.26);
    tone(sfxGain, 'square', 3180, 2980, t, 0.14, 0.16);
    noise(sfxGain, t, 0.045, 0.36, 'highpass', 2600, 1800);
  }

  function sfxGuard() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'triangle', 165, 70, t, 0.065, 0.38);
    noise(sfxGain, t, 0.04, 0.22, 'lowpass', 650, 250);
  }

  function sfxParry() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    noise(sfxGain, t, 0.032, 0.34, 'highpass', 3000, 1800);
    tone(sfxGain, 'triangle', 980, 420, t, 0.055, 0.38);
    tone(sfxGain, 'square', 1760, 1720, t + 0.008, 0.16, 0.18, 4200);
    tone(sfxGain, 'triangle', 2637, 2580, t + 0.01, 0.22, 0.24);
    tone(sfxGain, 'sine', 3520, 3440, t + 0.012, 0.25, 0.15);
  }

  function sfxDash() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    noise(sfxGain, t, 0.11, 0.30, 'bandpass', 1600, 420);
    tone(sfxGain, 'triangle', 320, 130, t, 0.08, 0.24);
  }

  function sfxDeflect() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    noise(sfxGain, t, 0.035, 0.36, 'highpass', 2800, 1600);
    tone(sfxGain, 'square', 1240, 980, t, 0.11, 0.22, 3800);
    tone(sfxGain, 'triangle', 1860, 1520, t + 0.005, 0.15, 0.24);
    tone(sfxGain, 'sine', 2780, 2620, t + 0.008, 0.18, 0.16);
  }

  function sfxWarn() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'triangle', 1320, 1980, t, 0.045, 0.28);
    tone(sfxGain, 'square', 2240, 1760, t + 0.015, 0.065, 0.16, 4200);
    noise(sfxGain, t, 0.028, 0.18, 'highpass', 3200, 2200);
  }

  function sfxUnblockable() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'sawtooth', 185, 118, t, 0.20, 0.34, 920);
    tone(sfxGain, 'square', 277, 165, t + 0.015, 0.19, 0.24, 1100);
    tone(sfxGain, 'triangle', 92, 62, t, 0.24, 0.36);
    noise(sfxGain, t, 0.14, 0.22, 'lowpass', 520, 180);
  }

  function duckBgm(durSec) {
    if (!ctx || !bgmGain || muted) return;
    var dur = durSec || 0.35;
    var now = ctx.currentTime;
    var duckVol = Math.max(0.0005, BGM_VOL * 0.18);
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
    bgmGain.gain.linearRampToValueAtTime(duckVol, now + 0.025);
    bgmGain.gain.setValueAtTime(duckVol, now + Math.max(0.03, dur * 0.45));
    bgmGain.gain.linearRampToValueAtTime(BGM_VOL, now + dur);
  }

  function sfxBreak() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'sawtooth', 340, 55, t, 0.22, 0.36, 1800);
    noise(sfxGain, t, 0.16, 0.42, 'bandpass', 1800, 400);
    tone(sfxGain, 'square', 1350, 920, t + 0.02, 0.05, 0.22);
    tone(sfxGain, 'square', 980, 640, t + 0.06, 0.055, 0.20);
    tone(sfxGain, 'square', 1720, 1100, t + 0.10, 0.06, 0.18);
  }

  function sfxDragonKick() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'sawtooth', 190, 760, t, 0.20, 0.26, 2600);
    tone(sfxGain, 'sawtooth', 760, 320, t + 0.20, 0.22, 0.24, 2000);
    noise(sfxGain, t, 0.20, 0.30, 'bandpass', 450, 2400);
    noise(sfxGain, t + 0.20, 0.20, 0.26, 'bandpass', 2400, 700);
    var arp = [74, 77, 81, 86]; // D5, F5, A5, D6
    for (var i = 0; i < arp.length; i++) {
      var f = mtof(arp[i]);
      tone(sfxGain, 'square', f, f, t + i * 0.055, 0.09, 0.20);
    }
  }

  function sfxDoorSwitch() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'triangle', 140, 75, t, 0.06, 0.34);
    tone(sfxGain, 'square', 440, 587, t, 0.055, 0.16, 1800);
  }

  function sfxDoorOpen() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    noise(sfxGain, t, 0.45, 0.30, 'lowpass', 500, 180);
    tone(sfxGain, 'sawtooth', 95, 55, t, 0.40, 0.26, 480);
    var notes = [62, 69, 74]; // D4, A4, D5
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone(sfxGain, 'square', f, f, t + 0.08 + i * 0.11, 0.16, 0.22, 2400);
    }
  }

  function sfxHeal() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    var notes = [74, 76, 81, 86]; // D5, E5, A5, D6
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone(sfxGain, 'triangle', f, f, t + i * 0.07, 0.14, 0.26);
      tone(sfxGain, 'square', f, f, t + i * 0.07, 0.09, 0.14, 2600);
    }
  }

  function sfxContinue() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'square', mtof(83), mtof(83), t, 0.07, 0.28);       // B5
    tone(sfxGain, 'square', mtof(88), mtof(88), t + 0.07, 0.22, 0.28); // E6
    var rise = [62, 69, 74]; // D4, A4, D5
    for (var i = 0; i < rise.length; i++) {
      var f = mtof(rise[i]);
      tone(sfxGain, 'triangle', f, f, t + 0.18 + i * 0.06, 0.12, 0.24);
    }
  }

  function sfxBossKO() {
    if (!canPlaySfx()) return;
    var t = ctx.currentTime;
    tone(sfxGain, 'square', 170, 34, t, 0.55, 0.34, 900);
    noise(sfxGain, t, 0.52, 0.42, 'lowpass', 950, 180);
    tone(sfxGain, 'sawtooth', 120, 42, t + 0.06, 0.35, 0.24, 700);
    var fin = [74, 81, 86]; // D5, A5, D6
    for (var i = 0; i < fin.length; i++) {
      var f = mtof(fin[i]);
      tone(sfxGain, 'square', f, f, t + 0.32 + i * 0.11, i === 2 ? 0.35 : 0.12, 0.22, 2400);
    }
  }

  // === [2. 8비트 아케이드 다중 채널 배경음 (BGM)] ===
  // 0: 쉼표, -1: 앞 음 지속(타이), 양수: MIDI 음높이
  // 드럼: 1=킥, 2=클로즈드 하이햇, 3=스네어, 4=크래시/오픈햇, 5=태고/탐
  function bgmVoice(dest, type, freq, startTime, dur, vol, filterFreq, attackTime, sustainRatio) {
    if (!ctx || !dest || dur <= 0) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), startTime);

    var atk = Math.min(attackTime != null ? attackTime : 0.006, dur * 0.25);
    var sus = sustainRatio != null ? sustainRatio : 0.65;
    var peak = Math.max(0.0005, vol);
    var susLevel = Math.max(0.0004, peak * sus);
    var decayPoint = startTime + atk + (dur - atk) * 0.45;

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + atk);
    if (decayPoint > startTime + atk + 0.005) {
      g.gain.linearRampToValueAtTime(susLevel, decayPoint);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    if (filterFreq) {
      var flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  function bgmDrum(dest, kind, time, scale) {
    if (!kind || !dest) return;
    var s = scale || 1;
    if (kind === 1) {
      tone(dest, 'triangle', 128, 42, time, 0.085, 0.34 * s);
      tone(dest, 'square', 180, 65, time, 0.018, 0.06 * s, 900);
    } else if (kind === 2) {
      noise(dest, time, 0.028, 0.09 * s, 'highpass', 4200, 3200);
    } else if (kind === 3) {
      noise(dest, time, 0.085, 0.17 * s, 'bandpass', 2100, 1200);
      tone(dest, 'triangle', 190, 95, time, 0.048, 0.14 * s);
    } else if (kind === 4) {
      noise(dest, time, 0.135, 0.14 * s, 'highpass', 3600, 2200);
    } else if (kind === 5) {
      tone(dest, 'triangle', 155, 58, time, 0.12, 0.30 * s);
      noise(dest, time, 0.075, 0.10 * s, 'lowpass', 620, 240);
    }
  }

  function noteSpan(arr, idx, len, loop) {
    var count = 1;
    var maxLook = Math.min(16, len);
    for (var i = 1; i < maxLook; i++) {
      var nextIdx = idx + i;
      if (nextIdx >= len) {
        if (!loop) break;
        nextIdx = nextIdx % len;
      }
      if (arr[nextIdx] === -1) count++;
      else break;
    }
    return count;
  }

  var BGM_TRACKS = {
    // 1) 1막 · 거리의 시작: D 단조 펜타토닉, 132 BPM, 16분음표 128스텝 (8마디)
    stage1: {
      stepDur: 60 / 132 / 4,
      len: 128,
      loop: true,
      lead: [
        74,  0, 77,  0, 79,  0, 81, 79, 77,  0, 74,  0, 72,  0, 74,  0,
        74,  0, 77, 79, 81,  0, 84,  0, 81,  0, 79, 77, 79, -1,  0,  0,
        81,  0, 84,  0, 86,  0, 84, 81, 79,  0, 81, 79, 77,  0, 74,  0,
        72,  0, 74, 77, 79,  0, 77, 74, 72,  0, 69,  0, 74, -1,  0,  0,
        // B 파트
        77,  0, 81,  0, 84, -1, 81,  0, 79,  0, 81, 79, 77,  0, 74,  0,
        79,  0, 81,  0, 84,  0, 86, -1, 84,  0, 81,  0, 79, -1,  0,  0,
        84,  0, 86,  0, 88,  0, 86, 84, 81,  0, 84, 81, 79,  0, 77,  0,
        74, 77, 79, 81, 84,  0, 81, 79, 77,  0, 76,  0, 74, -1,  0,  0
      ],
      harm: [
        69,  0, 65,  0, 69,  0, 62,  0, 65,  0, 69,  0, 60,  0, 62,  0,
        69,  0, 65,  0, 72,  0, 69,  0, 67,  0, 62,  0, 67,  0, 64,  0,
        69,  0, 72,  0, 74,  0, 72,  0, 67,  0, 71,  0, 65,  0, 69,  0,
        60,  0, 64,  0, 67,  0, 65,  0, 64,  0, 61,  0, 62,  0, 69,  0,
        // B 파트
        65, 69, 72, 69, 65, 69, 72, 69, 67, 71, 74, 71, 67, 71, 74, 71,
        67, 72, 76, 72, 67, 72, 76, 72, 69, 72, 76, 72, 67, 71, 74,  0,
        72, 76, 79, 76, 72, 76, 79, 76, 69, 72, 77, 72, 67, 70, 74, 70,
        65, 69, 74, 69, 64, 69, 73, 69, 62, 65, 69, 65, 62,  0, 69,  0
      ],
      bass: [
        38,  0, 50,  0, 38,  0, 50,  0, 41,  0, 53,  0, 48,  0, 38,  0,
        38,  0, 50,  0, 41,  0, 53,  0, 43,  0, 55,  0, 45,  0, 57,  0,
        45,  0, 57,  0, 48,  0, 60,  0, 43,  0, 55,  0, 41,  0, 53,  0,
        48,  0, 45,  0, 43,  0, 41,  0, 45,  0, 48,  0, 38,  0, 45,  0,
        // B 파트
        41,  0, 53,  0, 41,  0, 53,  0, 43,  0, 55,  0, 43,  0, 55,  0,
        48,  0, 60,  0, 48,  0, 60,  0, 45,  0, 57,  0, 43,  0, 55,  0,
        48,  0, 60,  0, 48,  0, 60,  0, 41,  0, 53,  0, 46,  0, 58,  0,
        43,  0, 55,  0, 45,  0, 57,  0, 38,  0, 45,  0, 38,  0, 45,  0
      ],
      drums: [
        4, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 2, 1, 0, 2, 0, 3, 0, 5, 3,
        1, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 2, 1, 0, 3, 0, 5, 3, 5, 4,
        // B 파트
        4, 0, 2, 0, 3, 0, 2, 1, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 1, 1, 0, 2, 0, 3, 3, 5, 2,
        4, 0, 2, 0, 3, 0, 2, 1, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 0, 1, 3, 5, 3, 1, 3, 5, 4
      ]
    },

    // 2) 2막 · 도장의 분노: E 단조/인센 스타카토, 142 BPM, 16분음표 128스텝 (8마디)
    stage2: {
      stepDur: 60 / 142 / 4,
      len: 128,
      loop: true,
      lead: [
        76,  0, 76, 77, 79,  0, 76,  0, 83,  0, 81,  0, 79, 77, 76,  0,
        76,  0, 77, 79, 81,  0, 79,  0, 77,  0, 76,  0, 74,  0, 71,  0,
        76,  0, 79,  0, 83,  0, 83, 84, 83,  0, 81,  0, 79,  0, 76,  0,
        77,  0, 76,  0, 74,  0, 71,  0, 76,  0, 71,  0, 76,  0,  0,  0,
        // B 파트 (스타카토 맹공)
        81,  0, 81, 83, 84,  0, 81,  0, 79,  0, 79, 81, 83,  0, 79,  0,
        77,  0, 77, 79, 81,  0, 77,  0, 76,  0, 74,  0, 71,  0,  0,  0,
        83,  0, 84,  0, 88,  0, 84,  0, 83,  0, 81,  0, 79,  0, 76,  0,
        77, 79, 81,  0, 79, 77, 76,  0, 74,  0, 71,  0, 76,  0,  0,  0
      ],
      harm: [
        64,  0, 71,  0, 64,  0, 71,  0, 67,  0, 71,  0, 64,  0, 71,  0,
        65,  0, 69,  0, 65,  0, 72,  0, 62,  0, 69,  0, 59,  0, 66,  0,
        64,  0, 71,  0, 67,  0, 71,  0, 69,  0, 72,  0, 64,  0, 71,  0,
        65,  0, 69,  0, 62,  0, 66,  0, 64,  0, 59,  0, 64,  0,  0,  0,
        // B 파트
        69, 72, 69, 72, 69, 72, 69, 72, 67, 71, 67, 71, 67, 71, 67, 71,
        65, 69, 65, 69, 65, 69, 65, 69, 64, 67, 62, 66, 59, 66,  0,  0,
        71, 76, 71, 76, 72, 76, 72, 76, 69, 72, 69, 72, 64, 71, 64, 71,
        65, 69, 65, 69, 64, 67, 64, 67, 62, 66, 59, 66, 64, 71,  0,  0
      ],
      bass: [
        40, 40, 52, 40, 40, 40, 52, 40, 40, 40, 52, 40, 43, 43, 40, 40,
        41, 41, 53, 41, 41, 41, 53, 41, 38, 38, 50, 38, 47, 47, 35, 47,
        40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 40, 40, 52, 40,
        41, 41, 53, 41, 47, 47, 35, 47, 40, 40, 47, 47, 40,  0,  0,  0,
        // B 파트
        45, 45, 57, 45, 45, 45, 57, 45, 43, 43, 55, 43, 43, 43, 55, 43,
        41, 41, 53, 41, 41, 41, 53, 41, 40, 40, 38, 38, 35, 35, 47, 47,
        47, 47, 59, 47, 48, 48, 60, 48, 45, 45, 57, 45, 40, 40, 52, 40,
        41, 41, 53, 41, 40, 40, 52, 40, 47, 47, 35, 47, 40,  0, 47,  0
      ],
      drums: [
        4, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 3,
        1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 3, 5, 3, 5, 4,
        1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 3,
        1, 2, 3, 2, 1, 3, 5, 3, 1, 3, 5, 3, 4, 0, 3, 2,
        // B 파트
        4, 2, 3, 2, 1, 2, 3, 1, 1, 2, 3, 2, 1, 2, 3, 3,
        1, 2, 3, 2, 1, 2, 3, 1, 1, 2, 3, 3, 5, 3, 5, 4,
        4, 2, 3, 2, 1, 2, 3, 1, 1, 2, 3, 2, 1, 2, 3, 3,
        1, 2, 3, 3, 1, 2, 3, 3, 5, 3, 5, 3, 1, 3, 5, 4
      ]
    },

    // 3) 3막 · 이국의 결투: C 단조/도리안 행진풍, 136 BPM, 16분음표 128스텝 (8마디)
    stage3: {
      stepDur: 60 / 136 / 4,
      len: 128,
      loop: true,
      lead: [
        72, -1,  0, 72, 75, -1, 79, -1, 77,  0, 75,  0, 74, -1, 72,  0,
        75, -1,  0, 75, 79, -1, 82, -1, 81,  0, 79,  0, 74, -1,  0,  0,
        77, -1,  0, 77, 79, -1, 81, -1, 79,  0, 77,  0, 75, -1, 74,  0,
        72,  0, 74,  0, 75,  0, 79,  0, 74, -1, 71,  0, 72, -1,  0,  0,
        // B 파트 (당당한 결투 행진)
        79, -1,  0, 79, 82, -1, 84, -1, 82,  0, 79,  0, 77, -1, 75,  0,
        77, -1, 79,  0, 80, -1, 79,  0, 77,  0, 75,  0, 74, -1,  0,  0,
        84, -1,  0, 84, 82, -1, 79, -1, 80,  0, 79,  0, 77, -1, 75,  0,
        74,  0, 75,  0, 77,  0, 79,  0, 74, -1, 71,  0, 72, -1,  0,  0
      ],
      harm: [
        60, 67, 60, 67, 63, 67, 63, 67, 65, 68, 65, 68, 62, 67, 60, 67,
        63, 67, 63, 67, 67, 70, 67, 70, 65, 69, 62, 67, 62, 67,  0,  0,
        65, 68, 65, 68, 63, 67, 63, 67, 62, 67, 62, 67, 60, 63, 62, 67,
        60, 63, 62, 67, 63, 67, 65, 68, 62, 67, 59, 67, 60, 67,  0,  0,
        // B 파트
        67, 70, 67, 70, 67, 70, 63, 70, 65, 68, 65, 68, 63, 67, 63, 67,
        65, 68, 65, 68, 68, 72, 67, 70, 65, 68, 63, 67, 62, 67,  0,  0,
        68, 72, 68, 72, 67, 70, 67, 70, 65, 68, 65, 68, 63, 67, 62, 67,
        62, 65, 63, 67, 65, 68, 67, 70, 62, 67, 59, 67, 60, 67,  0,  0
      ],
      bass: [
        36,  0, 48,  0, 39,  0, 51,  0, 41,  0, 53,  0, 43,  0, 36,  0,
        39,  0, 51,  0, 43,  0, 55,  0, 41,  0, 43,  0, 31,  0, 43,  0,
        41,  0, 53,  0, 39,  0, 51,  0, 43,  0, 55,  0, 36,  0, 43,  0,
        36,  0, 38,  0, 39,  0, 41,  0, 43,  0, 31,  0, 36,  0, 43,  0,
        // B 파트
        39,  0, 51,  0, 43,  0, 55,  0, 41,  0, 53,  0, 39,  0, 51,  0,
        41,  0, 53,  0, 44,  0, 56,  0, 41,  0, 39,  0, 43,  0, 31,  0,
        44,  0, 56,  0, 43,  0, 55,  0, 41,  0, 53,  0, 39,  0, 43,  0,
        38,  0, 39,  0, 41,  0, 43,  0, 43,  0, 31,  0, 36,  0, 43,  0
      ],
      drums: [
        5, 0, 2, 0, 3, 0, 2, 3, 5, 0, 2, 0, 3, 0, 5, 2,
        1, 0, 2, 0, 3, 0, 2, 3, 5, 0, 3, 0, 5, 3, 5, 4,
        5, 0, 2, 0, 3, 0, 2, 3, 5, 0, 2, 0, 3, 0, 5, 2,
        1, 0, 3, 0, 1, 0, 3, 0, 5, 3, 5, 3, 5, 0, 4, 0,
        // B 파트
        4, 0, 2, 0, 3, 0, 2, 3, 5, 0, 2, 0, 3, 0, 5, 2,
        1, 0, 2, 0, 3, 0, 2, 3, 5, 0, 3, 0, 5, 3, 5, 4,
        4, 0, 2, 0, 3, 0, 2, 3, 5, 0, 2, 0, 3, 0, 5, 2,
        1, 0, 3, 0, 1, 0, 3, 0, 5, 3, 5, 3, 5, 0, 4, 0
      ]
    },

    // 4) 4막 · 요새 잠입: F# 단조/프리지안 싱코페이션, 146 BPM, 16분음표 128스텝 (8마디)
    stage4: {
      stepDur: 60 / 146 / 4,
      len: 128,
      loop: true,
      lead: [
        78,  0,  0, 79, 81,  0, 78,  0, 79,  0, 78,  0, 73, -1,  0,  0,
        78,  0,  0, 81, 83,  0, 85,  0, 83,  0, 81,  0, 79, -1,  0,  0,
        81,  0,  0, 83, 85,  0, 86,  0, 85,  0, 83,  0, 81,  0, 79,  0,
        78,  0, 79,  0, 81,  0, 78,  0, 73, -1, 77,  0, 78, -1,  0,  0,
        // B 파트 (요새 내부 긴박감)
        83,  0,  0, 85, 86,  0, 83,  0, 85,  0, 83,  0, 81, -1,  0,  0,
        79,  0,  0, 81, 83,  0, 79,  0, 78,  0, 77,  0, 73, -1,  0,  0,
        85,  0,  0, 86, 88,  0, 86,  0, 85,  0, 83,  0, 81,  0, 79,  0,
        78, 79, 81,  0, 83,  0, 85,  0, 89, -1, 85,  0, 78, -1,  0,  0
      ],
      harm: [
        66,  0, 61,  0, 67,  0, 61,  0, 66,  0, 61,  0, 61,  0, 65,  0,
        66,  0, 61,  0, 69,  0, 64,  0, 67,  0, 62,  0, 66,  0, 61,  0,
        69,  0, 64,  0, 71,  0, 66,  0, 69,  0, 64,  0, 67,  0, 62,  0,
        66,  0, 67,  0, 69,  0, 66,  0, 61,  0, 65,  0, 66,  0,  0,  0,
        // B 파트
        71, 66, 71, 66, 71, 66, 71, 66, 69, 64, 69, 64, 69, 64, 69, 64,
        67, 62, 67, 62, 67, 62, 67, 62, 66, 61, 65, 61, 61, 65,  0,  0,
        73, 66, 73, 66, 74, 69, 74, 69, 73, 66, 73, 66, 71, 66, 67, 62,
        66, 61, 67, 62, 69, 64, 71, 66, 73, 65, 73, 65, 66, 61,  0,  0
      ],
      bass: [
        42,  0,  0, 42, 43,  0, 42,  0, 43,  0, 42,  0, 37,  0, 49,  0,
        42,  0,  0, 42, 45,  0, 49,  0, 47,  0, 45,  0, 43,  0, 37,  0,
        45,  0,  0, 45, 47,  0, 50,  0, 49,  0, 47,  0, 45,  0, 43,  0,
        42,  0, 43,  0, 45,  0, 42,  0, 37,  0, 49,  0, 42,  0, 37,  0,
        // B 파트
        47,  0,  0, 47, 50,  0, 47,  0, 45,  0,  0, 45, 49,  0, 45,  0,
        43,  0,  0, 43, 47,  0, 43,  0, 42,  0, 41,  0, 37,  0, 49,  0,
        49,  0,  0, 49, 50,  0, 49,  0, 47,  0,  0, 47, 45,  0, 43,  0,
        42,  0, 43,  0, 45,  0, 47,  0, 37,  0, 49,  0, 42,  0, 37,  0
      ],
      drums: [
        4, 0, 2, 1, 3, 0, 2, 1, 1, 2, 3, 1, 1, 0, 3, 2,
        1, 0, 2, 1, 3, 0, 2, 1, 1, 2, 3, 1, 5, 3, 5, 4,
        1, 0, 2, 1, 3, 0, 2, 1, 1, 2, 3, 1, 1, 0, 3, 2,
        1, 1, 3, 0, 1, 1, 3, 0, 5, 3, 5, 3, 1, 0, 4, 0,
        // B 파트
        4, 0, 2, 1, 3, 0, 2, 1, 1, 2, 3, 1, 1, 0, 3, 2,
        1, 0, 2, 1, 3, 0, 2, 1, 1, 2, 3, 1, 5, 3, 5, 4,
        4, 0, 2, 1, 3, 0, 2, 1, 1, 2, 3, 1, 1, 0, 3, 2,
        1, 1, 3, 0, 1, 1, 3, 0, 5, 3, 5, 3, 1, 3, 5, 4
      ]
    },

    // 5) 1~4막 보스전: E 프리지안/인센 계열 (E,F,G,A,B,C,D), 164 BPM, 16분음표 128스텝 (A 4마디 -> B 4마디)
    boss: {
      stepDur: 60 / 164 / 4,
      len: 128,
      loop: true,
      lead: [
        76,  0, 77,  0, 83,  0, 81,  0, 77,  0, 76,  0, 74,  0, 76,  0,
        76, 77, 81,  0, 83,  0, 86,  0, 83, 81, 77,  0, 76, -1,  0,  0,
        83,  0, 86,  0, 88,  0, 86, 83, 81,  0, 83, 81, 77,  0, 76,  0,
        74,  0, 76, 77, 81,  0, 77,  0, 76,  0, 74,  0, 71,  0, 76,  0,
        // B 파트 (클라이맥스 격돌)
        88, -1, 86,  0, 84,  0, 83,  0, 81,  0, 83, 81, 79,  0, 77,  0,
        76,  0, 77, 79, 81,  0, 83,  0, 84,  0, 83, 81, 79, -1,  0,  0,
        88,  0, 89,  0, 88,  0, 86, 84, 83,  0, 84, 83, 81,  0, 79,  0,
        77, 79, 81, 83, 84,  0, 83,  0, 81,  0, 77,  0, 76, -1,  0,  0
      ],
      harm: [
        64, 71, 64, 71, 65, 72, 65, 72, 64, 71, 64, 71, 62, 69, 64, 71,
        64, 71, 69, 76, 71, 76, 74, 81, 71, 76, 65, 72, 64, 71, 62, 69,
        71, 76, 74, 81, 76, 83, 74, 81, 69, 76, 71, 76, 65, 72, 64, 71,
        62, 69, 64, 71, 69, 76, 65, 72, 64, 71, 62, 69, 59, 66, 64, 71,
        // B 파트
        72, 76, 79, 76, 71, 76, 79, 76, 69, 72, 76, 72, 67, 71, 74, 71,
        64, 67, 71, 67, 69, 72, 76, 72, 65, 69, 72, 69, 67, 71, 74, 71,
        72, 76, 79, 76, 74, 77, 81, 77, 71, 74, 79, 74, 69, 72, 76, 72,
        65, 69, 72, 69, 69, 72, 76, 72, 65, 69, 72, 69, 64, 71, 76,  0
      ],
      bass: [
        40, 40, 52,  0, 40, 40, 52,  0, 41, 41, 53,  0, 40,  0, 38,  0,
        40, 40, 52,  0, 45, 45, 57,  0, 47, 47, 59,  0, 40,  0, 47,  0,
        47, 47, 59,  0, 50, 50, 62,  0, 45, 45, 57,  0, 41, 41, 53,  0,
        38, 38, 50,  0, 41, 41, 53,  0, 40, 40, 47,  0, 40,  0, 40,  0,
        // B 파트
        48, 48, 60,  0, 47, 47, 59,  0, 45, 45, 57,  0, 43, 43, 55,  0,
        40, 40, 52,  0, 45, 45, 57,  0, 41, 41, 53,  0, 43, 43, 55,  0,
        48, 48, 60,  0, 50, 50, 62,  0, 47, 47, 59,  0, 45, 45, 57,  0,
        41, 41, 53,  0, 45, 45, 57,  0, 41, 41, 53,  0, 40,  0, 47,  0
      ],
      drums: [
        4, 0, 2, 1, 3, 0, 2, 1, 1, 0, 2, 1, 3, 2, 1, 2,
        1, 1, 2, 1, 3, 0, 2, 2, 1, 1, 3, 1, 5, 3, 5, 4,
        1, 0, 2, 1, 3, 0, 2, 1, 1, 0, 2, 1, 3, 2, 1, 2,
        1, 1, 3, 0, 1, 1, 3, 0, 1, 3, 5, 3, 1, 3, 5, 4,
        // B 파트
        4, 1, 2, 1, 3, 0, 2, 1, 1, 1, 2, 1, 3, 2, 1, 2,
        1, 1, 2, 1, 3, 0, 2, 2, 1, 1, 3, 1, 5, 3, 5, 2,
        4, 1, 2, 1, 3, 0, 2, 1, 1, 1, 2, 1, 3, 2, 1, 2,
        1, 1, 3, 1, 1, 1, 3, 1, 5, 3, 5, 3, 1, 3, 5, 4
      ]
    },

    // 6) 에필로그 전투 A · 꿈의 길 (사망탑 결전): D 단조/동양 5음계+b2, 150 BPM, 16분음표 128스텝 (8마디)
    epilogue_dream: {
      stepDur: 60 / 150 / 4,
      len: 128,
      loop: true,
      lead: [
        74, -1, 75,  0, 77, -1, 81,  0, 82,  0, 81,  0, 77,  0, 75,  0,
        74,  0, 77,  0, 81,  0, 86, -1, 84,  0, 82,  0, 81, -1,  0,  0,
        86, -1, 84,  0, 82,  0, 81,  0, 79,  0, 81,  0, 82, -1, 81,  0,
        77,  0, 75,  0, 74,  0, 75,  0, 73, -1, 77,  0, 74, -1,  0,  0,
        // B 파트 (사망탑 최상층 결전 클라이맥스)
        82, -1, 84,  0, 86, -1, 89,  0, 88,  0, 86,  0, 84,  0, 82,  0,
        81, -1, 82,  0, 84, -1, 86,  0, 88, -1, 86,  0, 81, -1,  0,  0,
        89, -1, 88,  0, 86,  0, 84,  0, 82,  0, 81,  0, 79,  0, 77,  0,
        74, 77, 81, 82, 86,  0, 84, 82, 81,  0, 76,  0, 74, -1,  0,  0
      ],
      harm: [
        62, 69, 62, 69, 63, 69, 63, 69, 65, 69, 65, 69, 63, 67, 62, 69,
        62, 69, 65, 69, 69, 74, 69, 74, 67, 72, 67, 70, 69, 73, 64, 69,
        69, 74, 67, 72, 67, 70, 65, 69, 63, 67, 65, 69, 67, 70, 65, 69,
        65, 69, 63, 67, 62, 69, 63, 67, 61, 69, 64, 69, 62, 69,  0,  0,
        // B 파트
        67, 70, 67, 70, 69, 74, 69, 74, 67, 72, 67, 72, 67, 70, 67, 70,
        65, 69, 67, 70, 69, 72, 69, 74, 69, 73, 69, 73, 64, 69,  0,  0,
        70, 74, 70, 74, 69, 74, 67, 72, 65, 70, 65, 69, 63, 67, 62, 65,
        62, 69, 65, 70, 69, 74, 67, 70, 69, 73, 64, 69, 62, 69,  0,  0
      ],
      bass: [
        38, 38, 50, 38, 39, 39, 51, 39, 41, 41, 53, 41, 39, 39, 38, 38,
        38, 38, 50, 38, 41, 41, 53, 41, 43, 43, 55, 43, 45, 45, 33, 45,
        50, 50, 48, 48, 46, 46, 45, 45, 43, 43, 45, 45, 46, 46, 45, 45,
        41, 41, 39, 39, 38, 38, 39, 39, 45, 45, 33, 45, 38,  0, 45,  0,
        // B 파트
        46, 46, 58, 46, 48, 48, 60, 48, 50, 50, 62, 50, 48, 48, 46, 46,
        45, 45, 46, 46, 48, 48, 50, 50, 45, 45, 33, 45, 45, 33, 45,  0,
        46, 46, 58, 46, 50, 50, 62, 50, 43, 43, 55, 43, 41, 41, 39, 39,
        38, 38, 41, 41, 43, 43, 46, 46, 45, 45, 33, 45, 38,  0, 45,  0
      ],
      drums: [
        5, 0, 2, 1, 3, 0, 2, 1, 1, 1, 2, 1, 3, 2, 5, 3,
        4, 1, 2, 1, 3, 0, 2, 2, 1, 1, 3, 1, 5, 3, 5, 4,
        1, 0, 2, 1, 3, 0, 2, 1, 1, 1, 2, 1, 3, 2, 5, 3,
        1, 1, 3, 0, 1, 1, 3, 0, 5, 3, 5, 3, 1, 3, 5, 4,
        // B 파트
        4, 1, 2, 1, 3, 0, 2, 1, 1, 1, 2, 1, 3, 2, 5, 3,
        4, 1, 2, 1, 3, 0, 2, 2, 1, 1, 3, 1, 5, 3, 5, 4,
        4, 1, 2, 1, 3, 0, 2, 1, 1, 1, 2, 1, 3, 2, 5, 3,
        1, 1, 3, 1, 5, 1, 3, 1, 5, 3, 5, 3, 1, 3, 5, 4
      ]
    },

    // 7) 에필로그 전투 B · 전설의 길 (몽환적 계보의 전투): A 단조/도리안, 115 BPM, 16분음표 128스텝 (8마디)
    epilogue_legend: {
      stepDur: 60 / 115 / 4,
      len: 128,
      loop: true,
      lead: [
        69, -1, -1, -1, 72, -1, 74, -1, 76, -1, -1,  0, 74, -1, 72, -1,
        69, -1, -1, -1, 67, -1, 69, -1, 72, -1, -1,  0, 71, -1,  0,  0,
        76, -1, -1, -1, 79, -1, 81, -1, 79, -1, -1,  0, 76, -1, 74, -1,
        72, -1, 74, -1, 76, -1, 74, -1, 71, -1, -1,  0, 69, -1,  0,  0,
        // B 파트 (초월적 계보의 전승)
        81, -1, -1, -1, 79, -1, 76, -1, 74, -1, 76, -1, 79, -1, -1,  0,
        77, -1, 76, -1, 74, -1, 72, -1, 71, -1, -1,  0, 76, -1,  0,  0,
        81, -1, 83, -1, 84, -1, 81, -1, 79, -1, 76, -1, 74, -1, 72, -1,
        74, -1, 76, -1, 74, -1, 72, -1, 71, -1, 67, -1, 69, -1,  0,  0
      ],
      harm: [
        57,  0, 64,  0, 69,  0, 64,  0, 60,  0, 64,  0, 67,  0, 64,  0,
        57,  0, 64,  0, 69,  0, 64,  0, 55,  0, 59,  0, 64,  0, 59,  0,
        64,  0, 69,  0, 72,  0, 69,  0, 62,  0, 67,  0, 71,  0, 67,  0,
        60,  0, 64,  0, 69,  0, 64,  0, 59,  0, 64,  0, 57,  0, 64,  0,
        // B 파트
        65,  0, 69,  0, 72,  0, 69,  0, 67,  0, 71,  0, 74,  0, 71,  0,
        65,  0, 69,  0, 74,  0, 69,  0, 64,  0, 67,  0, 71,  0, 67,  0,
        65,  0, 69,  0, 72,  0, 69,  0, 67,  0, 71,  0, 74,  0, 71,  0,
        62,  0, 66,  0, 69,  0, 66,  0, 64,  0, 67,  0, 57,  0, 64,  0
      ],
      bass: [
        45, -1, -1, -1, -1, -1, -1, -1, 48, -1, -1, -1, -1, -1, -1, -1,
        45, -1, -1, -1, -1, -1, -1, -1, 43, -1, -1, -1, 40, -1, -1, -1,
        40, -1, -1, -1, -1, -1, -1, -1, 43, -1, -1, -1, -1, -1, -1, -1,
        48, -1, -1, -1, 45, -1, -1, -1, 40, -1, -1, -1, 45, -1, -1, -1,
        // B 파트
        41, -1, -1, -1, -1, -1, -1, -1, 43, -1, -1, -1, -1, -1, -1, -1,
        41, -1, -1, -1, 38, -1, -1, -1, 40, -1, -1, -1, -1, -1, -1, -1,
        41, -1, -1, -1, -1, -1, -1, -1, 43, -1, -1, -1, -1, -1, -1, -1,
        38, -1, -1, -1, -1, -1, -1, -1, 40, -1, -1, -1, 45, -1, -1, -1
      ],
      drums: [
        5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 5, 0, 0, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 5, 0, 1, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 5, 0, 0, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 5, 0, 0, 0, 1, 0, 5, 0,
        // B 파트 (심장박동형 절제된 퍼커션)
        5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 5, 0, 1, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 5, 0, 0, 0, 1, 0, 5, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 5, 0, 1, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 5, 0, 1, 0, 5, 0, 0, 0
      ]
    },

    // 8) 꿈의 길 엔딩 (찬란하지만 결국은 꿈인 슬픔): G장조 오르골 도입 -> 아련한 단조 하강, 78 BPM, 8분음표 96스텝 (12마디)
    ending_dream: {
      stepDur: 60 / 78 / 2,
      len: 96,
      loop: true,
      lead: [
        // A 파트 (4마디: 눈부시고 따뜻한 오르골 도입)
        79,  0, 83,  0, 86, -1, 83,  0, 81,  0, 78,  0, 74, -1,  0,  0,
        76,  0, 79,  0, 83, -1, 81,  0, 78, -1,  0,  0, 74, -1,  0,  0,
        // B 파트 (4마디: 단조로 기우는 그리움 Em -> C -> Am -> B7)
        79,  0, 83,  0, 84, -1, 83,  0, 81,  0, 79,  0, 76, -1,  0,  0,
        84, -1, 83,  0, 81,  0, 79,  0, 78, -1, 75,  0, 76, -1,  0,  0,
        // Coda (4마디: 꿈이 바스러지는 듯한 먹먹한 단조 여운 Cm -> G/B -> Am7 -> Em)
        79,  0, 84,  0, 87, -1, 84,  0, 83,  0, 79,  0, 74, -1,  0,  0,
        76,  0, 79,  0, 78, -1, 76,  0, 74, -1, 71, -1, 76, -1,  0,  0
      ],
      harm: [
        67, 71, 74, 71, 66, 69, 74, 69, 64, 67, 71, 67, 62, 66, 71, 66,
        60, 64, 67, 72, 62, 66, 69, 74, 59, 66, 71, 66, 62, 66, 69,  0,
        // B 파트
        64, 67, 71, 76, 60, 64, 67, 72, 57, 60, 64, 69, 59, 63, 66, 71,
        60, 64, 67, 72, 57, 60, 64, 69, 59, 63, 66, 71, 64, 67, 71,  0,
        // Coda
        60, 63, 67, 72, 59, 62, 67, 71, 57, 60, 64, 67, 59, 62, 66, 69,
        60, 63, 67, 72, 57, 60, 64, 69, 59, 64, 67, 71, 64, 67, 71,  0
      ],
      bass: [
        43, -1, 55, -1, 42, -1, 54, -1, 40, -1, 52, -1, 38, -1, 50, -1,
        48, -1, 60, -1, 50, -1, 62, -1, 47, -1, 59, -1, 50, -1,  0,  0,
        // B 파트
        40, -1, 52, -1, 48, -1, 60, -1, 45, -1, 57, -1, 47, -1, 59, -1,
        48, -1, 60, -1, 45, -1, 57, -1, 47, -1, 54, -1, 40, -1,  0,  0,
        // Coda
        48, -1, 55, -1, 47, -1, 55, -1, 45, -1, 52, -1, 50, -1, 54, -1,
        48, -1, 55, -1, 45, -1, 52, -1, 40, -1, 47, -1, 40, -1,  0,  0
      ],
      drums: null
    },

    // 9) 전설의 길 엔딩 (영웅의 추모와 살아 숨 쉬는 유산): D 단조 5도 화음 오르간/패드, 75 BPM, 8분음표 96스텝 (12마디)
    ending_legend: {
      stepDur: 60 / 75 / 2,
      len: 96,
      loop: true,
      lead: [
        // A 파트 (4마디: 묵직하고 경건한 추모의 선율)
        74, -1, 77, -1, 81, -1, -1,  0, 79, -1, 77, -1, 74, -1, -1,  0,
        72, -1, 74, -1, 77, -1, 76,  0, 74, -1, -1, -1, 69, -1,  0,  0,
        // B 파트 (4마디: 비장하지만 꺾이지 않는 유산의 울림)
        81, -1, 84, -1, 86, -1, -1,  0, 84, -1, 81, -1, 79, -1, -1,  0,
        77, -1, 79, -1, 81, -1, 77,  0, 76, -1, -1, -1, 74, -1,  0,  0,
        // Coda (4마디: 영원히 이어지는 정신, 깊고 장엄한 마무리)
        70, -1, 74, -1, 77, -1, -1,  0, 72, -1, 76, -1, 79, -1, -1,  0,
        81, -1, 79, -1, 77, -1, 74, -1, 74, -1, -1, -1, -1, -1,  0,  0
      ],
      harm: [
        // 5도 화음 패드 (장조/단조의 들뜸을 배제한 경건한 울림)
        62, -1, -1, -1, 69, -1, -1, -1, 60, -1, -1, -1, 67, -1, -1, -1,
        58, -1, -1, -1, 65, -1, -1, -1, 57, -1, -1, -1, 64, -1, -1,  0,
        // B 파트
        65, -1, -1, -1, 69, -1, -1, -1, 67, -1, -1, -1, 74, -1, -1, -1,
        65, -1, -1, -1, 62, -1, -1, -1, 64, -1, -1, -1, 69, -1, -1,  0,
        // Coda
        58, -1, -1, -1, 65, -1, -1, -1, 60, -1, -1, -1, 67, -1, -1, -1,
        62, -1, -1, -1, 69, -1, -1, -1, 62, -1, -1, -1, 69, -1,  0,  0
      ],
      bass: [
        38, -1, -1, -1, -1, -1, -1, -1, 36, -1, -1, -1, -1, -1, -1, -1,
        34, -1, -1, -1, -1, -1, -1, -1, 33, -1, -1, -1, 45, -1, -1, -1,
        // B 파트
        41, -1, -1, -1, -1, -1, -1, -1, 43, -1, -1, -1, -1, -1, -1, -1,
        41, -1, -1, -1, 38, -1, -1, -1, 45, -1, -1, -1, 38, -1, -1, -1,
        // Coda
        34, -1, -1, -1, -1, -1, -1, -1, 36, -1, -1, -1, -1, -1, -1, -1,
        38, -1, -1, -1, 45, -1, -1, -1, 38, -1, -1, -1, -1, -1,  0,  0
      ],
      drums: [
        5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0,
        5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0,
        // B 파트
        5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0,
        5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0,
        // Coda
        5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0,
        5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0
      ]
    },

    // 10) 게임오버: D 단조 아쉬운 하강 징글 후 낮은 Dm 여운, 112 BPM, 8분음표 32스텝 (1회 재생)
    gameover: {
      stepDur: 60 / 112 / 2,
      len: 32,
      loop: false,
      lead: [
        81,  0, 79,  0, 77,  0, 76,  0, 74, -1, -1,  0, 77,  0, 76,  0,
        74,  0, 73, -1, 74, -1, 69, -1, 62, -1, -1, -1, -1, -1,  0,  0
      ],
      harm: [
        69,  0, 67,  0, 65,  0, 64,  0, 62, -1, -1,  0, 69,  0, 67,  0,
        65,  0, 64, -1, 65, -1, 61, -1, 57, -1, -1, -1, -1, -1,  0,  0
      ],
      bass: [
        50,  0, 48,  0, 46,  0, 45,  0, 43, -1, 41,  0, 46,  0, 45,  0,
        43,  0, 45, -1, 38, -1, 45, -1, 38, -1, -1, -1, -1, -1,  0,  0
      ],
      drums: [
        5, 0, 2, 0, 5, 0, 2, 0, 5, 0, 3, 0, 5, 0, 2, 0,
        5, 0, 3, 0, 1, 0, 5, 0, 1, 0, 0, 0, 0, 0, 0, 0
      ]
    }
  };

  function scheduleBgmStep(trackName, stepIdx, time) {
    var tr = BGM_TRACKS[trackName];
    if (!tr || !bgmTrackGain) return;
    var idx = stepIdx % tr.len;
    var sd = tr.stepDur;
    var isLoop = tr.loop !== false;

    var leadNote = tr.lead ? tr.lead[idx] : 0;
    var harmNote = tr.harm ? tr.harm[idx] : 0;
    var bassNote = tr.bass ? tr.bass[idx] : 0;

    if (trackName === 'ending_dream') {
      if (leadNote > 0) {
        var lDurED = sd * noteSpan(tr.lead, idx, tr.len, isLoop) * 1.3;
        var flED = mtof(leadNote);
        bgmVoice(bgmTrackGain, 'sine', flED, time, lDurED, 0.25, null, 0.014, 0.50);
        bgmVoice(bgmTrackGain, 'triangle', flED * 2, time, Math.min(lDurED, sd * 1.15), 0.055, 3200, 0.008, 0.30);
      }
      if (harmNote > 0) {
        var hDurED = sd * noteSpan(tr.harm, idx, tr.len, isLoop) * 1.35;
        bgmVoice(bgmTrackGain, 'sine', mtof(harmNote), time, hDurED, 0.11, null, 0.012, 0.45);
      }
      if (bassNote > 0) {
        var bDurED = sd * noteSpan(tr.bass, idx, tr.len, isLoop) * 1.1;
        bgmVoice(bgmTrackGain, 'sine', mtof(bassNote), time, bDurED, 0.23, null, 0.018, 0.72);
      }
      return;
    }

    if (trackName === 'ending_legend') {
      if (leadNote > 0) {
        var lDurEL = sd * noteSpan(tr.lead, idx, tr.len, isLoop) * 1.05;
        var flEL = mtof(leadNote);
        bgmVoice(bgmTrackGain, 'triangle', flEL, time, lDurEL, 0.23, 1600, 0.035, 0.75);
        bgmVoice(bgmTrackGain, 'sawtooth', flEL, time, lDurEL, 0.09, 1100, 0.040, 0.68);
      }
      if (harmNote > 0) {
        var hDurEL = sd * noteSpan(tr.harm, idx, tr.len, isLoop) * 1.08;
        var fhEL = mtof(harmNote);
        bgmVoice(bgmTrackGain, 'triangle', fhEL, time, hDurEL, 0.12, 1300, 0.045, 0.78);
        bgmVoice(bgmTrackGain, 'sawtooth', fhEL, time, hDurEL, 0.06, 900, 0.050, 0.70);
      }
      if (bassNote > 0) {
        var bDurEL = sd * noteSpan(tr.bass, idx, tr.len, isLoop) * 1.04;
        var fbEL = mtof(bassNote);
        bgmVoice(bgmTrackGain, 'triangle', fbEL, time, bDurEL, 0.28, 700, 0.035, 0.82);
        bgmVoice(bgmTrackGain, 'sine', fbEL * 0.5, time, bDurEL, 0.15, null, 0.035, 0.85);
        bgmVoice(bgmTrackGain, 'sawtooth', fbEL, time, bDurEL, 0.06, 600, 0.040, 0.75);
      }
      if (tr.drums && tr.drums[idx]) {
        bgmDrum(bgmTrackGain, tr.drums[idx], time, 0.75);
      }
      return;
    }

    if (trackName === 'epilogue_legend') {
      if (leadNote > 0) {
        var lDurL = sd * noteSpan(tr.lead, idx, tr.len, isLoop) * 1.05;
        var flL = mtof(leadNote);
        bgmVoice(bgmTrackGain, 'triangle', flL, time, lDurL, 0.23, 1700, 0.022, 0.70);
        bgmVoice(bgmTrackGain, 'sine', flL, time, lDurL * 1.15, 0.11, null, 0.025, 0.60);
        bgmVoice(bgmTrackGain, 'sine', flL, time + sd * 3, Math.min(lDurL, sd * 3.5), 0.08, 1400, 0.015, 0.45);
      }
      if (harmNote > 0) {
        var hDurL = sd * noteSpan(tr.harm, idx, tr.len, isLoop) * 1.35;
        var fhL = mtof(harmNote);
        bgmVoice(bgmTrackGain, 'triangle', fhL, time, hDurL, 0.10, 1600, 0.015, 0.52);
        bgmVoice(bgmTrackGain, 'sine', fhL, time, hDurL, 0.06, null, 0.015, 0.50);
      }
      if (bassNote > 0) {
        var bDurL = sd * noteSpan(tr.bass, idx, tr.len, isLoop) * 0.98;
        var fbL = mtof(bassNote);
        bgmVoice(bgmTrackGain, 'triangle', fbL, time, bDurL, 0.27, 750, 0.02, 0.78);
        bgmVoice(bgmTrackGain, 'sine', fbL * 0.5, time, bDurL, 0.14, null, 0.02, 0.80);
      }
      if (tr.drums && tr.drums[idx]) {
        bgmDrum(bgmTrackGain, tr.drums[idx], time, 0.76);
      }
      return;
    }

    var isBoss = (trackName === 'boss');
    var isDreamBattle = (trackName === 'epilogue_dream');
    var isStage2 = (trackName === 'stage2');
    var isStage3 = (trackName === 'stage3');
    var isStage4 = (trackName === 'stage4');
    var isGameOver = (trackName === 'gameover');

    if (leadNote > 0) {
      var lSpan = noteSpan(tr.lead, idx, tr.len, isLoop);
      var lGate = isGameOver ? 1.08 : (isStage2 ? 0.72 : 0.94);
      var lDur = sd * lSpan * lGate;
      var fl = mtof(leadNote);
      if (isGameOver) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.18, 1800, 0.008, 0.65);
        bgmVoice(bgmTrackGain, 'triangle', fl, time, lDur, 0.12, null, 0.010, 0.68);
      } else if (isDreamBattle) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.19, 2500, 0.005, 0.68);
        bgmVoice(bgmTrackGain, 'sawtooth', fl, time, lDur, 0.09, 1800, 0.006, 0.62);
      } else if (isStage3) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.17, 2200, 0.006, 0.72);
        bgmVoice(bgmTrackGain, 'triangle', fl, time, lDur, 0.12, null, 0.006, 0.70);
      } else if (isStage4) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.17, 2100, 0.005, 0.65);
        bgmVoice(bgmTrackGain, 'sawtooth', fl, time, lDur, 0.08, 1200, 0.006, 0.60);
      } else if (isStage2) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.19, 3000, 0.004, 0.58);
      } else {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, isBoss ? 0.20 : 0.19, isBoss ? 2400 : 2600, 0.005, 0.65);
      }
    }

    if (harmNote > 0) {
      var hSpan = noteSpan(tr.harm, idx, tr.len, isLoop);
      var hDur = sd * hSpan * 0.92;
      var fh = mtof(harmNote);
      if (isGameOver) {
        bgmVoice(bgmTrackGain, 'triangle', fh, time, hDur, 0.11, 1400, 0.008, 0.60);
      } else if (isStage3) {
        bgmVoice(bgmTrackGain, 'sawtooth', fh, time, hDur, 0.08, 1400, 0.006, 0.58);
        bgmVoice(bgmTrackGain, 'square', fh, time, hDur, 0.06, 1500, 0.006, 0.52);
      } else if (isStage4) {
        bgmVoice(bgmTrackGain, 'sawtooth', fh, time, hDur, 0.08, 1300, 0.005, 0.50);
      } else if (isDreamBattle) {
        bgmVoice(bgmTrackGain, 'square', fh, time, hDur, 0.10, 1750, 0.005, 0.55);
      } else {
        bgmVoice(bgmTrackGain, 'square', fh, time, hDur, isBoss ? 0.09 : 0.10, isBoss ? 1650 : 1800, 0.005, 0.50);
      }
    }

    if (bassNote > 0) {
      var bSpan = noteSpan(tr.bass, idx, tr.len, isLoop);
      var bDur = sd * bSpan * (isStage2 ? 0.85 : 0.96);
      var fb = mtof(bassNote);
      bgmVoice(bgmTrackGain, 'triangle', fb, time, bDur, (isBoss || isDreamBattle) ? 0.34 : 0.29, null, 0.006, 0.72);
      if (isBoss || isDreamBattle) {
        bgmVoice(bgmTrackGain, 'square', fb, time, bDur * 0.8, 0.11, 700, 0.005, 0.60);
      } else if (isStage4) {
        bgmVoice(bgmTrackGain, 'sawtooth', fb, time, bDur * 0.85, 0.09, 650, 0.006, 0.62);
      }
    }

    if (tr.drums && tr.drums[idx]) {
      var drumScale = isDreamBattle ? 1.02 : (isBoss ? 1.0 : (isStage2 || isStage4 ? 0.95 : (isStage3 ? 0.92 : (isGameOver ? 0.78 : 0.88))));
      bgmDrum(bgmTrackGain, tr.drums[idx], time, drumScale);
    }
  }

  function clearBgmTimer() {
    if (bgmTimer !== null) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function fadeOutTrackGain() {
    if (!bgmTrackGain || !ctx) {
      bgmTrackGain = null;
      return;
    }
    var oldGain = bgmTrackGain;
    bgmTrackGain = null;
    try {
      var now = ctx.currentTime;
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(oldGain.gain.value, now);
      oldGain.gain.linearRampToValueAtTime(0, now + 0.035);
      setTimeout(function () {
        try { oldGain.disconnect(); } catch (e) {}
      }, 60);
    } catch (e) {
      try { oldGain.disconnect(); } catch (err) {}
    }
  }

  function startScheduler() {
    clearBgmTimer();
    if (!ctx || ctx.state !== 'running' || !desiredBgm || muted || bgmPaused || bgmFinished) return;
    if (!BGM_TRACKS[desiredBgm]) return;

    fadeOutTrackGain();
    bgmTrackGain = ctx.createGain();
    bgmTrackGain.gain.value = 1;
    bgmTrackGain.connect(bgmGain);

    nextNoteTime = ctx.currentTime + 0.03;
    bgmTimer = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || muted || bgmPaused || !desiredBgm || bgmFinished) {
        clearBgmTimer();
        return;
      }
      var tr = BGM_TRACKS[desiredBgm];
      if (!tr) return;
      var lookahead = 0.12;
      while (nextNoteTime < ctx.currentTime + lookahead) {
        if (tr.loop === false && bgmStep >= tr.len) {
          bgmFinished = true;
          clearBgmTimer();
          break;
        }
        scheduleBgmStep(desiredBgm, bgmStep, nextNoteTime);
        nextNoteTime += tr.stepDur;
        if (tr.loop === false) {
          bgmStep++;
          if (bgmStep >= tr.len) {
            bgmFinished = true;
            clearBgmTimer();
            break;
          }
        } else {
          bgmStep = (bgmStep + 1) % tr.len;
        }
      }
    }, 25);
  }

  function playBgm(trackName) {
    if (!BGM_TRACKS[trackName]) return;
    if (currentBgm === trackName && desiredBgm === trackName && bgmTimer !== null && !bgmFinished) return;
    clearBgmTimer();
    fadeOutTrackGain();
    desiredBgm = trackName;
    currentBgm = trackName;
    bgmStep = 0;
    bgmFinished = false;
    if (!muted && !bgmPaused && ctx && ctx.state === 'running') {
      startScheduler();
    }
  }

  function stopBgm() {
    clearBgmTimer();
    fadeOutTrackGain();
    desiredBgm = null;
    currentBgm = null;
    bgmStep = 0;
    bgmFinished = false;
  }

  function pauseBgm() {
    bgmPaused = true;
    clearBgmTimer();
    fadeOutTrackGain();
  }

  function resumeBgm() {
    bgmPaused = false;
    if (!muted && !bgmFinished && desiredBgm && ctx && ctx.state === 'running' && !bgmTimer) {
      startScheduler();
    }
  }

  function setMuted(val) {
    muted = !!val;
    if (masterGain && ctx) {
      var now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(muted ? 0 : 1, now);
    }
    if (muted) {
      clearBgmTimer();
      fadeOutTrackGain();
    } else {
      unlock();
      if (!bgmPaused && !bgmFinished && desiredBgm && ctx && ctx.state === 'running' && !bgmTimer) {
        startScheduler();
      }
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  window.Sound = {
    unlock: unlock,
    playBgm: playBgm,
    stopBgm: stopBgm,
    pauseBgm: pauseBgm,
    resumeBgm: resumeBgm,
    toggleMute: toggleMute,
    setMuted: setMuted,
    isMuted: isMuted,
    sfxPunch: sfxPunch,
    sfxKick: sfxKick,
    sfxHurt: sfxHurt,
    sfxClash: sfxClash,
    sfxGuard: sfxGuard,
    sfxParry: sfxParry,
    sfxDash: sfxDash,
    sfxDeflect: sfxDeflect,
    sfxWarn: sfxWarn,
    sfxUnblockable: sfxUnblockable,
    duckBgm: duckBgm,
    sfxBreak: sfxBreak,
    sfxDragonKick: sfxDragonKick,
    sfxDoorSwitch: sfxDoorSwitch,
    sfxDoorOpen: sfxDoorOpen,
    sfxHeal: sfxHeal,
    sfxContinue: sfxContinue,
    sfxBossKO: sfxBossKO
  };
})();

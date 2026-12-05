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
    // 1) 일반 스테이지: D 단조 펜타토닉 (D,F,G,A,C), 138 BPM, 16분음표 128스텝 (A 4마디 -> B 4마디)
    stage: {
      stepDur: 60 / 138 / 4,
      len: 128,
      loop: true,
      lead: [
        74,  0, 77,  0, 79,  0, 81, 79, 77,  0, 74,  0, 72,  0, 74,  0,
        74,  0, 77, 79, 81,  0, 84,  0, 81,  0, 79, 77, 79, -1,  0,  0,
        81,  0, 84,  0, 86,  0, 84, 81, 79,  0, 81, 79, 77,  0, 74,  0,
        72,  0, 74, 77, 79,  0, 77, 74, 72,  0, 69,  0, 74, -1,  0,  0,
        // B 파트 (고양 전개: F -> G -> C -> A7)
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
        // B 파트 아르페지오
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

    // 2) 보스전: E 프리지안/인센 계열 (E,F,G,A,B,C,D), 164 BPM, 16분음표 128스텝 (A 4마디 -> B 4마디)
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

    // 3) 꿈의 길 마지막 이벤트방: D 장조 펜타토닉/리디안 색채, 82 BPM, 8분음표 64스텝 (A 4마디 -> B 4마디)
    epilogue_dream: {
      stepDur: 60 / 82 / 2,
      len: 64,
      loop: true,
      lead: [
        74, 78, 81, -1, 83, 81, 78,  0, 76, 78, 74, -1, 71, 74, 76,  0,
        81, 83, 86, -1, 83, 81, 78,  0, 76, 74, 71, 74, 76, -1, 74, -1,
        // B 파트 (서정적 상승 여운)
        79, 81, 83, -1, 86, 83, 81,  0, 78, 79, 81, -1, 76, 78, 74,  0,
        79, 81, 83, 86, 88, -1, 86, 83, 81, 78, 76, 74, 74, -1,  0,  0
      ],
      harm: [
        62, 66, 69, 74, 67, 71, 74, 71, 64, 67, 71, 67, 59, 62, 66, 62,
        69, 73, 76, 73, 66, 69, 74, 69, 64, 67, 71, 67, 69, 73, 62, 66,
        // B 파트
        67, 71, 74, 79, 66, 69, 74, 78, 64, 67, 71, 76, 62, 66, 69, 74,
        67, 71, 74, 79, 69, 73, 76, 81, 62, 66, 69, 74, 62, 66, 69,  0
      ],
      bass: [
        50, -1, 57, -1, 55, -1, 59, -1, 52, -1, 59, -1, 47, -1, 54, -1,
        57, -1, 64, -1, 54, -1, 57, -1, 52, -1, 57, -1, 50, -1, 57, -1,
        // B 파트
        55, -1, 62, -1, 54, -1, 57, -1, 52, -1, 59, -1, 50, -1, 57, -1,
        55, -1, 62, -1, 57, -1, 64, -1, 50, -1, 57, -1, 50, -1,  0,  0
      ],
      drums: null
    },

    // 4) 전설의 길 마지막 이벤트방: A 단조 펜타토닉/도리안, 74 BPM, 8분음표 64스텝 (A 4마디 -> B 4마디)
    epilogue_legend: {
      stepDur: 60 / 74 / 2,
      len: 64,
      loop: true,
      lead: [
        69, -1, 72,  0, 74, -1, 76, 74, 72, -1, 69,  0, 67,  0, 69, -1,
        76, -1, 79,  0, 81, -1, 79, 76, 74, -1, 72,  0, 76, -1,  0,  0,
        // B 파트 (고수의 결의와 계승의 장엄함)
        81, -1, 79, 76, 74, -1, 76, 79, 76, -1, 74, 72, 69, -1, 67,  0,
        69, 72, 74, -1, 76, -1, 79, 76, 74, 72, 69, -1, 69, -1,  0,  0
      ],
      harm: [
        57, 64, 69, 64, 60, 64, 67, 64, 57, 64, 69, 64, 55, 59, 62, 59,
        64, 69, 71, 69, 65, 69, 72, 69, 62, 67, 71, 67, 64, 69, 71, 64,
        // B 파트
        65, 69, 72, 69, 67, 71, 74, 71, 64, 69, 72, 69, 57, 64, 69, 64,
        62, 66, 69, 66, 64, 67, 71, 67, 60, 64, 67, 64, 57, 64, 69,  0
      ],
      bass: [
        45, -1, -1, -1, 48, -1, -1, -1, 45, -1, -1, -1, 43, -1, -1, -1,
        40, -1, -1, -1, 41, -1, -1, -1, 43, -1, -1, -1, 40, -1, 45, -1,
        // B 파트
        41, -1, -1, -1, 43, -1, -1, -1, 45, -1, -1, -1, 45, -1, 43, -1,
        42, -1, -1, -1, 40, -1, -1, -1, 48, -1, 43, -1, 45, -1, -1, -1
      ],
      drums: [
        5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 1, 0, 0, 0,
        5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 1, 0, 5, 0,
        // B 파트
        5, 0, 0, 0, 1, 0, 0, 0, 5, 0, 0, 0, 1, 0, 5, 0,
        5, 0, 0, 0, 1, 0, 0, 0, 5, 0, 1, 0, 5, 0, 0, 0
      ]
    },

    // 5) 꿈의 길 엔딩 (일러스트): G 장조, 104 BPM, 8분음표 96스텝 (12마디: A -> B -> Coda)
    ending_dream: {
      stepDur: 60 / 104 / 2,
      len: 96,
      loop: true,
      lead: [
        // A 파트 (4마디)
        79,  0, 83,  0, 86, -1, 83,  0, 81,  0, 79, 78, 79, -1, 74,  0,
        76,  0, 79,  0, 81, -1, 79,  0, 78, -1, 76,  0, 74, -1,  0,  0,
        // B 파트 (4마디: 감동적 후렴)
        84, -1, 83, 81, 79, -1, 76,  0, 86, -1, 83, 81, 79, -1,  0,  0,
        83, -1, 81, 79, 78, -1, 79, 81, 83, -1, 81,  0, 79, -1,  0,  0,
        // Coda (4마디: 따뜻한 해피엔딩 여운)
        86,  0, 88,  0, 91, -1, 86,  0, 84,  0, 83, 81, 79, -1, 76,  0,
        79,  0, 81,  0, 83, -1, 81, 79, 79, -1, -1, -1,  0,  0,  0,  0
      ],
      harm: [
        67, 71, 74, 79, 66, 69, 74, 78, 64, 67, 71, 76, 62, 66, 69, 74,
        60, 64, 67, 72, 62, 67, 71, 74, 62, 66, 69, 74, 62, 69, 74, 69,
        // B 파트
        60, 64, 67, 72, 62, 66, 69, 74, 59, 62, 66, 71, 64, 67, 71, 76,
        60, 64, 67, 72, 62, 66, 69, 74, 67, 71, 74, 79, 67, 71, 74,  0,
        // Coda
        67, 71, 74, 79, 64, 67, 71, 76, 60, 64, 67, 72, 62, 67, 71, 74,
        60, 64, 67, 72, 62, 66, 69, 74, 67, 71, 74, 79, 67, 71, 74,  0
      ],
      bass: [
        43,  0, 55,  0, 42,  0, 54,  0, 40,  0, 52,  0, 50,  0, 43,  0,
        48,  0, 60,  0, 47,  0, 59,  0, 45,  0, 57,  0, 50,  0, 57,  0,
        // B 파트
        48,  0, 60,  0, 50,  0, 62,  0, 47,  0, 59,  0, 40,  0, 52,  0,
        48,  0, 60,  0, 50,  0, 62,  0, 43,  0, 55,  0, 43,  0, 50,  0,
        // Coda
        43,  0, 55,  0, 40,  0, 52,  0, 48,  0, 60,  0, 47,  0, 59,  0,
        48,  0, 52,  0, 50,  0, 57,  0, 43, -1, 55, -1, 43,  0,  0,  0
      ],
      drums: [
        4, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 0, 1, 0, 3, 0, 1, 2, 3, 2,
        // B 파트
        4, 0, 2, 0, 3, 0, 2, 1, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 1, 1, 0, 3, 0, 3, 2, 4, 0,
        // Coda
        4, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 3, 0, 2, 2,
        1, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 4, 0, 0, 0
      ]
    },

    // 6) 전설의 길 엔딩 (일러스트): D 장조 개선/팡파레, 120 BPM, 16분음표 128스텝 (8마디)
    ending_legend: {
      stepDur: 60 / 120 / 4,
      len: 128,
      loop: true,
      lead: [
        // 도입 팡파레 (2마디)
        74, -1,  0, 74, 78, -1, 81, -1, 86, -1, -1, -1, 81, -1,  0,  0,
        83, -1,  0, 83, 81, -1, 78, -1, 81, -1, -1, -1,  0,  0,  0,  0,
        // A 파트: 개선 행진 (2마디)
        74,  0, 78,  0, 81, -1, 86,  0, 85,  0, 83,  0, 81, -1,  0,  0,
        79,  0, 81,  0, 83, -1, 86,  0, 81, -1, 78, -1, 76, -1,  0,  0,
        // B 파트: 영웅적 Bb -> C -> D 전조 및 클라이맥스 (4마디)
        82, -1,  0, 82, 86, -1, 89, -1, 88, -1,  0, 88, 84, -1, 79, -1,
        86, -1, 88,  0, 90, -1, 88,  0, 86, -1, -1, -1, 81, -1,  0,  0,
        82, -1, 86, -1, 89, -1, 86,  0, 84, -1, 88, -1, 91, -1, 88,  0,
        86, -1, -1, 81, 86, -1, -1, 90, 93, -1, -1, -1, 86, -1,  0,  0
      ],
      harm: [
        // 도입
        62, 66, 69, 66, 62, 66, 69, 66, 62, 66, 69, 74, 69, 66, 62,  0,
        67, 71, 74, 71, 66, 69, 74, 69, 64, 69, 73, 69, 64,  0,  0,  0,
        // A 파트
        62, 66, 69, 66, 62, 66, 69, 74, 69, 73, 76, 73, 66, 69, 74, 69,
        67, 71, 74, 71, 67, 71, 74, 71, 64, 69, 73, 69, 64, 69, 73,  0,
        // B 파트
        70, 74, 77, 74, 70, 74, 77, 74, 72, 76, 79, 76, 72, 76, 79, 76,
        74, 78, 81, 78, 74, 78, 81, 78, 74, 78, 81, 78, 69, 74, 78,  0,
        70, 74, 77, 74, 70, 74, 77, 74, 72, 76, 79, 76, 72, 76, 79, 76,
        74, 78, 81, 78, 74, 78, 81, 78, 74, 78, 81, 78, 74, 78, 81,  0
      ],
      bass: [
        38,  0, 50, 38, 38,  0, 50,  0, 38,  0, 50,  0, 38,  0, 45,  0,
        43,  0, 55, 43, 42,  0, 54,  0, 45,  0, 57,  0, 45,  0, 40,  0,
        // A 파트
        38,  0, 50,  0, 42,  0, 54,  0, 45,  0, 57,  0, 42,  0, 54,  0,
        43,  0, 55,  0, 47,  0, 59,  0, 45,  0, 57,  0, 45,  0, 52,  0,
        // B 파트
        46,  0, 58, 46, 46,  0, 58,  0, 48,  0, 60, 48, 48,  0, 60,  0,
        50,  0, 62,  0, 45,  0, 57,  0, 38,  0, 50,  0, 38,  0, 45,  0,
        46,  0, 58,  0, 46,  0, 58,  0, 48,  0, 60,  0, 48,  0, 60,  0,
        50,  0, 62,  0, 45,  0, 57,  0, 38, -1, 50, -1, 38,  0, 45,  0
      ],
      drums: [
        4, 0, 3, 3, 1, 0, 3, 0, 4, 0, 2, 0, 3, 3, 5, 3,
        4, 0, 3, 3, 1, 0, 3, 0, 1, 0, 3, 3, 5, 3, 5, 4,
        // A 파트
        4, 0, 2, 0, 3, 0, 2, 3, 1, 0, 2, 0, 3, 0, 2, 3,
        1, 0, 2, 0, 3, 0, 2, 3, 1, 0, 3, 3, 5, 3, 5, 4,
        // B 파트
        4, 0, 3, 3, 1, 0, 3, 0, 4, 0, 3, 3, 1, 0, 3, 0,
        4, 0, 2, 0, 3, 0, 2, 3, 1, 0, 3, 3, 5, 3, 5, 4,
        4, 0, 2, 0, 3, 0, 2, 3, 1, 0, 2, 0, 3, 0, 5, 3,
        4, 0, 3, 3, 4, 0, 3, 3, 4, 0, 5, 0, 1, 0, 0, 0
      ]
    },

    // 7) 게임오버: D 단조 아쉬운 하강 징글 후 낮은 Dm 여운, 112 BPM, 8분음표 32스텝 (1회 재생)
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

    if (trackName === 'epilogue_dream') {
      if (leadNote > 0) {
        var lDurD = sd * noteSpan(tr.lead, idx, tr.len, isLoop) * 1.15;
        var flD = mtof(leadNote);
        bgmVoice(bgmTrackGain, 'sine', flD, time, lDurD, 0.28, null, 0.015, 0.55);
        bgmVoice(bgmTrackGain, 'triangle', flD * 2, time, Math.min(lDurD, sd * 1.1), 0.06, 3200, 0.008, 0.35);
      }
      if (harmNote > 0) {
        var hDurD = sd * noteSpan(tr.harm, idx, tr.len, isLoop) * 1.25;
        bgmVoice(bgmTrackGain, 'triangle', mtof(harmNote), time, hDurD, 0.11, 2400, 0.008, 0.40);
      }
      if (bassNote > 0) {
        var bDurD = sd * noteSpan(tr.bass, idx, tr.len, isLoop) * 1.05;
        bgmVoice(bgmTrackGain, 'sine', mtof(bassNote), time, bDurD, 0.24, null, 0.018, 0.72);
      }
      return;
    }

    if (trackName === 'epilogue_legend') {
      if (leadNote > 0) {
        var lDurL = sd * noteSpan(tr.lead, idx, tr.len, isLoop) * 0.96;
        var flL = mtof(leadNote);
        bgmVoice(bgmTrackGain, 'triangle', flL, time, lDurL, 0.24, 1800, 0.025, 0.72);
        bgmVoice(bgmTrackGain, 'sawtooth', flL, time, lDurL, 0.09, 1050, 0.030, 0.65);
      }
      if (harmNote > 0) {
        var hDurL = sd * noteSpan(tr.harm, idx, tr.len, isLoop) * 1.15;
        bgmVoice(bgmTrackGain, 'triangle', mtof(harmNote), time, hDurL, 0.11, 1600, 0.014, 0.55);
      }
      if (bassNote > 0) {
        var bDurL = sd * noteSpan(tr.bass, idx, tr.len, isLoop) * 0.95;
        var fbL = mtof(bassNote);
        bgmVoice(bgmTrackGain, 'triangle', fbL, time, bDurL, 0.28, 750, 0.02, 0.78);
        bgmVoice(bgmTrackGain, 'sine', fbL * 0.5, time, bDurL, 0.14, null, 0.02, 0.80);
      }
      if (tr.drums && tr.drums[idx]) {
        bgmDrum(bgmTrackGain, tr.drums[idx], time, 0.78);
      }
      return;
    }

    var isBoss = (trackName === 'boss');
    var isLegendEnd = (trackName === 'ending_legend');
    var isDreamEnd = (trackName === 'ending_dream');
    var isGameOver = (trackName === 'gameover');

    if (leadNote > 0) {
      var lSpan = noteSpan(tr.lead, idx, tr.len, isLoop);
      var lDur = sd * lSpan * (isGameOver ? 1.08 : 0.94);
      var fl = mtof(leadNote);
      if (isDreamEnd) {
        bgmVoice(bgmTrackGain, 'triangle', fl, time, lDur, 0.24, 2800, 0.010, 0.72);
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur * 0.85, 0.08, 1700, 0.012, 0.50);
      } else if (isLegendEnd) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.17, 2600, 0.008, 0.78);
        bgmVoice(bgmTrackGain, 'sawtooth', fl, time, lDur, 0.09, 2000, 0.012, 0.70);
      } else if (isGameOver) {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, 0.18, 1800, 0.008, 0.65);
        bgmVoice(bgmTrackGain, 'triangle', fl, time, lDur, 0.12, null, 0.010, 0.68);
      } else {
        bgmVoice(bgmTrackGain, 'square', fl, time, lDur, isBoss ? 0.20 : 0.19, isBoss ? 2400 : 2600, 0.005, 0.65);
      }
    }

    if (harmNote > 0) {
      var hSpan = noteSpan(tr.harm, idx, tr.len, isLoop);
      var hDur = sd * hSpan * (isDreamEnd ? 1.15 : 0.92);
      var fh = mtof(harmNote);
      if (isDreamEnd) {
        bgmVoice(bgmTrackGain, 'sine', fh, time, hDur, 0.12, null, 0.008, 0.45);
      } else if (isGameOver) {
        bgmVoice(bgmTrackGain, 'triangle', fh, time, hDur, 0.11, 1400, 0.008, 0.60);
      } else {
        bgmVoice(bgmTrackGain, 'square', fh, time, hDur, isBoss ? 0.09 : 0.10, isBoss ? 1650 : 1800, 0.005, 0.50);
      }
    }

    if (bassNote > 0) {
      var bSpan = noteSpan(tr.bass, idx, tr.len, isLoop);
      var bDur = sd * bSpan * 0.96;
      var fb = mtof(bassNote);
      bgmVoice(bgmTrackGain, 'triangle', fb, time, bDur, isBoss ? 0.34 : 0.28, null, 0.006, 0.72);
      if (isBoss || isLegendEnd) {
        bgmVoice(bgmTrackGain, 'square', fb, time, bDur * 0.8, isBoss ? 0.11 : 0.08, 720, 0.005, 0.60);
      }
    }

    if (tr.drums && tr.drums[idx]) {
      var drumScale = isDreamEnd ? 0.75 : (isBoss ? 1.0 : (isGameOver ? 0.78 : 0.88));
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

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
        if (desiredBgm && !muted && !bgmPaused && !bgmTimer) {
          startScheduler();
        }
      }).catch(function () {});
    } else if (ctx.state === 'running') {
      if (desiredBgm && !muted && !bgmPaused && !bgmTimer) {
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

  // === [2. 8비트 동양풍 5음계 배경음 (BGM)] ===
  // 0은 쉼표, 숫자는 MIDI 음높이
  var BGM_TRACKS = {
    // 1) 일반 스테이지 테마: D 단조 펜타토닉 (D, F, G, A, C), 136 BPM, 16분음표 64스텝
    stage: {
      stepDur: 60 / 136 / 4,
      len: 64,
      lead: [
        74, 0, 77, 0, 79, 0, 81, 79, 77, 0, 74, 0, 72, 0, 74, 0,
        74, 0, 77, 79, 81, 0, 84, 0, 81, 0, 79, 77, 79, 0, 0, 0,
        81, 0, 84, 0, 86, 0, 84, 81, 79, 0, 81, 79, 77, 0, 74, 0,
        72, 0, 74, 77, 79, 0, 77, 74, 72, 0, 69, 0, 74, 0, 0, 0
      ],
      bass: [
        38, 0, 50, 0, 38, 0, 50, 0, 41, 0, 53, 0, 48, 0, 38, 0,
        38, 0, 50, 0, 41, 0, 53, 0, 43, 0, 55, 0, 45, 0, 57, 0,
        45, 0, 57, 0, 48, 0, 60, 0, 43, 0, 55, 0, 41, 0, 53, 0,
        48, 0, 45, 0, 43, 0, 41, 0, 45, 0, 48, 0, 38, 0, 45, 0
      ],
      drums: [
        1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 2, 1, 2,
        1, 0, 2, 0, 1, 0, 2, 2, 1, 0, 2, 0, 1, 0, 2, 2,
        1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0,
        1, 0, 2, 0, 1, 0, 2, 2, 1, 0, 2, 0, 1, 2, 1, 2
      ]
    },

    // 2) 보스전 테마: E 인센(In-sen) 계열 5음계 (E, F, A, B, D), 162 BPM, 16분음표 64스텝
    boss: {
      stepDur: 60 / 162 / 4,
      len: 64,
      lead: [
        76, 0, 77, 0, 83, 0, 81, 0, 77, 0, 76, 0, 74, 0, 76, 0,
        76, 77, 81, 0, 83, 0, 86, 0, 83, 81, 77, 0, 76, 0, 0, 0,
        83, 0, 86, 0, 88, 0, 86, 83, 81, 0, 83, 81, 77, 0, 76, 0,
        74, 0, 76, 77, 81, 0, 77, 0, 76, 0, 74, 0, 71, 0, 76, 0
      ],
      bass: [
        40, 40, 52, 0, 40, 40, 52, 0, 41, 41, 53, 0, 40, 0, 38, 0,
        40, 40, 52, 0, 45, 45, 57, 0, 47, 47, 59, 0, 40, 0, 47, 0,
        47, 47, 59, 0, 50, 50, 62, 0, 45, 45, 57, 0, 41, 41, 53, 0,
        38, 38, 50, 0, 41, 41, 53, 0, 40, 40, 47, 0, 40, 0, 40, 0
      ],
      drums: [
        1, 0, 2, 1, 1, 0, 2, 0, 1, 0, 2, 1, 1, 2, 1, 2,
        1, 0, 2, 1, 1, 0, 2, 2, 1, 0, 2, 1, 1, 2, 1, 2,
        1, 0, 2, 1, 1, 0, 2, 0, 1, 0, 2, 1, 1, 2, 1, 2,
        1, 1, 2, 0, 1, 1, 2, 0, 1, 0, 1, 0, 1, 2, 1, 2
      ]
    },

    // 3) 에필로그 테마: D 장조 펜타토닉 (D, E, F#, A, B), 78 BPM, 8분음표 32스텝 (오르골 스타일)
    epilogue: {
      stepDur: 60 / 78 / 2,
      len: 32,
      lead: [
        74, 78, 81, 0, 83, 81, 78, 0, 76, 78, 74, 0, 71, 74, 76, 0,
        81, 83, 86, 0, 83, 81, 78, 0, 76, 74, 71, 74, 76, 0, 74, 0
      ],
      bass: [
        50, 0, 57, 0, 59, 0, 54, 0, 52, 0, 50, 0, 47, 0, 52, 0,
        57, 0, 62, 0, 59, 0, 54, 0, 52, 0, 47, 0, 57, 0, 50, 0
      ],
      drums: null
    }
  };

  function scheduleBgmStep(trackName, stepIdx, time) {
    var tr = BGM_TRACKS[trackName];
    if (!tr || !bgmTrackGain) return;
    var idx = stepIdx % tr.len;
    var leadNote = tr.lead[idx];
    var bassNote = tr.bass[idx];
    var sd = tr.stepDur;

    if (trackName === 'epilogue') {
      if (leadNote) {
        var f = mtof(leadNote);
        tone(bgmTrackGain, 'sine', f, f, time, sd * 1.9, 0.36);
        tone(bgmTrackGain, 'triangle', f * 2, f * 2, time, sd * 0.9, 0.10);
      }
      if (bassNote) {
        var fb = mtof(bassNote);
        tone(bgmTrackGain, 'sine', fb, fb, time, sd * 2.1, 0.24);
      }
      return;
    }

    var isBoss = (trackName === 'boss');
    if (leadNote) {
      var fl = mtof(leadNote);
      tone(bgmTrackGain, 'square', fl, fl, time, sd * (isBoss ? 1.15 : 1.25), isBoss ? 0.24 : 0.22, isBoss ? 2200 : 2500);
    }
    if (bassNote) {
      var fba = mtof(bassNote);
      tone(bgmTrackGain, 'triangle', fba, fba, time, sd * 1.1, isBoss ? 0.44 : 0.36);
      if (isBoss) {
        tone(bgmTrackGain, 'square', fba, fba, time, sd * 0.75, 0.14, 700);
      }
    }
    if (tr.drums) {
      var d = tr.drums[idx];
      if (d === 1) {
        tone(bgmTrackGain, 'triangle', isBoss ? 135 : 115, 42, time, 0.08, isBoss ? 0.48 : 0.34);
      } else if (d === 2) {
        noise(bgmTrackGain, time, 0.032, isBoss ? 0.18 : 0.12, 'highpass', 3800, 2600);
      }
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
    if (!ctx || ctx.state !== 'running' || !desiredBgm || muted || bgmPaused) return;
    if (!BGM_TRACKS[desiredBgm]) return;

    fadeOutTrackGain();
    bgmTrackGain = ctx.createGain();
    bgmTrackGain.gain.value = 1;
    bgmTrackGain.connect(bgmGain);

    nextNoteTime = ctx.currentTime + 0.03;
    bgmTimer = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || muted || bgmPaused || !desiredBgm) {
        clearBgmTimer();
        return;
      }
      var tr = BGM_TRACKS[desiredBgm];
      if (!tr) return;
      var lookahead = 0.12;
      while (nextNoteTime < ctx.currentTime + lookahead) {
        scheduleBgmStep(desiredBgm, bgmStep, nextNoteTime);
        nextNoteTime += tr.stepDur;
        bgmStep = (bgmStep + 1) % tr.len;
      }
    }, 25);
  }

  function playBgm(trackName) {
    if (!BGM_TRACKS[trackName]) return;
    if (currentBgm === trackName && desiredBgm === trackName && bgmTimer !== null) return;
    clearBgmTimer();
    fadeOutTrackGain();
    desiredBgm = trackName;
    currentBgm = trackName;
    bgmStep = 0;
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
  }

  function pauseBgm() {
    bgmPaused = true;
    clearBgmTimer();
    fadeOutTrackGain();
  }

  function resumeBgm() {
    bgmPaused = false;
    if (!muted && desiredBgm && ctx && ctx.state === 'running' && !bgmTimer) {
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
      if (!bgmPaused && desiredBgm && ctx && ctx.state === 'running' && !bgmTimer) {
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
    sfxBreak: sfxBreak,
    sfxDragonKick: sfxDragonKick,
    sfxDoorSwitch: sfxDoorSwitch,
    sfxDoorOpen: sfxDoorOpen,
    sfxHeal: sfxHeal,
    sfxContinue: sfxContinue,
    sfxBossKO: sfxBossKO
  };
})();

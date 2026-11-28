/* ==========================================================================
   Procedural Web Audio Horror Engine for ANYU LIVING (安隅智居)
   Zero external audio assets required — smoothly morphs from serene showroom
   ambient chords into fluorescent hum, infrasound dread, knocks, heartbeat,
   waterphone screeches, and horror-movie climax sting.
   ========================================================================== */

class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.dread = 0;

    // Persistent synthesis nodes
    this.warmGain = null;
    this.warmOscs = [];
    this.humGain = null;
    this.droneGain = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.noiseGain = null;
    this.noiseFilter = null;
    this.whisperGain = null;
    this.whisperFilter = null;

    // Periodic schedulers
    this.heartbeatTimer = null;
    this.ambientEventTimer = null;
    this.silencedForInterlude = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    this._buildWarmShowroomPad();
    this._buildFluorescentHum();
    this._buildSubDreadDrone();
    this._buildTapeStaticAndWhisper();
    this._startPeriodicLoops();
  }

  _buildWarmShowroomPad() {
    const ctx = this.ctx;
    this.warmGain = ctx.createGain();
    this.warmGain.gain.value = 0.14;

    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = 620;
    this.warmGain.connect(lpf);
    lpf.connect(this.master);

    // Serene Cmaj7 chord (C3, G3, B3, E4)
    const freqs = [130.81, 196.0, 246.94, 329.63];
    this.warmOscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.22 / freqs.length;
      osc.connect(g);
      g.connect(this.warmGain);
      osc.start();
      return { osc, base: f };
    });
  }

  _buildFluorescentHum() {
    const ctx = this.ctx;
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0.0;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 120;
    filter.Q.value = 4;

    const osc60 = ctx.createOscillator();
    osc60.type = "sawtooth";
    osc60.frequency.value = 60;

    const osc120 = ctx.createOscillator();
    osc120.type = "triangle";
    osc120.frequency.value = 120.4;

    osc60.connect(filter);
    osc120.connect(filter);
    filter.connect(this.humGain);
    this.humGain.connect(this.master);

    osc60.start();
    osc120.start();
  }

  _buildSubDreadDrone() {
    const ctx = this.ctx;
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.0;

    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = 135;

    // Beating dissonant sub-bass pair
    this.droneOsc1 = ctx.createOscillator();
    this.droneOsc1.type = "sawtooth";
    this.droneOsc1.frequency.value = 41.2;

    this.droneOsc2 = ctx.createOscillator();
    this.droneOsc2.type = "sine";
    this.droneOsc2.frequency.value = 43.1;

    this.droneOsc1.connect(lpf);
    this.droneOsc2.connect(lpf);
    lpf.connect(this.droneGain);
    this.droneGain.connect(this.master);

    this.droneOsc1.start();
    this.droneOsc2.start();
  }

  _buildTapeStaticAndWhisper() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pinkish-brown noise
      data[i] = (lastOut + 0.06 * white) / 1.06;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    // VHS / Room Static layer
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;

    this.noiseFilter = ctx.createBiquadFilter();
    this.noiseFilter.type = "bandpass";
    this.noiseFilter.frequency.value = 900;
    this.noiseFilter.Q.value = 1.2;

    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0.0;

    noiseSrc.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    noiseSrc.start();

    // Eerie breathy formant whisper wind
    const whisperSrc = ctx.createBufferSource();
    whisperSrc.buffer = buffer;
    whisperSrc.loop = true;

    this.whisperFilter = ctx.createBiquadFilter();
    this.whisperFilter.type = "bandpass";
    this.whisperFilter.frequency.value = 1450;
    this.whisperFilter.Q.value = 9;

    this.whisperGain = ctx.createGain();
    this.whisperGain.gain.value = 0.0;

    whisperSrc.connect(this.whisperFilter);
    this.whisperFilter.connect(this.whisperGain);
    this.whisperGain.connect(this.master);
    whisperSrc.start();
  }

  _startPeriodicLoops() {
    // Heartbeat loop (accelerates in deep horror)
    const scheduleBeat = () => {
      if (this.enabled && !this.silencedForInterlude && this.dread > 0.56) {
        const intensity = Math.min(1, (this.dread - 0.56) / 0.4);
        this.playHeartbeat(0.12 + intensity * 0.22);
      }
      const delayMs = this.dread > 0.8 ? 640 : this.dread > 0.65 ? 860 : 1120;
      this.heartbeatTimer = setTimeout(scheduleBeat, delayMs);
    };
    scheduleBeat();

    // Occasional eerie background micro-events (distant scrape / whisper shift)
    this.ambientEventTimer = setInterval(() => {
      if (!this.enabled || this.silencedForInterlude || !this.ctx) return;
      if (this.dread > 0.42 && this.dread < 0.9 && Math.random() < 0.35) {
        this._sweepWhisperFormant();
      }
    }, 3200);
  }

  _sweepWhisperFormant() {
    if (!this.ctx || !this.whisperFilter) return;
    const now = this.ctx.currentTime;
    const target = 900 + Math.random() * 1400;
    this.whisperFilter.frequency.cancelScheduledValues(now);
    this.whisperFilter.frequency.linearRampToValueAtTime(target, now + 1.8);
  }

  toggle() {
    if (!this.enabled) {
      return this.enable();
    }
    return this.disable();
  }

  enable() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.enabled = true;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.linearRampToValueAtTime(0.65, now + 0.6);
    this.setDread(this.dread);
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    return false;
  }

  setSilenceInterlude(silent) {
    this.silencedForInterlude = silent;
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (silent) {
      this.warmGain.gain.setTargetAtTime(0.0, now, 0.2);
      this.humGain.gain.setTargetAtTime(0.0, now, 0.2);
      this.noiseGain.gain.setTargetAtTime(0.0, now, 0.2);
      this.whisperGain.gain.setTargetAtTime(0.0, now, 0.2);
      // Leave only a terrifyingly faint low pressure sub-drone
      this.droneGain.gain.setTargetAtTime(0.06, now, 0.3);
    } else {
      this.setDread(this.dread);
    }
  }

  setDread(d) {
    this.dread = Math.max(0, Math.min(1, d));
    if (!this.ctx || !this.enabled || this.silencedForInterlude) return;

    const now = this.ctx.currentTime;

    // 1. Warm showroom pad fades out and subtly detunes sickly as dread grows
    const warmLevel = Math.max(0, 0.16 * (1 - this.dread * 2.1));
    this.warmGain.gain.setTargetAtTime(warmLevel, now, 0.25);
    this.warmOscs.forEach((item, idx) => {
      const detuneFactor = 1 - this.dread * (idx % 2 === 0 ? 0.04 : -0.055);
      item.osc.frequency.setTargetAtTime(item.base * detuneFactor, now, 0.3);
    });

    // 2. Fluorescent 60Hz buzz rises in Acts 2-4, drops in Act 6
    const humLevel = this.dread > 0.14 && this.dread < 0.88
      ? Math.sin(Math.min(1, (this.dread - 0.14) / 0.74) * Math.PI) * 0.085
      : 0;
    this.humGain.gain.setTargetAtTime(humLevel, now, 0.25);

    // 3. Oppressive sub-bass dread drone builds from Act 3 onward
    const droneLevel = this.dread > 0.28 ? Math.min(0.28, (this.dread - 0.28) * 0.42) : 0;
    this.droneGain.gain.setTargetAtTime(droneLevel, now, 0.25);
    this.droneOsc1.frequency.setTargetAtTime(42 - this.dread * 8, now, 0.3);
    this.droneOsc2.frequency.setTargetAtTime(43.2 - this.dread * 6.4, now, 0.3);

    // 4. Static & breathy whisper wind in Acts 4-5
    const noiseLevel = this.dread > 0.45 && this.dread < 0.91
      ? Math.min(0.08, (this.dread - 0.45) * 0.16)
      : 0;
    this.noiseGain.gain.setTargetAtTime(noiseLevel, now, 0.25);

    const whisperLevel = this.dread > 0.55 && this.dread < 0.92
      ? Math.min(0.11, (this.dread - 0.55) * 0.26)
      : 0;
    this.whisperGain.gain.setTargetAtTime(whisperLevel, now, 0.25);
  }

  playHeartbeat(volume = 0.22) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const thump = (offset, peakFreq, gainPeak) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(peakFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);

      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    };

    thump(0, 68, volume);
    thump(0.19, 56, volume * 0.72);
  }

  // Three chilling muffled wooden door knocks panning in stereo
  playDoorKnocks() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    [0, 0.38, 0.82].forEach((delay, idx) => {
      const t = now + delay;
      // Low wood body thud
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(145 - idx * 10, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.11);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.42 + idx * 0.06, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      // Stereo panner slightly behind-left to behind-right
      if (this.ctx.createStereoPanner) {
        const pan = this.ctx.createStereoPanner();
        pan.pan.value = -0.35 + idx * 0.35;
        osc.connect(g);
        g.connect(pan);
        pan.connect(this.master);
      } else {
        osc.connect(g);
        g.connect(this.master);
      }

      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  // Rising bowed-metal / waterphone tension screech
  playTensionRiser(durationSec = 2.8) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const freqs = [311.13, 329.63, 466.16, 659.25]; // Dissonant minor 2nd / tritone cluster

    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? "sawtooth" : "sine";
      osc.frequency.setValueAtTime(f * 0.92, now);
      osc.frequency.exponentialRampToValueAtTime(f * (1.25 + i * 0.09), now + durationSec);

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(f * 1.6, now);
      bp.Q.value = 6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.11, now + durationSec * 0.85);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.15);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + durationSec + 0.2);
    });
  }

  // Visceral horror-movie climax sting (sub-slam + metallic dissonant chord + static burst)
  playClimaxSting() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    // 1. Sub impact slam
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.65);
    subG.gain.setValueAtTime(0.65, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    sub.connect(subG);
    subG.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.85);

    // 2. Harsh dissonant brass/string horror shriek
    [277.18, 293.66, 587.33, 830.61, 1174.66].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, now + 0.9);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.0);
    });

    // 3. Sharp VHS static burst
    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    noise.connect(ng);
    ng.connect(this.master);
    noise.start(now);
  }

  // Subtle eerie glitch tick
  playGlitchTick() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(90 + Math.random() * 340, now);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

window.horrorAudio = new HorrorAudioEngine();

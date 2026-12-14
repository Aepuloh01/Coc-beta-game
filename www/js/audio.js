export const SoundFX = {
  ctx: null,
  muted: false,
  noiseBuffer: null,
  customFiles: {},

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const bufferSize = this.ctx.sampleRate * 1.0;
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  },

  preloadCustom() {
    const names = ["sword", "arrow", "cannon", "troop_die", "building_destroy", "deploy", "collect", "build"];
    names.forEach(name => {
      const audio = new Audio(`assets/sounds/${name}.mp3`);
      audio.addEventListener("canplaythrough", () => {
        this.customFiles[name] = audio;
      }, { once: true });
    });
  },

  play(type) {
    if (this.muted) return;
    this.init();

    if (this.customFiles[type]) {
      const clone = this.customFiles[type].cloneNode();
      clone.volume = 0.65;
      clone.play().catch(() => {});
      return;
    }

    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    try {
      if (type === "sword") {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(2400, now);
        filter.frequency.exponentialRampToValueAtTime(550, now + 0.13);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.14);

        const osc = this.ctx.createOscillator();
        const oGain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(170, now + 0.03);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
        oGain.gain.setValueAtTime(0.28, now + 0.03);
        oGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(oGain);
        oGain.connect(this.ctx.destination);
        osc.start(now + 0.03);
        osc.stop(now + 0.15);

      } else if (type === "arrow") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.11);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);

      } else if (type === "hit") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.07);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);

      } else if (type === "cannon") {
        const osc = this.ctx.createOscillator();
        const oGain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.3);
        oGain.gain.setValueAtTime(0.42, now);
        oGain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
        osc.connect(oGain);
        oGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.32);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(950, now);
        filter.frequency.exponentialRampToValueAtTime(120, now + 0.28);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.3, now);
        nGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.3);

      } else if (type === "explosion_small") {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(750, now);
        filter.frequency.exponentialRampToValueAtTime(90, now + 0.22);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.24);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.24);

      } else if (type === "troop_die") {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(245, now);
        osc.frequency.linearRampToValueAtTime(190, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(82, now + 0.38);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(680, now);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);

      } else if (type === "building_destroy") {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(620, now);
        filter.frequency.exponentialRampToValueAtTime(65, now + 0.55);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.58);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.58);

        const sub = this.ctx.createOscillator();
        const sGain = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(100, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 0.48);
        sGain.gain.setValueAtTime(0.45, now);
        sGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        sub.connect(sGain);
        sGain.connect(this.ctx.destination);
        sub.start(now);
        sub.stop(now + 0.5);

      } else if (type === "deploy") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);

      } else if (type === "collect" || type === "train") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1320, now + 0.07);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);

      } else if (type === "build") {
        [0, 0.09].forEach(delay => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(190, now + delay);
          osc.frequency.exponentialRampToValueAtTime(75, now + delay + 0.07);
          gain.gain.setValueAtTime(0.24, now + delay);
          gain.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.08);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + delay);
          osc.stop(now + delay + 0.08);
        });
      }
    } catch (e) {}
  }
};

SoundFX.preloadCustom();

window.toggleSound = function () {
  SoundFX.muted = !SoundFX.muted;
  if (!SoundFX.muted) SoundFX.play("deploy");
  const btn = document.getElementById("btn-sound");
  if (btn) btn.textContent = SoundFX.muted ? "🔇" : "🔊";
};

const topLeft = document.querySelector("#hud-top .top-left");
if (topLeft && !document.getElementById("btn-sound")) {
  const btn = document.createElement("button");
  btn.id = "btn-sound";
  btn.className = "btn-zoom";
  btn.textContent = "🔊";
  btn.onclick = window.toggleSound;
  topLeft.appendChild(btn);
}

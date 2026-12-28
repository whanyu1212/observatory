import type { ProjectId } from '../observatory/curiosity';
import { arrivalNotes, hz, phraseSeconds, scorePhrase, worldNotes } from './score.ts';

const clampPan = (value: number) => Math.max(-1, Math.min(1, value));

/** All timing is in audio seconds. Also usable with an OfflineAudioContext. */
export function createSoundscape(ctx: BaseAudioContext) {
  const gain = (level: number, output: AudioNode) => {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(output);
    return node;
  };
  const master = gain(0, ctx.destination);
  const music = gain(1, master);
  const bells = gain(1, master);

  // Two quiet, filtered reflections on opposite sides. No reverb samples,
  // feedback loop or extra processing on the WebGL thread.
  const veil = ctx.createBiquadFilter();
  veil.frequency.value = 1600;
  bells.connect(veil);
  for (const [time, pan, amount] of [[.375, -.64, .23], [.75, .64, .12]]) {
    const delay = ctx.createDelay();
    delay.delayTime.value = time;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    veil.connect(delay).connect(stereo).connect(gain(amount, master));
  }

  // Reusable harmonic spectra for a rounded string pad and glassy keys.
  const wave = (partials: number[]) => ctx.createPeriodicWave(new Float32Array(partials.length), partials);
  const velvet = wave([0, 1, .27, .11, .035, .014]);
  const glass = wave([0, 1, .18, .04, .095, 0, .027]);
  const voice = (pitch: number, timbre: PeriodicWave, output: AudioNode, pan: number) => {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(timbre);
    osc.frequency.value = hz(pitch);
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    stereo.connect(output);
    const level = gain(0, stereo);
    osc.connect(level);
    return { osc, level: level.gain };
  };

  function key(pitch: number, start: number, volume: number, duration: number, pan: number, output = bells) {
    const { osc, level } = voice(pitch, glass, output, pan);
    level.setValueAtTime(0, start);
    level.linearRampToValueAtTime(volume, start + Math.min(.025, duration * .1));
    level.exponentialRampToValueAtTime(.00001, start + duration);
    osc.start(start);
    osc.stop(start + duration + .02);
  }

  const melody = gain(1, bells);
  let phrase = 0;
  let next = ctx.currentTime + .04;
  function schedule() {
    // A late timer after a browser pause must never dump missed notes at once.
    if (next < ctx.currentTime) next = ctx.currentTime + .04;
    while (next < ctx.currentTime + 4) {
      const { chord, melody: notes } = scorePhrase(phrase);
      const side = phrase % 2 ? -1 : 1;
      chord.forEach((pitch, i) => {
        const start = next + i * .12;
        const { osc, level } = voice(pitch, velvet, music, [0, -.48, .38, -.14][i] * side);
        const volume = [.035, .019, .014, .011][i];
        level.setValueAtTime(0, start);
        level.linearRampToValueAtTime(volume, start + 2.4);
        level.linearRampToValueAtTime(volume * .72, start + 7);
        level.linearRampToValueAtTime(0, start + 10.8);
        osc.detune.setValueAtTime(i * side, start);
        osc.detune.linearRampToValueAtTime(-i * side, start + 10.8);
        osc.start(start);
        osc.stop(start + 10.81);
      });
      notes.forEach(([beat, pitch], i) => {
        key(pitch, next + beat, i === 0 ? .026 : .019, 3.8, side * (i % 2 ? .34 : -.26), melody);
      });
      phrase++;
      next += phraseSeconds;
    }
  }

  // One small noise loop for every trip. The boost curve opens the filter,
  // raises the engine pitch and widens its sound as the camera pulls back.
  const wind = ctx.createBufferSource();
  const noise = ctx.createBuffer(1, 24000, 16000);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  wind.buffer = noise;
  wind.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 220;
  band.Q.value = .68;
  const engine = ctx.createStereoPanner();
  engine.connect(master);
  const air = gain(0, engine);
  wind.connect(band).connect(air);
  wind.start();
  const thrust = voice(36, velvet, engine, 0);
  thrust.osc.start();
  let lastSpeed = 0;
  function flight(speed: number, pan: number) {
    if (speed === 0 && lastSpeed === 0) return;
    lastSpeed = speed;
    const now = ctx.currentTime;
    band.frequency.setTargetAtTime(220 + 970 * speed, now, .14);
    air.gain.setTargetAtTime(.069 * speed, now, .12);
    thrust.osc.frequency.setTargetAtTime(hz(36) * (1 + .5 * speed), now, .18);
    thrust.level.setTargetAtTime(.023 * speed, now, .13);
    engine.pan.setTargetAtTime(clampPan(pan) * .62, now, .16);
  }

  // Only worlds in earshot need an oscillator. Let their tails decay on the
  // audio clock even if the scene stops rendering while a card is open.
  const nearby = new Map<ProjectId, ReturnType<typeof voice>>();
  function world(id: ProjectId, amount: number) {
    let tone = nearby.get(id);
    const now = ctx.currentTime;
    if (amount < .01) {
      if (tone) {
        tone.level.setTargetAtTime(0, now, .16);
        tone.osc.stop(now + 1.2);
        nearby.delete(id);
      }
      return;
    }
    if (!tone) {
      tone = voice(worldNotes[id] - 12, velvet, music, .14);
      tone.osc.start();
      nearby.set(id, tone);
    }
    tone.level.setTargetAtTime(amount * .011, now, .35);
  }

  let star: ReturnType<typeof voice> | undefined;
  const cometPan = ctx.createStereoPanner();
  cometPan.connect(bells);
  function comet(pan: number, brightness: number, proximity: number) {
    const now = ctx.currentTime;
    if (brightness <= 0) {
      if (star) {
        star.level.setTargetAtTime(0, now, .08);
        star.osc.stop(now + .65);
        star = undefined;
      }
      return;
    }
    if (!star) {
      star = voice(88, glass, cometPan, 0);
      star.osc.start();
    }
    cometPan.pan.setTargetAtTime(clampPan(pan), now, .1);
    star.osc.detune.setTargetAtTime(300 * proximity, now, .18);
    star.level.setTargetAtTime(brightness * (.003 + .006 * proximity), now, .14);
  }

  return {
    schedule, flight, world, comet,
    fade(audible: boolean) {
      master.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, audible ? .09 : .009);
    },
    reading(active: boolean) {
      music.gain.setTargetAtTime(active ? .42 : 1, ctx.currentTime, .55);
      melody.gain.setTargetAtTime(active ? .42 : 1, ctx.currentTime, .55);
    },
    leaveScene() {
      for (const id of nearby.keys()) world(id, 0);
      flight(0, 0);
      comet(0, 0, 0);
    },
    arrival(id: ProjectId) {
      const now = ctx.currentTime;
      arrivalNotes(id).forEach((pitch, i) => key(pitch, now + i * .16, .044 - i * .006, 2.5, -.25 + i * .2));
    },
    catchComet() {
      const now = ctx.currentTime;
      [72, 76, 79, 84, 88].forEach((pitch, i) => key(pitch, now + i * .09, .032 - i * .004, 1.9, .42 - i * .21));
    },
    engage() {
      key(64, ctx.currentTime + .06, .035, 1.2, -.15);
      key(71, ctx.currentTime + .21, .026, 1.5, .15);
    },
    tap(openProject = false) {
      key(openProject ? 79 : 74, ctx.currentTime, .024, .32, 0);
    },
  };
}

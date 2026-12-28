import assert from 'node:assert/strict';
import test from 'node:test';
import { projects, type ProjectId } from '../src/components/observatory/curiosity.ts';
import { arrivalNotes, hz, phraseSeconds, scorePhrase, worldNotes } from '../src/components/effects/score.ts';
import { createSoundscape } from '../src/components/effects/soundscape.ts';

test('each world has a distinct arrival phrase that resolves to its own note', () => {
  const ids = Object.keys(projects) as ProjectId[];
  assert.deepEqual(Object.keys(worldNotes).sort(), ids.slice().sort());
  const phrases = ids.map(arrivalNotes);
  assert.equal(new Set(phrases.map(notes => notes.join())).size, ids.length);
  phrases.forEach((notes, i) => {
    assert.ok(notes.includes(worldNotes[ids[i]]));
    assert.ok(notes.every(note => hz(note) > 220 && hz(note) <= 880));
  });
});

test('the score loops on a bar boundary and leaves time for the echoes', () => {
  assert.equal(hz(69), 440);
  assert.equal(hz(57), 220);
  assert.deepEqual(scorePhrase(8), scorePhrase(0));
  for (let i = 0; i < 8; i++) {
    const { chord, melody } = scorePhrase(i);
    assert.equal(chord.length, 4);
    let previous = 0;
    for (const [time, pitch] of melody) {
      assert.ok(time > previous && time + .75 < phraseSeconds);
      assert.ok(Number.isFinite(hz(pitch)));
      previous = time;
    }
  }
});

// Record scheduling without requiring a browser or an audio device in CI.
function audioClock() {
  const starts: number[] = [];
  const stops: number[] = [];
  const parameter = () => ({
    value: 0, setValueAtTime() {}, setTargetAtTime() {},
    linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
  });
  const node = () => ({
    connect: (target: unknown) => target,
    setPeriodicWave() {},
    frequency: parameter(), gain: parameter(), detune: parameter(),
    pan: parameter(), delayTime: parameter(), Q: parameter(),
    start(time = clock.currentTime) { starts.push(time); },
    stop(time = clock.currentTime) { stops.push(time); },
  });
  const clock = {
    currentTime: 0, destination: {}, createGain: node, createBiquadFilter: node,
    createStereoPanner: node, createDelay: node, createOscillator: node,
    createPeriodicWave: () => ({}), createBufferSource: node,
    createBuffer: () => ({ getChannelData: () => new Float32Array(1) }),
  };
  const mix = createSoundscape(clock as unknown as BaseAudioContext);
  return { clock, starts, stops, mix };
}

test('a late scheduler resumes with one phrase and never replays a backlog', () => {
  const { clock, starts, mix } = audioClock();
  const initial = starts.length;
  mix.schedule();
  const phrase = starts.length - initial;
  assert.equal(phrase, scorePhrase(0).chord.length + scorePhrase(0).melody.length);
  clock.currentTime = 2;
  mix.schedule();
  assert.equal(starts.length, initial + phrase);
  clock.currentTime = 120;
  mix.schedule();
  const resumed = starts.slice(initial + phrase);
  assert.equal(resumed.length, scorePhrase(1).chord.length + scorePhrase(1).melody.length);
  assert.ok(resumed.every(start => start >= 120));
});

test('flights reuse the engine and only audible worlds allocate voices', () => {
  const { starts, stops, mix } = audioClock();
  const initial = starts.length;
  for (let i = 0; i < 100; i++) {
    mix.flight(i / 100, .3);
    mix.world('wisp', 0);
    mix.world('krill', .75);
  }
  assert.equal(starts.length, initial + 1);
  mix.comet(.5, 1, .3);
  mix.leaveScene();
  mix.leaveScene();
  assert.equal(starts.length, initial + 2);
  assert.equal(stops.length, 2);
});

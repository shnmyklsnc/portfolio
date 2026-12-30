// The sounds of the music demos, made with Web Audio: four choir sections, a few instruments and drums.
// Nothing plays before a press, one thing plays at a time, and it stops when the page is hidden.
const SOUND = (() => {
  let hush = false;
  try { hush = localStorage.getItem("muted") === "1"; } catch { /* no storage here: the sound is on */ }
  let audio = null, master = null, room = null, noise = null, playing = null;

  const LEVEL = 0.55;

  function start() {
    if (!audio) {
      // An iPhone on silent mutes Web Audio, unless the page says that it plays sound on purpose
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = hush ? 0 : LEVEL;
      const soft = audio.createDynamicsCompressor();
      master.connect(soft).connect(audio.destination);
      // The room: two seconds of fading noise
      const long = audio.sampleRate * 2, echo = audio.createBuffer(2, long, audio.sampleRate);
      for (let c = 0; c < 2; c++) echo.getChannelData(c).forEach((_, i, data) => { data[i] = (Math.random() * 2 - 1) * (1 - i / long) ** 3; });
      room = audio.createConvolver();
      room.buffer = echo;
      room.connect(master);
      noise = audio.createBuffer(1, audio.sampleRate / 4, audio.sampleRate);
      noise.getChannelData(0).forEach((_, i, data) => { data[i] = Math.random() * 2 - 1; });
    }
    audio.resume();
    return audio;
  }

  // One player's line: a place from left (-1) to right (1), a volume, and a share of the room
  function channel(mix) {
    const at = start(), input = at.createGain(), pan = at.createStereoPanner(), wet = at.createGain();
    input.connect(pan);
    pan.connect(master);
    pan.connect(wet).connect(room);
    const set = ({ pan: p = 0, gain = 1, wet: w = 0.3 }) => [[pan.pan, p], [input.gain, gain], [wet.gain, w]].forEach(([param, value]) => param.setTargetAtTime(value, at.currentTime, 0.05));
    set(mix);
    return { input, set, close: () => setTimeout(() => { input.disconnect(); pan.disconnect(); wet.disconnect(); }, 900) };
  }

  const VOWEL = { soprano: [[800, 1], [1150, 0.5], [2900, 0.18]], alto: [[700, 1], [1100, 0.5], [2700, 0.14]], tenor: [[600, 1], [1000, 0.5], [2600, 0.16]], bass: [[450, 1], [800, 0.45], [2400, 0.1]] };
  const TONE = { violin: ["sawtooth", 3200, 0.1, 0.07], cello: ["sawtooth", 1300, 0.13, 0.09], horn: ["triangle", 1100, 0.34, 0.06], flute: ["sine", 4000, 0.22, 0.05] };

  function note(line, kind, midi, when, long) {
    const pitch = 440 * 2 ** ((midi - 69) / 12), env = audio.createGain(), end = when + long;
    env.connect(line.input);
    const tone = (type, freq, to, level = 1, vibrato = 0) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = level;
      if (vibrato) {
        const lfo = audio.createOscillator(), deep = audio.createGain();
        lfo.frequency.value = 5 + Math.random() * 0.6; deep.gain.value = freq * vibrato;
        lfo.connect(deep).connect(o.frequency); lfo.start(when + 0.15); lfo.stop(end + 0.4);
      }
      o.connect(g).connect(to); o.start(when); o.stop(end + 0.4);
    };
    if (kind === "piano") {
      env.gain.setValueAtTime(0, when); env.gain.linearRampToValueAtTime(0.32, when + 0.005); env.gain.exponentialRampToValueAtTime(0.002, when + 1.4);
      [[1, 1], [2, 0.4], [3, 0.16], [4, 0.07]].forEach(([k, level]) => tone("sine", pitch * k, env, level));
      return;
    }
    if (kind === "guitar") {
      const dark = audio.createBiquadFilter();
      dark.type = "lowpass"; dark.frequency.setValueAtTime(2600, when); dark.frequency.exponentialRampToValueAtTime(500, end); dark.connect(env);
      env.gain.setValueAtTime(0, when); env.gain.linearRampToValueAtTime(0.14, when + 0.004); env.gain.exponentialRampToValueAtTime(0.002, end + 0.3);
      tone("sawtooth", pitch, dark); tone("sawtooth", pitch * 1.004, dark, 0.6);
      return;
    }
    if (kind === "kick") {
      const o = audio.createOscillator();
      env.gain.setValueAtTime(0.9, when); env.gain.exponentialRampToValueAtTime(0.002, when + 0.28);
      o.frequency.setValueAtTime(130, when); o.frequency.exponentialRampToValueAtTime(46, when + 0.12);
      o.connect(env); o.start(when); o.stop(when + 0.3);
      return;
    }
    if (kind === "snare" || kind === "hat") {
      const hit = audio.createBufferSource(), high = audio.createBiquadFilter(), [cut, level, fade] = kind === "hat" ? [7000, 0.16, 0.05] : [1400, 0.4, 0.17];
      hit.buffer = noise; high.type = "highpass"; high.frequency.value = cut;
      env.gain.setValueAtTime(level, when); env.gain.exponentialRampToValueAtTime(0.002, when + fade);
      hit.connect(high).connect(env); hit.start(when); hit.stop(when + fade + 0.02);
      return;
    }
    const attack = VOWEL[kind] ? 0.12 : TONE[kind][3], peak = VOWEL[kind] ? 0.4 : TONE[kind][2];
    env.gain.setValueAtTime(0, when); env.gain.linearRampToValueAtTime(peak, when + attack);
    env.gain.setValueAtTime(peak, Math.max(when + attack, end - 0.06)); env.gain.linearRampToValueAtTime(0, end + 0.25);
    if (VOWEL[kind]) {
      const throat = audio.createGain();
      VOWEL[kind].forEach(([freq, level]) => {
        const band = audio.createBiquadFilter(), g = audio.createGain();
        band.type = "bandpass"; band.frequency.value = freq; band.Q.value = 6; g.gain.value = level;
        throat.connect(band).connect(g).connect(env);
      });
      [-7, 0, 6].forEach((cents) => tone("sawtooth", pitch * 2 ** (cents / 1200), throat, 0.5, 0.004));
    } else {
      const [type, cut] = TONE[kind], dark = audio.createBiquadFilter();
      dark.type = "lowpass"; dark.frequency.value = cut; dark.connect(env);
      tone(type, pitch, dark, 1, 0.004);
      if (kind === "violin" || kind === "cello") tone(type, pitch * 1.003, dark, 0.6, 0.004);
    }
  }

  // Plays events ({ beat, long, midi, part }) round and round. `sing` gives a part's channel and sound, or null to rest.
  function loop({ events, beats, bpm, sing, ended }) {
    playing?.stop();
    const at = start(), beat = 60 / bpm, began = at.currentTime + 0.12;
    let done = 0;
    const plan = () => {
      const until = (at.currentTime + 0.5 - began) / beat;
      for (; done < until; done += 0.5) events.filter((e) => e.beat === done % beats).forEach((e) => {
        const who = sing(e.part);
        if (who) note(who.line, who.kind, e.midi, Math.max(at.currentTime, began + done * beat), e.long * beat);
      });
    };
    plan();
    const timer = setInterval(plan, 120);
    playing = {
      beat: () => Math.max(0, (at.currentTime - began) / beat) % beats,
      stop: () => { clearInterval(timer); playing = null; ended(); },
    };
    return playing;
  }

  // Plays a phrase once. Its notes are [when, how long, sound, midi], with the times in seconds.
  function phrase(notes, mix = {}) {
    playing?.stop();
    const at = start(), began = at.currentTime + 0.06, line = channel(mix);
    notes.forEach(([when, long, kind, midi]) => note(line, kind, midi, began + when, long));
    const timer = setTimeout(() => playing.stop(), (Math.max(...notes.map(([when, long]) => when + long)) + 1.5) * 1000);
    playing = { stop: () => { clearTimeout(timer); playing = null; line.set({ gain: 0, wet: 0 }); line.close(); } };
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) playing?.stop(); });

  // A muted page still plays its scenes, only with no sound, and the choice is kept for the next visit
  function mute(on) {
    hush = on;
    try { localStorage.setItem("muted", on ? "1" : "0"); } catch { /* the choice lasts for this visit */ }
    master?.gain.setTargetAtTime(on ? 0 : LEVEL, audio.currentTime, 0.03);
  }

  return { channel, loop, phrase, mute, muted: () => hush };
})();

// Eight chords for four voices, two beats each: soprano, alto, tenor, bass
const CHORALE = [[74, 66, 57, 50], [74, 67, 59, 50], [76, 64, 57, 49], [74, 66, 57, 50], [74, 66, 62, 47], [71, 67, 59, 52], [69, 67, 61, 45], [69, 66, 62, 50]];

(() => {
// What moves on Napboo's start page: the nap of the opening dial, the day that
// follows the scroll, the sounds, the log between two phones, and the pack.
const one = (name, from = document) => from.querySelector(name);
const all = (name, from = document) => [...from.querySelectorAll(name)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const two = (n) => String(n).padStart(2, "0");
const wordsOf = (part) => JSON.parse(part.dataset.words);

// 1. The nap on the dial. Stopping it logs it: the moon goes down, the sun is up.
{
  const hero = one(".hero");
  const nap = one(".nap[role]", hero);
  const words = wordsOf(nap);
  const [since, timer, button, logged] = [".since", "b", "button", ".logged"].map((name) => one(name, nap));
  let asleep = true;
  let from = Date.now() - (42 * 60 + 7) * 1000;
  const lasted = () => {
    const seconds = Math.floor((Date.now() - from) / 1000);
    const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
    return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
  };
  const show = () => (timer.textContent = lasted());
  button.addEventListener("click", () => {
    logged.textContent = asleep ? words.logged.replace("{time}", lasted()) : "";
    asleep = !asleep;
    from = Date.now();
    const time = new Date();
    since.textContent = asleep ? words.asleep.replace("{time}", `${two(time.getHours())}:${two(time.getMinutes())}`) : words.awake;
    one("span", button).textContent = asleep ? words.stop : words.start;
    hero.classList.toggle("awake", !asleep);
    show();
  });
  setInterval(show, 1000);
}

// 2. The day. The page moves its clock, and everything else follows from that:
// the sky, what is in the log by then, and which screen the phone shows.
const day = one(".day");
const scene = one(".scene", day);
{
  const track = one(".track", day);
  const strip = one(".strip", day);
  const hand = one("input", strip);
  const digits = all(".frame > .clock b", day);
  const sums = all("output", strip);
  const articles = all(".stop", day);
  const { sleeps, feeds, nappies, stops, sleep } = JSON.parse(strip.dataset.diary);
  const whole = sums.map((sum) => sum.textContent);
  const pinned = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 560px)");

  // Time stands still for a while at each stop, and runs between them.
  const rest = 0.095;
  const leg = rest + (1 - rest * stops.length) / (stops.length - 1);
  const read = (p) => {
    const i = Math.min(stops.length - 1, Math.floor(p / leg));
    const along = Math.min(1, Math.max(0, (p - i * leg - rest) / (leg - rest)));
    const time = stops[i] + ((stops[i + 1] ?? 0) - stops[i]) * along * along * (3 - 2 * along);
    return { time, nearest: along < 0.5 ? i : i + 1, there: along < 0.36 || along > 0.64 };
  };
  const placeOf = (time) => {
    const i = Math.max(0, stops.findLastIndex((stop) => stop <= time));
    if (time <= stops[0]) return 0;
    if (i === stops.length - 1) return 1;
    const eased = (time - stops[i]) / (stops[i + 1] - stops[i]);
    return i * leg + rest + (0.5 - Math.sin(Math.asin(1 - 2 * eased) / 3)) * (leg - rest);
  };
  const go = (p) => {
    const { top, height } = track.getBoundingClientRect();
    scrollTo({ top: scrollY + top + p * (height - innerHeight), behavior: "instant" });
  };

  const ramp = (time, from, to) => Math.min(1, Math.max(0, (time - from) / (to - from)));
  const show = (p) => {
    if (!pinned.matches) {
      sums.forEach((sum, i) => (sum.textContent = whole[i]));
      return;
    }
    const { time, nearest, there } = read(p);
    const minute = Math.floor(time + 1e-6);
    const night = Math.max(1 - ramp(time, 375, 450), ramp(time, 1000, 1090));
    const risen = time > 430 && time < 980;
    const across = risen ? (time - 430) / 550 : ((time < 980 ? time + 1440 : time) - 980) / 890;
    const values = {
      "--t": time.toFixed(2), "--night": night.toFixed(3),
      "--dawn": Math.min(ramp(time, 360, 425), 1 - ramp(time, 450, 540)).toFixed(3), "--dusk": ramp(time, 880, 965).toFixed(3),
      "--ox": (0.04 + across * 0.92).toFixed(4), "--oy": (0.56 - Math.sin(Math.PI * across) ** 0.3 * 0.44).toFixed(4),
    };
    for (const [name, value] of Object.entries(values)) scene.style.setProperty(name, value);
    scene.classList.toggle("dark", night > 0.5);
    [Math.floor(minute / 60), minute % 60].forEach((n, i) => (digits[i].textContent = two(n)));
    const slept = Math.floor(sleeps.reduce((sum, [from, to]) => sum + Math.max(0, Math.min(to, time) - from), 0) + 1e-6);
    const past = (moments) => moments.filter((moment) => moment < time).length;
    sums[0].textContent = sleep.replace("{h}", Math.floor(slept / 60)).replace("{m}", slept % 60);
    sums[1].textContent = past(feeds);
    sums[2].textContent = past(nappies);
    hand.value = minute;
    hand.setAttribute("aria-valuetext", `${two(Math.floor(minute / 60))}:${two(minute % 60)}`);
    // The words stay while the clock runs, but not while the sky changes colour under them.
    const calm = night < 0.12 || night > 0.88;
    articles.forEach((article, i) => {
      article.classList.toggle("on", i === nearest);
      article.classList.toggle("there", there && calm);
    });
  };
  const now = () => Number(track.style.getPropertyValue("--p")) || 0;
  track.addEventListener("through", ({ detail }) => show(detail));
  pinned.addEventListener("change", () => show(now()));
  show(now());

  // Dragging the hand moves the page; the arrow keys go from stop to stop.
  hand.addEventListener("input", () => go(placeOf(Number(hand.value))));
  hand.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1, Home: -9, End: 9 }[event.key];
    if (!step) return;
    event.preventDefault();
    const { nearest } = read(now());
    go(Math.min(stops.length - 1, Math.max(0, nearest + step)) * leg + rest / 2);
  });
  // A button reached with the keyboard brings its stop with it.
  articles.forEach((article, i) => one(".view", article).addEventListener("focus", () => {
    if (pinned.matches && !article.matches(".on.there")) go(i * leg + rest / 2);
  }));
}

// 3. The bar takes the colours of what is under it.
{
  const bar = one(".bar");
  const darks = all("[data-dark]");
  let asked = false;
  const look = () => {
    asked = false;
    const line = bar.offsetHeight / 2;
    const under = darks.find((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      return top <= line && bottom > line;
    });
    const light = under === day && scene.getBoundingClientRect().top <= line && !scene.classList.contains("dark");
    bar.classList.toggle("over", !!under && !light);
  };
  const ask = () => {
    if (!asked) requestAnimationFrame(look);
    asked = true;
  };
  addEventListener("scroll", ask, { passive: true });
  one(".track", day).addEventListener("through", ask);
  look();
}

// 4. The sounds. This is the app's own arithmetic (sound_synth.dart), with a
// shorter loop: no recording is played here either.
const RATE = 22050;
const TAU = Math.PI * 2;
const count = (seconds) => Math.round(seconds * RATE);
const lowPass = (hertz) => 1 - Math.exp((-TAU * hertz) / RATE);
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const each = (samples, turn) => {
  const out = new Float32Array(samples.length);
  for (let i = 0; i < out.length; i++) out[i] = turn(samples[i], i);
  return out;
};
const white = (length, seed) => {
  const roll = dice(seed);
  return each(new Float32Array(length), () => roll() * 2 - 1);
};
const below = (samples, hertz) => {
  const a = lowPass(hertz);
  let y = 0;
  return each(samples, (sample) => (y += a * (sample - y)));
};
const above = (samples, hertz) => {
  const low = below(samples, hertz);
  return each(samples, (sample, i) => sample - low[i]);
};
// Paul Kellet's filter: each octave as loud as the next.
const pink = (samples) => {
  let [b0, b1, b2, b3, b4, b5, b6] = [0, 0, 0, 0, 0, 0, 0];
  return each(samples, (w) => {
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    const out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
    return out;
  });
};
const brown = (samples) => {
  let y = 0;
  return above(each(samples, (sample) => (y = (y + 0.06 * sample) / 1.06) * 3.5), 45);
};
// The end is faded into the start, so the loop has no join.
const BLEND = count(0.5);
const seamless = (samples) => {
  const length = samples.length - BLEND;
  const out = samples.slice(0, length);
  for (let i = 0; i < BLEND; i++) {
    const t = ((i / BLEND) * Math.PI) / 2;
    out[i] = samples[i] * Math.sin(t) + samples[length + i] * Math.cos(t);
  }
  return out;
};
const level = (samples, rms) => {
  const gain = rms / Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
  return each(samples, (sample) => Math.min(0.98, Math.max(-0.98, sample * gain)));
};
const peak = (samples, most) => {
  const gain = most / samples.reduce((top, sample) => Math.max(top, Math.abs(sample)), 0);
  return each(samples, (sample) => sample * gain);
};
const LOOP = count(12);
const steady = (shape, seed, rms) => () => level(seamless(shape(white(LOOP + BLEND, seed))), rms);

function rain() {
  const length = LOOP + BLEND;
  const hiss = above(pink(white(length, 21)), 250);
  const spray = above(below(white(length, 22), 6000), 1800);
  const rumble = brown(white(length, 24));
  const roll = dice(23);
  let [y1, y2, pitch] = [0, 0, 3000];
  const mixed = each(hiss, (sample, i) => {
    let tap = 0;
    if (roll() < 26 / RATE) {
      tap = roll() ** 2;
      pitch = 1400 + 3600 * roll();
    }
    const y = tap + 2 * 0.965 * Math.cos((TAU * pitch) / RATE) * y1 - 0.965 * 0.965 * y2;
    [y2, y1] = [y1, y];
    return sample + spray[i] * 0.3 + rumble[i] * 0.12 + y * 0.12;
  });
  const loop = seamless(mixed);
  return level(each(loop, (sample, i) => {
    const turn = (TAU * i) / loop.length;
    return sample * (1 + 0.12 * Math.sin(3 * turn) + 0.07 * Math.sin(7 * turn + 1));
  }), 0.17);
}

const SWELL = 8;
const heights = [1, 0.8, 0.92, 0.74];
const swellAt = (seconds) => {
  const wave = Math.floor(seconds / SWELL) % heights.length;
  const phase = (seconds / SWELL) % 1;
  const shape = phase < 0.34 ? Math.sin(((Math.PI / 2) * phase) / 0.34) : Math.cos(((Math.PI / 2) * (phase - 0.34)) / 0.66);
  return shape * shape * heights[wave];
};
function waves() {
  const length = count(SWELL) * heights.length + BLEND;
  const hiss = white(length, 31);
  const [soft, deep] = [pink(hiss), brown(white(length, 32))];
  const loop = seamless(each(hiss, (sample, i) => soft[i] + deep[i] * 0.2 + sample * 0.05));
  let y = 0;
  return level(each(loop, (sample, i) => {
    const swell = swellAt(i / RATE);
    y += lowPass(500 + 4500 * swell) * (sample - y);
    return y * (0.1 + 0.9 * swell);
  }), 0.11);
}

const BEAT = 60 / 64;
function heartbeat() {
  const strengths = [1, 0.95, 1, 0.92, 0.98, 1, 0.94, 0.99];
  const length = count(BEAT) * strengths.length;
  const rush = seamless(brown(white(length + BLEND, 41)));
  const body = below(white(length, 42), 600);
  const out = new Float32Array(length);
  const thump = (start, from, to, seconds, gain) => {
    let phase = 0;
    for (let i = 0; i < count(seconds * 7); i++) {
      const t = i / RATE;
      phase += (TAU * (to + (from - to) * Math.exp(-t / 0.03))) / RATE;
      const at = (start + i) % length;
      out[at] += gain * Math.exp(-t / seconds) * Math.min(1, t / 0.004) *
        (Math.sin(phase) + 0.5 * Math.sin(2 * phase + 0.4) + 0.3 * Math.sin(3 * phase + 0.9) + 3 * body[at]);
    }
  };
  strengths.forEach((strength, beat) => {
    thump(beat * count(BEAT), 170, 105, 0.07, strength);
    thump(beat * count(BEAT) + count(0.28), 200, 125, 0.05, strength * 0.7);
  });
  return peak(each(out, (sample, i) => Math.tanh(sample * 2.2) + rush[i] * 0.12), 0.8);
}

const BREATH = 3.2;
const breathAt = (phase) => {
  if (phase < 0.1) return Math.sin((Math.PI / 2) * phase / 0.1) ** 2;
  if (phase < 0.48) return 1 - (0.15 * (phase - 0.1)) / 0.38;
  return phase < 0.72 ? 0.85 * Math.cos(((Math.PI / 2) * (phase - 0.48)) / 0.24) ** 2 : 0;
};
function shush() {
  const length = count(BREATH) * 4;
  const hiss = seamless(above(below(white(length + BLEND, 51), 5200), 1500));
  return peak(each(hiss, (sample, i) => sample * (0.02 + 0.98 * breathAt((i / count(BREATH)) % 1))), 0.5);
}

// The tunes, as the app has them: beats a minute, beats of rest, and each voice.
const tunes = {
  brahms: [84, 3, [0.5, "r:2 E5:.5 E5:.5 G5:1.5 E5:.5 E5:1 G5:2 E5:.5 G5:.5 C6:1 B5:1.5 A5:.5 A5:1 G5:1 D5:.5 E5:.5 F5:1 D5:1 D5:.5 E5:.5 F5:2 D5:.5 F5:.5 B5:.5 A5:.5 G5:1 B5:1 C6:2 C5:.5 C5:.5 C6:2 A5:.5 F5:.5 G5:2 E5:.5 C5:.5 F5:1 G5:1 A5:1 G5:2 C5:.5 C5:.5 C6:2 A5:.5 F5:.5 G5:2 E5:.5 C5:.5 F5:1 E5:1 D5:1 C5:3"],
    [0.2, "r:3 C4:3 C4:3 C4:3 C4:3 G3:3 G3:3 G3:3 C4:3 F4:3 C4:3 F4:3 C4:3 F4:3 C4:3 G3:3 C4:3"]],
  twinkle: [88, 4, [0.5, "C5:1 C5:1 G5:1 G5:1 A5:1 A5:1 G5:2 F5:1 F5:1 E5:1 E5:1 D5:1 D5:1 C5:2 G5:1 G5:1 F5:1 F5:1 E5:1 E5:1 D5:2 G5:1 G5:1 F5:1 F5:1 E5:1 E5:1 D5:2 C5:1 C5:1 G5:1 G5:1 A5:1 A5:1 G5:2 F5:1 F5:1 E5:1 E5:1 D5:1 D5:1 C5:2"],
    [0.2, "C4:2 C4:2 F4:2 C4:2 F4:2 C4:2 G3:2 C4:2 C4:2 F4:2 C4:2 G3:2 C4:2 F4:2 C4:2 G3:2 C4:2 C4:2 F4:2 C4:2 F4:2 C4:2 G3:2 C4:2"]],
  clair: [92, 4, [0.5, "C5:1 C5:1 C5:1 D5:1 E5:2 D5:2 C5:1 E5:1 D5:1 D5:1 C5:4 C5:1 C5:1 C5:1 D5:1 E5:2 D5:2 C5:1 E5:1 D5:1 D5:1 C5:4 D5:1 D5:1 D5:1 D5:1 A4:2 A4:2 D5:1 C5:1 B4:1 A4:1 G4:4 C5:1 C5:1 C5:1 D5:1 E5:2 D5:2 C5:1 E5:1 D5:1 D5:1 C5:4"],
    [0.2, "C4:4 C4:2 G3:2 C4:2 G3:2 C4:4 C4:4 C4:2 G3:2 C4:2 G3:2 C4:4 G3:4 D4:4 D4:4 G3:4 C4:4 C4:2 G3:2 C4:2 G3:2 C4:4"]],
  jacques: [88, 4, [0.5, "C5:1 D5:1 E5:1 C5:1 C5:1 D5:1 E5:1 C5:1 E5:1 F5:1 G5:2 E5:1 F5:1 G5:2 G5:.5 A5:.5 G5:.5 F5:.5 E5:1 C5:1 G5:.5 A5:.5 G5:.5 F5:.5 E5:1 C5:1 C5:1 G4:1 C5:2 C5:1 G4:1 C5:2"],
    [0.2, "C4:4 C4:4 C4:4 C4:4 C4:4 C4:4 C4:1 G3:1 C4:2 C4:1 G3:1 C4:2"]],
  canon: [72, 4, [0.5, "F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:1 F#5:1 A5:1 G5:1 F#5:1 D5:1 F#5:1 E5:1 D5:1 B4:1 D5:1 A5:1 G5:1 B5:1 A5:1 G5:1"],
    [0.3, "r:16 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2 F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2"],
    [0.22, "D4:2 A3:2 B3:2 F#3:2 G3:2 D4:2 G3:2 A3:2 D4:2 A3:2 B3:2 F#3:2 G3:2 D4:2 G3:2 A3:2 D4:2 A3:2 B3:2 F#3:2 G3:2 D4:2 G3:2 A3:2"]],
};
const score = ([tempo, pause, ...voices]) => {
  const beat = 60 / tempo;
  const notes = [];
  let beats = 0;
  voices.forEach(([gain, line], voice) => {
    let at = 0;
    for (const [, letter, sharp, octave, length] of line.matchAll(/([A-Gr])(#?)(\d?):([\d.]+)/g)) {
      if (letter !== "r") {
        const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + sharp.length - 9 + 12 * (octave - 4);
        notes.push({ at: at * beat, hertz: 440 * 2 ** (step / 12), gain, step, voice });
      }
      at += Number(length);
    }
    beats = Math.max(beats, at);
  });
  return { notes, seconds: (beats + pause) * beat };
};
// A music box: each note a struck steel tooth, bright at first, then a pure
// tone that rings on over the notes after it.
function musicBox({ notes, seconds }) {
  const length = count(seconds);
  const out = new Float32Array(length);
  for (const { at, hertz, gain } of notes) {
    const start = count(at);
    const ring = Math.min(0.8, Math.max(0.25, 0.5 * Math.sqrt(523.25 / hertz)));
    for (const [ratio, share, stay] of [[1, 1, 1], [2, 0.26, 0.5], [3, 0.08, 0.3], [6.27, 0.1, 0.05]]) {
      if (hertz * ratio > RATE * 0.45) continue;
      const fade = Math.exp(-1 / (ring * stay * RATE));
      const step = (TAU * hertz * ratio) / RATE;
      const turn = 2 * Math.cos(step);
      let [before, wave, loud] = [-Math.sin(step), 0, gain * share];
      for (let i = 0; i < count(ring * stay * 6.9); i++) {
        out[(start + i) % length] += loud * Math.min(1, i / 44) * wave;
        [before, wave] = [wave, turn * wave - before];
        loud *= fade;
      }
    }
  }
  return peak(out, 0.8);
}
const scores = Object.fromEntries(Object.entries(tunes).map(([name, tune]) => [name, score(tune)]));
const makers = {
  white: steady((noise) => below(noise, 6000), 11, 0.16), pink: steady(pink, 12, 0.18), brown: steady(brown, 13, 0.17),
  rain, waves, heartbeat, shush,
  ...Object.fromEntries(Object.entries(scores).map(([name, tune]) => [name, () => musicBox(tune)])),
};

{
  const part = one(".sounds");
  const player = one(".player", part);
  const words = wordsOf(player);
  const [disc, name, time, left] = [".disc", ".name", ".time", ".left"].map((what) => one(what, player));
  const tiles = all(".tile", part);
  const LENGTH = 60;
  const made = new Map();
  let context, meter, current, volume, source;
  let chosen = null;
  let playing = false;
  let gone = 0; // Seconds of the minute that have been played.
  let begun = 0;
  const played = () => (playing ? gone + context.currentTime - begun : gone);

  function hush(seconds) {
    if (!source) return;
    volume.gain.cancelScheduledValues(context.currentTime);
    volume.gain.setTargetAtTime(0, context.currentTime, seconds / 4);
    source.stop(context.currentTime + seconds * 1.5);
    source = null;
  }
  function label() {
    const rest = Math.max(0, Math.ceil(LENGTH - played()));
    player.classList.toggle("playing", playing);
    player.classList.toggle("paused", !!chosen && !playing);
    left.style.strokeDashoffset = (100 * Math.min(1, played() / LENGTH)).toFixed(2);
    const told = !chosen ? "" : playing ? words.stops.replace("{time}", `${Math.floor(rest / 60)}:${two(rest % 60)}`) : words.paused;
    if (time.textContent !== told) time.textContent = told;
    disc.setAttribute("aria-label", playing ? words.pause : words.play);
    for (const tile of tiles) tile.setAttribute("aria-pressed", String(tile.dataset.sound === chosen));
    name.textContent = chosen ? one(`[data-sound="${chosen}"] b`, part).textContent : words.idle;
  }
  function pause() {
    gone = played();
    playing = false;
    hush(0.4);
    label();
  }
  function start(sound) {
    context ??= new AudioContext();
    meter ??= Object.assign(context.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: 0.7 });
    if (context.state === "suspended") context.resume();
    if (sound !== chosen || gone >= LENGTH) gone = 0;
    hush(0.6);
    if (!made.has(sound)) {
      const samples = makers[sound]();
      const buffer = context.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      made.set(sound, buffer);
    }
    current = made.get(sound);
    source = Object.assign(context.createBufferSource(), { buffer: current, loop: true });
    volume = context.createGain();
    source.connect(volume).connect(meter).connect(context.destination);
    begun = context.currentTime;
    volume.gain.setValueAtTime(0, begun);
    volume.gain.linearRampToValueAtTime(0.6, begun + 0.9);
    // It fades out by itself, as the app's timer has it do.
    volume.gain.setValueAtTime(0.6, begun + Math.max(1, LENGTH - gone - 6));
    volume.gain.linearRampToValueAtTime(0, begun + LENGTH - gone);
    source.start(begun, gone % current.duration);
    chosen = sound;
    playing = true;
    label();
    ask();
  }
  tiles.forEach((tile) => tile.addEventListener("click", () =>
    playing && tile.dataset.sound === chosen ? pause() : start(tile.dataset.sound)));
  disc.addEventListener("click", () => (playing ? pause() : start(chosen ?? "rain")));

  // The sky over them listens: a star for every pitch, low ones on the left. A
  // lullaby goes round the button once, like the pins on a music box's drum,
  // high notes further out.
  const canvas = one("canvas", part);
  const pen = canvas.getContext("2d");
  const roll = dice(4);
  const stars = Array.from({ length: 240 }, () => ({ x: roll(), y: roll() ** 1.3, r: 0.5 + roll() ** 4 * 1.7, a: 0.2 + roll() * 0.5, s: roll() * TAU }));
  const drops = Array.from({ length: 90 }, () => ({ x: roll(), y: roll(), v: 0.7 + roll() * 0.6 }));
  let [wide, high, seen, asked, last] = [0, 0, false, false, 0];
  let quiet = []; // The boxes with words in them, where no star is drawn.
  const size = () => {
    const scale = Math.min(2, devicePixelRatio);
    [wide, high] = [part.clientWidth, part.clientHeight];
    const own = part.getBoundingClientRect();
    quiet = all(".heading, .told, .care", part).map((words) => {
      const { left, top, right, bottom } = words.getBoundingClientRect();
      return [left - own.left - 8, top - own.top - 6, right - own.left + 8, bottom - own.top + 6];
    });
    canvas.width = wide * scale;
    canvas.height = high * scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const dot = (x, y, r, alpha, colour = "#f4f2e9") => {
    pen.globalAlpha = Math.min(1, alpha);
    pen.fillStyle = colour;
    pen.beginPath();
    pen.arc(x, y, r, 0, TAU);
    pen.fill();
  };
  const ringAt = (x, y, r, alpha, colour) => {
    pen.globalAlpha = Math.max(0, alpha);
    pen.strokeStyle = colour;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.arc(x, y, r, 0, TAU);
    pen.stroke();
  };
  const heard = new Uint8Array(512);
  let glow = 0;
  function draw(stamp) {
    pen.clearRect(0, 0, wide, high);
    glow += ((playing ? 1 : 0) - glow) * 0.06;
    if (playing) meter.getByteFrequencyData(heard);
    const at = playing || glow > 0.02 ? played() : 0;
    const spectrum = context ? context.sampleRate / 2 / heard.length : 1;
    const tune = scores[chosen];
    for (const { x, y, r, a, s } of stars) {
      if (quiet.some(([left, top, right, bottom]) => x * wide > left && x * wide < right && y * high > top && y * high < bottom)) continue;
      const twinkle = still.matches ? 0.8 : 0.72 + 0.28 * Math.sin(stamp / 900 + s);
      const loud = tune ? 0 : (heard[Math.min(511, Math.round((90 * 80 ** x) / spectrum))] / 255) * glow;
      dot(x * wide, y * high, r * (1 + loud * 2.1), a * twinkle * (1 - glow * 0.45) + loud * loud * 1.3, loud > 0.35 ? "#cfe9ae" : "#f4f2e9");
    }
    const box = one(".ring", player).getBoundingClientRect();
    const own = part.getBoundingClientRect();
    const [cx, cy] = [box.left - own.left + box.width / 2, box.top - own.top + box.height / 2];
    if (chosen === "rain") {
      pen.strokeStyle = "#c9d6f2";
      pen.lineWidth = 1.4;
      pen.globalAlpha = 0.34 * glow;
      pen.beginPath();
      for (const { x, y, v } of drops) {
        const fall = ((y + (stamp / 1000) * v) % 1.05) * high;
        pen.moveTo(x * wide, fall);
        pen.lineTo(x * wide - 3, fall + 26 * v);
      }
      pen.stroke();
    } else if (chosen === "waves") {
      const swell = swellAt(at % current.duration);
      [[0.1, "#5f7fd0"], [0.05, "#7f9be4"], [0, "#a9bdf4"]].forEach(([lift, colour], i) => {
        pen.globalAlpha = (0.12 + 0.1 * i) * glow;
        pen.fillStyle = colour;
        pen.beginPath();
        pen.moveTo(0, high);
        for (let x = 0; x <= wide + 20; x += 20)
          pen.lineTo(x, high * (0.93 - lift - swell * 0.16) + Math.sin(x / (150 + i * 40) + stamp / (1500 - i * 260) + i) * (9 + 13 * swell));
        pen.lineTo(wide, high);
        pen.fill();
      });
    } else if (chosen === "heartbeat") {
      for (const [ago, strength] of [[at % BEAT, 1], [(at + BEAT - 0.28) % BEAT, 0.6], [(at % BEAT) + BEAT, 0.4]])
        ringAt(cx, cy, box.width / 2 + 14 + ago * 190, (0.75 - ago * 0.6) * strength * glow, "#f0a9c4");
    } else if (chosen === "shush") {
      const breath = breathAt((at / BREATH) % 1);
      for (let i = 0; i < 5; i++) ringAt(cx, cy, box.width / 2 + 20 + i * 30 * (0.7 + breath * 0.6), breath * (0.5 - i * 0.09) * glow, "#e8c79a");
    } else if (tune) {
      const melody = tune.notes.filter((note) => note.voice === 0);
      const steps = melody.map((note) => note.step);
      const [low, top] = [Math.min(...steps), Math.max(...steps)];
      const into = at % current.duration;
      const placed = melody.map((note) => {
        const turn = (note.at / tune.seconds) * TAU - Math.PI / 2;
        const out = box.width / 2 + 16 + (34 * (note.step - low)) / (top - low);
        return [cx + out * Math.cos(turn), cy + out * Math.sin(turn), into - note.at];
      });
      pen.strokeStyle = "#cfcbff";
      pen.lineWidth = 1;
      pen.globalAlpha = 0.4 * glow;
      pen.beginPath();
      placed.forEach(([x, y, ago], i) => (i && ago > -0.05 ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      pen.stroke();
      for (const [x, y, ago] of placed) {
        const lit = ago >= 0;
        dot(x, y, lit ? 2.6 + 4 * Math.exp(-ago * 3) : 1.8, (lit ? 0.95 : 0.45) * glow, lit ? "#fff3c4" : "#cfcbff");
        if (lit && ago < 1.2) ringAt(x, y, 5 + ago * 26, (0.6 - ago * 0.5) * glow, "#fff3c4");
      }
    }
    pen.globalAlpha = 1;
  }
  function frame(stamp) {
    asked = false;
    if (playing && played() >= LENGTH) {
      pause();
      gone = LENGTH;
    }
    if (playing && stamp - last > 200) {
      last = stamp;
      label();
    }
    if (seen) draw(still.matches ? 0 : stamp);
    if (playing || (seen && (!still.matches || glow > 0.02))) ask();
  }
  function ask() {
    if (asked) return;
    asked = true;
    requestAnimationFrame(frame);
  }
  new ResizeObserver(() => {
    size();
    ask();
  }).observe(part);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (!seen && playing) pause();
    if (seen) ask();
  }).observe(part);
}

// 5. Two phones and the air between them. What is logged with no signal waits
// on the phone, and goes when the signal is back.
{
  const relay = one(".relay");
  const words = wordsOf(relay);
  const [air, signal, told, log] = [".air", ".switch input", ".queue", ".log"].map((name) => one(name, relay));
  const kinds = ["bottle", "nappy", "nap"];
  const waiting = [];
  const down = matchMedia("(max-width: 760px)");
  const tell = () => (told.textContent = !waiting.length ? words.sent : waiting.length === 1 ? words.one : words.many.replace("{count}", waiting.length));

  function arrive({ kind, time, bead }) {
    bead.remove();
    bead.className = `bead ${kind}`;
    bead.removeAttribute("style");
    const row = document.createElement("li");
    const [title, by, at] = ["b", "small", "time"].map((tag) => document.createElement(tag));
    title.textContent = words.entries[kinds.indexOf(kind)];
    by.textContent = words.by;
    at.textContent = time;
    row.append(bead, title, at, by);
    one(".empty", log)?.remove();
    log.prepend(row);
    while (log.children.length > 3) log.lastElementChild.remove();
  }
  const place = (bead, share) => bead.style.setProperty(down.matches ? "top" : "left", `${share * 100}%`);
  async function fly(entry, from, to) {
    const side = down.matches ? "top" : "left";
    place(entry.bead, to);
    if (still.matches) return;
    const flight = entry.bead.animate([{ [side]: `${from * 100}%` }, { [side]: `${to * 100}%` }], { duration: 260 + 720 * (to - from), easing: "cubic-bezier(.45, 0, .3, 1)", fill: "backwards" });
    await flight.finished.catch(() => {});
  }
  async function send(entry) {
    entry.bead.style.removeProperty("--back");
    await fly(entry, entry.at, 1);
    arrive(entry);
  }
  all("[data-kind]", relay).forEach((button) => button.addEventListener("click", () => {
    const now = new Date();
    const bead = one(".bead", button).cloneNode(true);
    bead.classList.add("flight");
    air.append(bead);
    const entry = { kind: button.dataset.kind, time: `${two(now.getHours())}:${two(now.getMinutes())}`, bead, at: 0 };
    if (signal.checked) {
      send(entry);
      return;
    }
    if (waiting.length === 5) waiting.shift().bead.remove();
    entry.at = 0;
    waiting.push(entry);
    // Next to each other, the newest first: along the line, or across it on a phone.
    waiting.forEach((one, i) => {
      const back = waiting.length - 1 - i;
      const spot = down.matches ? 0.14 : 0.24 - back * 0.055;
      one.bead.style.setProperty("--back", back);
      fly(one, one.at, spot);
      one.at = spot;
    });
    tell();
  }));
  signal.addEventListener("change", () => {
    air.classList.toggle("off", !signal.checked);
    if (!signal.checked) return;
    waiting.splice(0).reverse().forEach((entry, i) => setTimeout(() => send(entry), i * 240));
    tell();
  });
  air.classList.toggle("off", !signal.checked);
}

// 6. The pack: a part that is not chosen is not on the sheet.
for (const choice of all("[data-part]")) {
  const set = () => {
    const part = document.getElementById(`pack-${choice.dataset.part}`);
    part.toggleAttribute("data-off", !choice.checked);
    part.setAttribute("aria-hidden", String(!choice.checked));
  };
  choice.addEventListener("change", set);
  set();
}
})();

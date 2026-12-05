// Som feito na hora com WebAudio: efeitos e uma cama musical. Só na prévia ao vivo,
// e começa desligado. O filme usa a trilha gravada em trilha.wav.
window.AtolSound = (() => {
  let ctx = null, master = null, on = false, bed = null, level = .8;
  const note = (freq, at, length, { type = "sine", gain = .12, slide } = {}) => {
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, at + length);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(gain, at + .012);
    amp.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(amp).connect(master);
    osc.start(at);
    osc.stop(at + length + .02);
  };
  const noise = (at, length, { gain = .1, from = 800, to = 800 } = {}) => {
    const size = Math.ceil(ctx.sampleRate * length), buffer = ctx.createBuffer(1, size, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(.0001, at + length);
    source.connect(filter).connect(amp).connect(master);
    source.start(at);
  };
  const effects = {
    click: (t) => note(520, t, .07, { type: "triangle", gain: .09 }),
    open: (t) => { noise(t, .9, { from: 200, to: 3200, gain: .12 }); [392, 523, 659, 784].forEach((f, i) => note(f, t + .5 + i * .08, .4)); },
    fly: (t) => noise(t, .8, { from: 300, to: 2400, gain: .09 }),
    ding: (t) => { note(988, t, .5); note(1319, t + .12, .7); },
    type: (t) => { for (let i = 0; i < 9; i++) noise(t + i * .09 + Math.random() * .03, .03, { from: 5000, to: 2000, gain: .05 }); },
    pop: (t) => { for (let i = 0; i < 8; i++) note(500 + i * 130, t + i * .03, .12, { type: "triangle", gain: .07 }); },
    alert: (t) => [0, .22, .44].forEach((d) => note(880, t + d, .18, { type: "square", gain: .05 })),
    send: (t) => note(300, t, .5, { type: "triangle", slide: 1400, gain: .09 }),
    rocket: (t) => { [0, .6, 1.2].forEach((d) => note(660, t + d, .15, { type: "square", gain: .06 })); noise(t + 1.8, 2.2, { from: 120, to: 1800, gain: .28 }); },
    thunder: (t) => noise(t, 1.6, { from: 500, to: 60, gain: .3 }),
    shot: (t) => note(880, t, .07, { type: "square", slide: 320, gain: .025 }),
    zap: (t) => { noise(t, .12, { from: 2600, to: 300, gain: .08 }); note(330, t, .1, { type: "square", slide: 90, gain: .04 }); },
    thud: (t) => note(130, t, .35, { slide: 45, gain: .25 }),
    // no voo entre andares: o pouso, a pancada na cabeça e o que derrama
    land: (t) => { note(120, t, .16, { slide: 60, gain: .11 }); noise(t, .08, { from: 600, to: 150, gain: .07 }); },
    bonk: (t) => { note(430, t, .14, { type: "triangle", slide: 170, gain: .13 }); note(860, t, .05, { type: "square", gain: .025 }); },
    splash: (t) => { noise(t, .32, { from: 3800, to: 450, gain: .1 }); note(260, t, .12, { slide: 620, gain: .045 }); },
    // usar as coisas: moeda, botão, máquina, lata, gás, gole, líquido, sopro, louça, folhas, bolhas, vidro, tecla e jogo
    coin: (t) => { note(1760, t, .09, { type: "square", gain: .035 }); note(2350, t + .07, .22, { type: "square", gain: .03 }); },
    press: (t) => { noise(t, .025, { from: 4200, to: 1500, gain: .09 }); note(220, t, .06, { type: "triangle", gain: .08 }); },
    hum: (t) => { note(96, t, 1.1, { type: "sawtooth", gain: .022 }); for (let i = 0; i < 12; i++) noise(t + i * .085, .035, { from: 700, to: 260, gain: .045 }); },
    clunk: (t) => { note(170, t, .16, { slide: 70, gain: .18 }); noise(t, .07, { from: 2400, to: 500, gain: .08 }); },
    fizz: (t) => noise(t, .55, { from: 9000, to: 3500, gain: .07 }),
    gulp: (t) => { note(360, t, .1, { slide: 150, gain: .11 }); note(210, t + .11, .1, { slide: 330, gain: .07 }); },
    pour: (t) => { noise(t, 1.1, { from: 1500, to: 750, gain: .045 }); for (let i = 0; i < 14; i++) note(520 + ((i * 7) % 11) * 55, t + i * .075, .05, { slide: 900, gain: .02 }); },
    blow: (t) => noise(t, .5, { from: 1100, to: 500, gain: .05 }),
    clink: (t) => { note(2090, t, .16, { type: "triangle", gain: .045 }); note(2790, t + .015, .22, { gain: .025 }); },
    rustle: (t) => { for (let i = 0; i < 5; i++) noise(t + i * .065, .05, { from: 5200 - i * 400, to: 1800, gain: .035 }); },
    bloom: (t) => { note(784, t, .16, { type: "triangle", gain: .055 }); note(1175, t + .07, .28, { type: "triangle", gain: .045 }); },
    chime: (t) => [784, 988, 1319].forEach((f, i) => note(f, t + i * .09, .4, { type: "triangle", gain: .055 })),
    bubble: (t) => { for (let i = 0; i < 6; i++) note(320 + ((i * 5) % 7) * 70, t + i * .08, .07, { slide: 900 + i * 40, gain: .045 }); },
    tap: (t) => { note(1250, t, .06, { type: "triangle", slide: 950, gain: .09 }); noise(t, .02, { from: 3000, to: 1200, gain: .05 }); },
    key: (t) => noise(t, .028, { from: 3600 + Math.random() * 2200, to: 1400, gain: .045 }),
    boot: (t) => [262, 392, 523].forEach((f, i) => note(f, t + i * .08, .12, { type: "square", gain: .035 })),
    win: (t) => [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * .11, i === 3 ? .45 : .13, { type: "square", gain: .045 })),
    // o bichinho: miado, latido, guincho, ronronar, crocante, arremesso e pegada
    meow: (t) => { note(620, t, .32, { type: "triangle", slide: 940, gain: .09 }); note(940, t + .28, .34, { type: "triangle", slide: 540, gain: .08 }); },
    bark: (t) => { note(300, t, .09, { type: "square", slide: 150, gain: .07 }); note(280, t + .15, .09, { type: "square", slide: 140, gain: .07 }); },
    squeak: (t) => { note(1500, t, .08, { type: "triangle", slide: 2200, gain: .06 }); note(1800, t + .12, .08, { type: "triangle", slide: 2400, gain: .05 }); },
    purr: (t) => { for (let i = 0; i < 16; i++) noise(t + i * .07, .05, { from: 220, to: 120, gain: .05 }); },
    crunch: (t) => { for (let i = 0; i < 3; i++) noise(t + i * .08, .05, { from: 3200, to: 900, gain: .07 }); },
    throw: (t) => noise(t, .3, { from: 400, to: 2400, gain: .08 }),
    catch: (t) => { note(700, t, .1, { type: "triangle", gain: .08 }); note(990, t + .09, .14, { type: "triangle", gain: .08 }); },
  };
  // quatro acordes que se repetem
  const chords = [[220, 277, 330, 415], [185, 233, 277, 349], [196, 247, 294, 370], [165, 208, 247, 311]];
  let step = 0, next = 0;
  const schedule = () => {
    while (next < ctx.currentTime + 1.5) {
      const chord = chords[step % chords.length];
      chord.forEach((f) => note(f, next, 4.2, { gain: .018 }));
      for (let i = 0; i < 8; i++) note(chord[(i * 3) % 4] * 2, next + i * .5, .4, { type: "triangle", gain: .016 });
      next += 4;
      step++;
    }
  };
  function toggle() {
    on = !on;
    if (on) {
      ctx ??= new AudioContext();
      master = ctx.createGain();
      master.gain.value = level;
      master.connect(ctx.destination);
      ctx.resume();
      next = ctx.currentTime + .1;
      schedule();
      bed = setInterval(schedule, 500);
    } else {
      clearInterval(bed);
      master.disconnect();
    }
    return on;
  }
  // só os efeitos, sem a música: para uma janela que já nasce com o som ligado
  function only(value) {
    level = value;
    if (on) return;
    on = true;
    ctx ??= new AudioContext();
    master = ctx.createGain();
    master.gain.value = level;
    master.connect(ctx.destination);
    ctx.resume();
  }
  const play = (name) => { if (on) effects[name]?.(ctx.currentTime + .02); };
  const volume = (value) => { level = value; if (master) master.gain.value = value; };
  return { toggle, only, play, volume, get on() { return on; } };
})();

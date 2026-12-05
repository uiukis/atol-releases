// A vida do cenário: cada objeto com a sua animação, o computador de quem trabalha, o
// "plof" na cadeira, a poeira dos passos. Tudo são timelines do GSAP sem sorteio nem
// relógio (o padrão do HyperFrames): o que parece aleatório vem do índice.
window.AtolVida = (() => {
  const world = window.AtolWorld;
  const { el, iso } = world;
  const gsap = () => window.gsap;
  const line = (extra = {}) => gsap().timeline({ paused: true, defaults: { immediateRender: false }, ...extra });
  const INK = "#1c1426";
  const spread = (i, n) => ((i * 7 + 3) % n) / n - .5;

  // um punhado de pecinhas numa camada acima dos móveis, que somem no fim (menos no filme)
  function group(floor, tl, film) {
    const g = el("g", { class: "fx", "pointer-events": "none", "data-layout-ignore": "" }, floor.air);
    if (!film) tl.eventCallback("onComplete", () => g.remove());
    return g;
  }
  const dot = (g, r, fill, extra = {}) => el("circle", { r, fill, opacity: 0, ...extra }, g);
  const block = (g, w, h, fill, extra = {}) => el("rect", { x: -w / 2, y: -h / 2, width: w, height: h, fill, opacity: 0, "shape-rendering": "crispEdges", ...extra }, g);
  const glyph = (g, name, color, size = 18) => {
    const node = window.AtolIcons.draw(g, name, { size, color });
    node.setAttribute("opacity", 0);
    return node;
  };
  const at = (item, z) => iso(item.x + item.w / 2, item.y + item.d / 2, z);

  /* ---------- peças que se repetem ---------- */
  // algo sobe flutuando e some
  function rise(tl, node, x, y, { delay = 0, up = 46, sway = 10, time = 1.2, grow = 1.4 } = {}) {
    tl.fromTo(node, { x, y, opacity: .95, scale: .5, transformOrigin: "50% 50%" }, { keyframes: [{ x: x + sway, y: y - up * .5, scale: 1, duration: time * .5 }, { x: x - sway * .6, y: y - up, scale: grow, opacity: 0, duration: time * .5 }], ease: "sine.inOut" }, delay);
  }
  // salta em arco e cai
  function arc(tl, node, from, to, { delay = 0, height = 50, time = .6, spin = 0 } = {}) {
    tl.fromTo(node, { x: from[0], y: from[1], opacity: 1, rotation: 0, transformOrigin: "50% 50%" }, { x: to[0], rotation: spin, duration: time, ease: "none" }, delay)
      .to(node, { keyframes: [{ y: Math.min(from[1], to[1]) - height, duration: time / 2, ease: "power2.out" }, { y: to[1], duration: time / 2, ease: "power2.in" }] }, delay);
  }
  // anel que se abre no chão ou no ar
  function ring(tl, g, x, y, color, { delay = 0, r = 34, flat = .5, time = .6, width = 3 } = {}) {
    const node = el("ellipse", { cx: x, cy: y, rx: r, ry: r * flat, fill: "none", stroke: color, "stroke-width": width, opacity: 0 }, g);
    tl.fromTo(node, { opacity: .9, scale: .15, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.5, duration: time, ease: "power2.out" }, delay);
  }
  // explosão de pecinhas
  function pop(tl, g, x, y, colors, { delay = 0, n = 12, reach = 44, size = 6, time = .7, fall = 20 } = {}) {
    for (let i = 0; i < n; i++) {
      const bit = block(g, size - (i % 3), size - (i % 3), colors[i % colors.length]);
      const angle = (i / n) * Math.PI * 2 + (i % 2) * .3, far = reach * (.65 + (i % 4) * .14);
      tl.fromTo(bit, { x, y, opacity: 1, rotation: 0 }, { x: x + Math.cos(angle) * far, rotation: 90 + i * 20, duration: time, ease: "power2.out" }, delay)
        .to(bit, { keyframes: [{ y: y + Math.sin(angle) * far * .7, duration: time * .55, ease: "power2.out" }, { y: y + Math.sin(angle) * far * .7 + fall, opacity: 0, duration: time * .45, ease: "power2.in" }] }, delay);
    }
  }

  /* ---------- cada objeto com a sua cena ---------- */
  const scenes = {
    // café: o jato escorre, a xícara enche e a fumaça sobe em ondas
    coffee(tl, g, item) {
      const [x, y] = at(item, 40);
      const cup = el("g", { opacity: 0 }, g);
      el("rect", { x: -8, y: -4, width: 16, height: 14, fill: "#fbf7f0", stroke: INK, "stroke-width": 2.5 }, cup);
      el("path", { d: "M8 0h5v7h-5", fill: "none", stroke: INK, "stroke-width": 2.5 }, cup);
      const fill = el("rect", { x: -6, y: -2, width: 12, height: 10, fill: "#7a4a2e" }, cup);
      tl.fromTo(cup, { x, y: y + 6, opacity: 0, scale: .3, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, duration: .3, ease: "back.out(3)" }, 0)
        .fromTo(fill, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: .9, ease: "none" }, .3);
      for (let i = 0; i < 14; i++) arc(tl, block(g, 4, 7, "#8a5a3a"), [x + spread(i, 5) * 3, y - 26], [x + spread(i, 7) * 6, y], { delay: .3 + i * .062, height: 0, time: .2 });
      for (let i = 0; i < 9; i++) rise(tl, dot(g, 5 + (i % 3), "#fbf7f0", { "fill-opacity": .75 }), x + spread(i, 9) * 14, y - 12, { delay: 1 + i * .14, up: 52, sway: i % 2 ? 11 : -11 });
      tl.to(cup, { y: y - 20, duration: .3, ease: "power2.out" }, 1.9).to(cup, { opacity: 0, scale: 1.4, duration: .35 }, 2.2);
      pop(tl, g, x, y - 18, ["#ffd36e", "#fbf7f0"], { delay: 1.25, n: 8, reach: 26, size: 5 });
    },
    // aquário: coluna de bolhas, um peixe que salta fora d'água e respingos
    aquarium(tl, g, item) {
      const [x, y] = at(item, 56);
      for (let i = 0; i < 22; i++) rise(tl, dot(g, 2.5 + (i % 4), "none", { stroke: "#d6f4ff", "stroke-width": 1.8 }), x + spread(i, 11) * 52, y + 4, { delay: i * .07, up: 34 + (i % 5) * 9, sway: i % 2 ? 7 : -7, time: .9 });
      const fish = el("g", { opacity: 0 }, g);
      el("path", { d: "M-10 0q10-9 20 0q-10 9-20 0zM-9 0l-9-7v14z", fill: "#ff8f5a", stroke: INK, "stroke-width": 2 }, fish);
      el("circle", { cx: 5, cy: -2, r: 1.8, fill: INK }, fish);
      arc(tl, fish, [x - 30, y - 6], [x + 30, y - 6], { delay: .5, height: 58, time: .9, spin: 130 });
      tl.set(fish, { opacity: 0 }, 1.42);
      for (const [delay, px] of [[.5, x - 30], [1.4, x + 30]]) { pop(tl, g, px, y - 6, ["#86c8ff", "#d6f4ff"], { delay, n: 9, reach: 24, size: 5 }); ring(tl, g, px, y - 4, "#d6f4ff", { delay, r: 20 }); }
    },
    // máquina de lanches: luzes correndo, a latinha despenca, quica e o prêmio brilha
    vending(tl, g, item) {
      const [x, y] = at(item, 70);
      for (let i = 0; i < 15; i++) { const lamp = block(g, 8, 8, ["#ffd36e", "#86c8ff", "#ff8fa3"][i % 3]); tl.fromTo(lamp, { x: x - 22 + (i % 5) * 11, y: y - 26 + Math.floor(i / 5) * 13, opacity: 0 }, { opacity: 1, duration: .09, yoyo: true, repeat: 3 }, (i % 5) * .07 + Math.floor(i / 5) * .05); }
      const can = el("g", { opacity: 0 }, g);
      el("rect", { x: -7, y: -11, width: 14, height: 22, rx: 2, fill: "#e8554d", stroke: INK, "stroke-width": 2.5 }, can);
      el("rect", { x: -7, y: -3, width: 14, height: 5, fill: "#fbf7f0" }, can);
      tl.fromTo(can, { x, y: y - 10, opacity: 1, rotation: 0, transformOrigin: "50% 50%" }, { y: y + 58, rotation: 200, duration: .45, ease: "power2.in" }, .8)
        .to(can, { keyframes: [{ y: y + 34, x: x + 14, rotation: 300, duration: .2, ease: "power2.out" }, { y: y + 58, x: x + 26, rotation: 360, duration: .2, ease: "power2.in" }, { y: y + 50, duration: .1 }, { y: y + 58, duration: .1 }] }, 1.25)
        .to(can, { y: y - 20, scale: 1.7, duration: .35, ease: "back.out(2.4)" }, 1.95).to(can, { opacity: 0, duration: .3 }, 2.6);
      ring(tl, g, x, y + 60, "#fbf7f0", { delay: 1.25 });
      pop(tl, g, x + 26, y - 22, ["#ffd36e", "#fff4ea"], { delay: 2.05, n: 10, reach: 32 });
    },
    // impressora: as folhas saem uma a uma, voam e pousam em leque
    paper(tl, g, item) {
      const [x, y] = at(item, 44);
      for (let i = 0; i < 6; i++) {
        const sheet = el("g", { opacity: 0 }, g);
        el("rect", { x: -9, y: -12, width: 18, height: 24, fill: "#fbf7f0", stroke: INK, "stroke-width": 2 }, sheet);
        for (let k = 0; k < 3; k++) el("rect", { x: -5, y: -7 + k * 6, width: 10 - k * 2, height: 2, fill: "#8d7484" }, sheet);
        tl.fromTo(sheet, { x, y, opacity: 0, scaleY: .1, transformOrigin: "50% 100%" }, { y: y - 16, opacity: 1, scaleY: 1, duration: .18 }, i * .22);
        arc(tl, sheet, [x, y - 16], [x - 60 + i * 24, y + 34], { delay: .2 + i * .22, height: 44, time: .75, spin: -50 + i * 21 });
        tl.to(sheet, { opacity: 0, duration: .3 }, 2.2 + i * .04);
      }
      ring(tl, g, x, y, "#86c8ff", { delay: 0 });
    },
    // planta: o regador inclina, as gotas caem e brotam folhinhas e brilhos
    water(tl, g, item, hand) {
      const [x, y] = at(item, 46);
      // com alguém usando, o regador está na mão da pessoa e a água sai dele
      let spout = hand;
      if (!hand) {
        const can = el("g", { opacity: 0 }, g);
        el("path", { d: "M-12-8h22v18h-22zM10-4l16-8v5l-16 9zM-12-4h-7v12h7", fill: "#86c8ff", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }, can);
        tl.fromTo(can, { x: x - 38, y: y - 54, opacity: 0, rotation: -20, transformOrigin: "50% 50%" }, { opacity: 1, rotation: 26, duration: .4, ease: "back.out(2)" }, 0).to(can, { opacity: 0, rotation: -10, duration: .3 }, 1.7);
        spout = [x - 12, y - 52];
      }
      for (let i = 0; i < 18; i++) arc(tl, dot(g, 3, "#86c8ff", { stroke: "#d6f4ff" }), spout, [x + spread(i, 9) * (hand ? 18 : 30), y - 6 + (i % 3) * 5], { delay: .35 + i * .065, height: hand ? 18 : 6, time: .34 });
      for (let i = 0; i < 8; i++) rise(tl, glyph(g, i % 2 ? "leaf" : "spark", i % 2 ? "#8ff0c4" : "#ffd36e", 16), x + spread(i, 8) * 40, y - 10, { delay: 1.2 + i * .09, up: 40 });
      ring(tl, g, x, y + 28, "#8ff0c4", { delay: 1.15, r: 40 });
    },
    // bebedouro: o jato vai do galão para o copo que está na mão
    drink(tl, g, item, hand) {
      const [x, y] = at(item, 52);
      const cup = hand ?? [x - 26, y + 8];
      for (let i = 0; i < 16; i++) arc(tl, dot(g, 2.6, "#86c8ff", { stroke: "#d6f4ff" }), [x, y], [cup[0], cup[1] - 4], { delay: .3 + i * .06, height: 8, time: .28 });
      for (let i = 0; i < 7; i++) rise(tl, dot(g, 3 + (i % 3), "none", { stroke: "#d6f4ff", "stroke-width": 1.6 }), x + spread(i, 7) * 18, y - 14, { delay: .35 + i * .13, up: 24 });
      ring(tl, g, cup[0], cup[1] - 4, "#d6f4ff", { delay: 1.35, r: 16 });
    },
    // rádio: notas em onda e anéis no ritmo
    music(tl, g, item) {
      const [x, y] = at(item, 48);
      for (let i = 0; i < 18; i++) rise(tl, glyph(g, "music", ["#ffd36e", "#ff8fa3", "#86c8ff", "#8ff0c4"][i % 4], 16 + (i % 3) * 4), x + (i % 2 ? 14 : -14), y, { delay: i * .14, up: 70 + (i % 3) * 16, sway: (i % 2 ? 1 : -1) * (22 + (i % 4) * 6), time: 1.3 });
      for (let i = 0; i < 6; i++) ring(tl, g, x, y + 4, ["#ff8fa3", "#86c8ff"][i % 2], { delay: i * .42, r: 62, flat: .62 });
    },
    // televisão e fliperama: a tela acende em barras que correm
    screen(tl, g, item) {
      const [x, y] = at(item, 66);
      ["#ff6f91", "#ffd36e", "#8ff0c4", "#86c8ff", "#b7a6ff"].forEach((color, i) => {
        const bar = block(g, 10, 34, color);
        tl.fromTo(bar, { x: x - 24 + i * 12, y, opacity: 0, scaleY: .15, transformOrigin: "50% 50%" }, { opacity: .85, scaleY: 1, duration: .14, ease: "steps(3)", yoyo: true, repeat: 7 }, i * .07);
      });
      for (let i = 0; i < 4; i++) rise(tl, glyph(g, i % 2 ? "star" : "+1", "#ffd36e", 18), x + spread(i, 4) * 50, y - 20, { delay: .5 + i * .35, up: 44 });
      pop(tl, g, x, y, ["#ff6f91", "#ffd36e", "#86c8ff"], { delay: 1.6, n: 14, reach: 52 });
    },
    // antena e parabólica: ondas saindo e o sinal subindo ao céu
    signal(tl, g, item) {
      const [x, y] = at(item, 96);
      for (let i = 0; i < 7; i++) ring(tl, g, x, y, "#8ff0c4", { delay: i * .24, r: 58, flat: .8, time: .8 });
      for (let i = 0; i < 12; i++) tl.fromTo(block(g, 6, 6, i % 2 ? "#8ff0c4" : "#fff4ea"), { x, y, opacity: 1 }, { x: x + 46 + i * 8, y: y - 54 - i * 12, opacity: 0, duration: .7, ease: "power1.out" }, .2 + i * .09);
    },
    // luminária: o facho abre, pisca e solta vaga-lumes
    lamp(tl, g, item) {
      const [x, y] = at(item, 72);
      const beam = el("path", { d: "M0 0L-44 74h88z", fill: "#ffd36e", opacity: 0 }, g);
      tl.fromTo(beam, { x, y, opacity: 0, scaleX: .2, transformOrigin: "50% 0%" }, { opacity: .38, scaleX: 1, duration: .35, ease: "back.out(2)" }, 0)
        .to(beam, { opacity: .08, duration: .07, yoyo: true, repeat: 5 }, .5).to(beam, { opacity: 0, duration: .5 }, 1.6);
      for (let i = 0; i < 12; i++) rise(tl, dot(g, 2.6, "#ffe9a8"), x + spread(i, 12) * 60, y + 54 - (i % 3) * 14, { delay: .3 + i * .1, up: 40, sway: i % 2 ? 14 : -14 });
    },
    // globo: dois anéis em órbita e um alfinete que cai no lugar
    globe(tl, g, item) {
      const [x, y] = at(item, 58);
      [[34, 12, -18, "#86c8ff"], [30, 10, 28, "#8ff0c4"]].forEach(([rx, ry, tilt, color], i) => {
        const orbit = el("ellipse", { cx: 0, cy: 0, rx, ry, fill: "none", stroke: color, "stroke-width": 2.5, "stroke-dasharray": "8 6", opacity: 0 }, g);
        tl.fromTo(orbit, { x, y, rotation: tilt, opacity: 0, scale: .3, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: .3 }, i * .12)
          .to(orbit, { attr: { "stroke-dashoffset": i ? 90 : -90 }, duration: 1.4, ease: "none" }, i * .12).to(orbit, { opacity: 0, scale: 1.5, duration: .3 }, 1.6);
      });
      const pin = glyph(g, "pin", "#ff6f91", 22);
      tl.fromTo(pin, { x, y: y - 90, opacity: 1 }, { y: y - 34, duration: .55, ease: "bounce.out" }, .7).to(pin, { opacity: 0, duration: .3 }, 1.8);
    },
    // telescópio: estrelas acendendo no céu e uma cadente
    stars(tl, g, item) {
      const [x, y] = at(item, 70);
      for (let i = 0; i < 16; i++) { const star = glyph(g, i % 3 ? "spark" : "star", i % 3 ? "#fff4ea" : "#ffd36e", 12 + (i % 3) * 5); tl.fromTo(star, { x: x + spread(i, 16) * 190, y: y - 60 - (i % 5) * 24, opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: .22, ease: "back.out(3)", yoyo: true, repeat: 1, repeatDelay: .5 }, i * .08); }
      const tail = el("path", { d: "M0 0l-70 -26", stroke: "#fff4ea", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, g);
      tl.fromTo(tail, { x: x - 90, y: y - 170, opacity: 1 }, { x: x + 120, y: y - 92, opacity: 0, duration: .7, ease: "power1.in" }, 1);
    },
    // lixeira: a bolinha de papel gira em arco e acerta em cheio
    trash(tl, g, item, hand) {
      const [x, y] = at(item, 30);
      const ball = el("g", { opacity: 0 }, g);
      el("path", { d: "M-7-4l5-5 8 2 3 7-5 7-9-1z", fill: "#fbf7f0", stroke: INK, "stroke-width": 2 }, ball);
      // sai da mão de quem arremessa, na hora em que o braço solta
      const start = hand ? .45 : 0;
      arc(tl, ball, hand ?? [x - 90, y - 20], [x, y], { delay: start, height: 76, time: .75, spin: 540 });
      tl.set(ball, { opacity: 0 }, start + .77);
      ring(tl, g, x, y + 4, "#8ff0c4", { delay: start + .76 });
      pop(tl, g, x, y - 12, ["#8ff0c4", "#ffd36e", "#fff4ea"], { delay: start + .76, n: 12, reach: 36 });
      rise(tl, glyph(g, "trophy", "#ffd36e", 24), x, y - 30, { delay: start + .95, up: 40 });
    },
    // pizza: uma fatia voa girando, com farelos
    pizza(tl, g, item, hand) {
      const [x, y] = at(item, 40);
      for (let i = 0; i < (hand ? 1 : 3); i++) {
        const slice = el("g", { opacity: 0 }, g);
        el("path", { d: "M0 13L-12-9q12-7 24 0z", fill: "#ffd36e", stroke: INK, "stroke-width": 2.5 }, slice);
        el("circle", { cx: -3, cy: -3, r: 2.6, fill: "#e8554d" }, slice);
        el("circle", { cx: 4, cy: 1, r: 2.2, fill: "#e8554d" }, slice);
        // com alguém servindo, a fatia vai para a mão e some na mordida
        arc(tl, slice, [x, y], hand ?? [x - 54 + i * 54, y - 42], { delay: hand ? .35 : i * .16, height: hand ? 30 : 56, time: .65, spin: 360 });
        if (hand) tl.to(slice, { y: hand[1] - 18, scale: .4, opacity: 0, duration: .35 }, 1.3);
        else tl.to(slice, { y: y - 66, opacity: 0, duration: .5 }, .9 + i * .16);
      }
      pop(tl, g, x, y, ["#ffd36e", "#e8554d", "#b9824f"], { n: 14, reach: 30, size: 4 });
    },
    // cofre: o cadeado treme, solta faíscas e recusa
    vault(tl, g, item) {
      const [x, y] = at(item, 82);
      const lock = glyph(g, "lock", "#ffd36e", 34);
      tl.fromTo(lock, { x, y, opacity: 0, scale: .2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: .3, ease: "back.out(3)" }, 0)
        .to(lock, { rotation: 16, duration: .07, yoyo: true, repeat: 11 }, .4).to(lock, { scale: 1.6, opacity: 0, duration: .35 }, 1.5);
      for (const delay of [.45, .75, 1.05]) pop(tl, g, x + (delay > .6 ? 18 : -18), y + 10, ["#ffd36e", "#fff4ea"], { delay, n: 7, reach: 26, size: 4 });
      ring(tl, g, x, y, "#ff5f7a", { delay: 1.2, r: 46, flat: 1 });
    },
    // servidor: colunas de luzes subindo e um raio
    server(tl, g, item) {
      const [x, y] = at(item, 60);
      for (let i = 0; i < 28; i++) tl.fromTo(block(g, 6, 4, i % 5 ? "#8ff0c4" : "#ff8fa3"), { x: x - 20 + (i % 4) * 13, y: y + 34 - Math.floor(i / 4) * 11, opacity: 0 }, { opacity: 1, duration: .08, yoyo: true, repeat: 1, repeatDelay: .35 }, Math.floor(i / 4) * .1 + (i % 4) * .03);
      rise(tl, glyph(g, "bolt", "#ffd36e", 28), x, y - 44, { delay: .8, up: 34 });
    },
    // livros e anotações: páginas se soltam e rodopiam
    pages(tl, g, item) {
      const [x, y] = at(item, 58);
      for (let i = 0; i < 10; i++) {
        const page = block(g, 13, 17, i % 3 ? "#fbf7f0" : "#ffe9a8", { stroke: INK, "stroke-width": 1.6 });
        const angle = (i / 10) * Math.PI * 2;
        tl.fromTo(page, { x, y, opacity: 1, rotation: 0, scaleX: 1, transformOrigin: "50% 50%" }, { x: x + Math.cos(angle) * 54, y: y - 36 + Math.sin(angle) * 24, rotation: 200 + i * 30, duration: .8, ease: "power2.out" }, i * .05)
          .to(page, { scaleX: -1, duration: .16, yoyo: true, repeat: 3 }, i * .05).to(page, { y: y + 20, opacity: 0, duration: .6, ease: "power1.in" }, .9 + i * .04);
      }
      rise(tl, glyph(g, "bulb", "#ffd36e", 26), x, y - 40, { delay: 1, up: 36 });
    },
    // pato e cacto: aperto, pulo e susto
    squeak(tl, g, item) {
      const [x, y] = at(item, 50);
      for (let i = 0; i < 3; i++) ring(tl, g, x, y, "#ffd36e", { delay: i * .2, r: 40, flat: 1 });
      ["question", "bulb"].forEach((name, i) => rise(tl, glyph(g, name, "#ffd36e", 26), x + (i ? 20 : -20), y - 20, { delay: .25 + i * .4, up: 44 }));
    },
    ouch(tl, g, item) {
      const [x, y] = at(item, 46);
      pop(tl, g, x, y, ["#ff5f7a", "#fff4ea"], { n: 16, reach: 48 });
      const mark = glyph(g, "alert", "#ff5f7a", 34);
      tl.fromTo(mark, { x, y: y - 40, opacity: 0, scale: .2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1.2, duration: .25, ease: "back.out(4)" }, .05).to(mark, { rotation: 20, duration: .06, yoyo: true, repeat: 7 }, .35).to(mark, { opacity: 0, duration: .3 }, 1.1);
    },
    party(tl, g, item) {
      const [x, y] = at(item, 70);
      const colors = ["#ff6f91", "#ffd36e", "#8ff0c4", "#86c8ff", "#b7a6ff"];
      for (const [delay, dx, dy] of [[0, 0, -40], [.35, -64, -14], [.65, 62, -24]]) { pop(tl, g, x + dx, y + dy, colors, { delay, n: 18, reach: 56, fall: 44, time: 1 }); ring(tl, g, x + dx, y + dy, "#fff4ea", { delay, r: 40, flat: 1 }); }
    },
    // o resto: brilho e anel
    sparkle(tl, g, item) {
      const [x, y] = at(item, 56);
      pop(tl, g, x, y, ["#ffd36e", "#fff4ea", "#86c8ff"], { n: 12, reach: 40 });
      ring(tl, g, x, y + 36, "#ffd36e", { r: 38 });
      for (let i = 0; i < 4; i++) rise(tl, glyph(g, "spark", "#fff4ea", 16), x + spread(i, 4) * 44, y, { delay: .15 + i * .12, up: 44 });
    },
  };
  const kinds = {
    "Máquina de café": "coffee", "Cafeteira": "coffee", "Cantinho do café": "coffee", "Bebedouro": "drink", "Aquário": "aquarium", "Máquina de lanches": "vending", "Impressora": "paper", "Balcão da recepção": "paper",
    "Planta": "water", "Rádio": "music", "Televisão": "screen", "Fliperama": "screen", "Antena": "signal", "Parabólica": "signal", "Luminária": "lamp", "Globo": "globe", "Telescópio": "stars",
    "Lixeira": "trash", "Mesa da pizza": "pizza", "Cofre da main": "vault", "Servidor": "server", "Arquivo de PRs": "pages", "Mesa de anotações": "pages", "Mesinha de revistas": "pages", "Mesa de revisão": "pages",
    "Pato de borracha": "squeak", "Cacto": "ouch", "Bandeira": "party", "Foguete de entrega": "party", "Mesa de pingue-pongue": "party",
  };
  // a cena de um objeto, pronta para tocar
  function use(floor, item, { film = false, hand } = {}) {
    const tl = line();
    scenes[kinds[item.name] ?? "sparkle"](tl, group(floor, tl, film), item, hand);
    return tl;
  }

  /* ---------- o cenário respira sozinho ---------- */
  const idle = {
    aquarium(tl, g, item, i) { const [x, y] = at(item, 50); for (let k = 0; k < 6; k++) rise(tl, dot(g, 2 + (k % 3), "none", { stroke: "#d6f4ff", "stroke-width": 1.5 }), x + spread(k + i, 7) * 44, y + 6, { delay: k * .9, up: 30, sway: k % 2 ? 5 : -5, time: 1.5 }); },
    coffee(tl, g, item, i) { const [x, y] = at(item, 52); for (let k = 0; k < 5; k++) rise(tl, dot(g, 4, "#fbf7f0", { "fill-opacity": .4 }), x + spread(k + i, 5) * 10, y, { delay: k * 1.1 + .4, up: 32, sway: k % 2 ? 7 : -7, time: 1.9 }); },
    signal(tl, g, item) { const [x, y] = at(item, 96); for (let k = 0; k < 3; k++) ring(tl, g, x, y, "#8ff0c4", { delay: 1.5 + k * .35, r: 34, flat: .8, time: 1, width: 2 }); },
    lamp(tl, g, item) { const [x, y] = at(item, 66); for (let k = 0; k < 4; k++) rise(tl, dot(g, 2, "#ffe9a8"), x + spread(k, 4) * 36, y + 30, { delay: k * 1.4, up: 30, sway: k % 2 ? 9 : -9, time: 2.2 }); },
    music(tl, g, item) { const [x, y] = at(item, 46); for (let k = 0; k < 3; k++) rise(tl, glyph(g, "music", ["#ffd36e", "#ff8fa3", "#86c8ff"][k], 13), x, y, { delay: .6 + k * 1.8, up: 44, sway: k % 2 ? 18 : -18, time: 2 }); },
    water(tl, g, item, i) { const [x, y] = at(item, 50); const spark = glyph(g, "spark", "#d9ffe9", 11); tl.fromTo(spark, { x: x + spread(i, 5) * 26, y: y - (i % 3) * 9, opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: .9, scale: 1, duration: .35, yoyo: true, repeat: 1 }, 1 + (i % 5) * .9); },
    screen(tl, g, item) { const [x, y] = at(item, 66); for (let k = 0; k < 3; k++) tl.fromTo(block(g, 40, 3, "#d6f4ff"), { x, y: y - 16, opacity: .5 }, { y: y + 16, opacity: 0, duration: .9, ease: "none" }, k * 2.1); },
    server(tl, g, item) { const [x, y] = at(item, 60); for (let k = 0; k < 8; k++) tl.fromTo(block(g, 5, 3, "#8ff0c4"), { x: x - 16 + (k % 4) * 11, y: y + 18 - (k % 3) * 14, opacity: 0 }, { opacity: 1, duration: .1, yoyo: true, repeat: 5, repeatDelay: .3 }, k * .55); },
  };
  // as animações paradas de uma sala, num ciclo de seis segundos
  function ambient(floor, { film = false } = {}) {
    const tl = line({ repeat: film ? 0 : -1 });
    const g = el("g", { class: "fx-idle", "pointer-events": "none", "data-layout-ignore": "" }, floor.air);
    floor.items.forEach((item, i) => idle[kinds[item.name]]?.(tl, g, item, i));
    tl.to({}, { duration: .1 }, 6);
    return tl;
  }

  /* ---------- gente e cadeiras ---------- */
  // um passo levanta poeira
  function step(actor, side = 1, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, y] = iso(actor.gx, actor.gy);
    for (let i = 0; i < 3; i++) tl.fromTo(block(g, 5 - i, 5 - i, "#e9ddf2"), { x: x + side * 6, y: y - 2, opacity: .55 }, { x: x + side * (14 + i * 7), y: y - 8 - i * 4, opacity: 0, scale: 1.8, duration: .38, ease: "power2.out" }, i * .03);
    return tl;
  }
  // cai sentado: a cadeira afunda e volta, com anel e poeira
  function plop(actor, nodes = [], { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, y] = iso(actor.gx, actor.gy);
    ring(tl, g, x, y + 4, "#fff4ea", { r: 30 });
    for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1; tl.fromTo(block(g, 6, 6, "#e9ddf2"), { x: x + side * 8, y, opacity: .8 }, { x: x + side * (20 + i * 4), y: y - (i % 4) * 5, opacity: 0, duration: .45, ease: "power2.out" }, 0); }
    nodes.filter(Boolean).forEach((node) => tl.fromTo(node, { y: 0 }, { keyframes: [{ y: 5, duration: .09 }, { y: -4, duration: .12 }, { y: 2, duration: .1 }, { y: 0, duration: .12 }] }, 0));
    return tl;
  }
  // chegou: um facho de luz e brilhos subindo
  function arrive(actor, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, y] = iso(actor.gx, actor.gy), color = actor.spec.coat;
    const beam = el("rect", { x: -22, y: -130, width: 44, height: 130, fill: color, opacity: 0 }, g);
    tl.fromTo(beam, { x, y, opacity: 0, scaleX: .1, transformOrigin: "50% 100%" }, { opacity: .35, scaleX: 1, duration: .22, ease: "back.out(2)" }, 0).to(beam, { opacity: 0, scaleX: .05, duration: .45, ease: "power2.in" }, .3);
    ring(tl, g, x, y, color, { r: 46 });
    ring(tl, g, x, y, "#fff4ea", { delay: .16, r: 34 });
    for (let i = 0; i < 9; i++) rise(tl, glyph(g, "spark", i % 2 ? color : "#fff4ea", 11 + (i % 3) * 3), x + spread(i, 9) * 50, y - 14, { delay: .1 + i * .05, up: 62, sway: i % 2 ? 8 : -8, time: .9 });
    return tl;
  }
  // trabalhando: o monitor ilumina o rosto, as teclas faíscam e o mouse clica
  function desk(actor, spot, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film);
    const [mx, my] = iso(spot.at[0], spot.at[1] - 1.1, 62), [kx, ky] = iso(spot.at[0] - .22, spot.at[1] - .75, 44), [cx, cy] = iso(spot.at[0] + .38, spot.at[1] - .7, 44);
    const glow = el("ellipse", { cx: 0, cy: 0, rx: 46, ry: 32, fill: "#86c8ff", opacity: 0 }, g);
    tl.fromTo(glow, { x: mx, y: my, opacity: .05, scale: .85, transformOrigin: "50% 50%" }, { opacity: .22, scale: 1.05, duration: .35, ease: "sine.inOut", yoyo: true, repeat: 9 }, 0);
    for (let i = 0; i < 14; i++) tl.fromTo(block(g, 4, 4, i % 3 ? "#fff4ea" : "#8ff0c4"), { x: kx + spread(i, 7) * 26, y: ky + spread(i, 5) * 8, opacity: 1 }, { y: ky - 13 - (i % 3) * 5, opacity: 0, duration: .3, ease: "power2.out" }, .05 + i * .1);
    for (const delay of [1.9, 2.35, 3.2]) ring(tl, g, cx, cy, "#ffd36e", { delay, r: 15, time: .35, width: 2.5 });
    for (let i = 0; i < 4; i++) {
      const chip = el("g", { opacity: 0 }, g);
      el("rect", { x: -18, y: -9, width: 36, height: 18, rx: 4, fill: "#1c1426ee", stroke: "#8ff0c4", "stroke-width": 1.5 }, chip);
      el("text", { y: 4, "text-anchor": "middle", fill: "#8ff0c4", "font-size": 11, "font-weight": 800, "font-family": "ui-monospace, monospace" }, chip).textContent = ["{ }", "</>", "git", "ok!"][i];
      rise(tl, chip, mx + (i % 2 ? 26 : -26), my - 4, { delay: .3 + i * .95, up: 54, sway: i % 2 ? 10 : -10, time: 1.5, grow: 1.1 });
    }
    return tl;
  }

  /* ---------- as reações, em volta do boneco ---------- */
  const reactions = {
    // acenou: arcos que saem da mão
    wave(tl, g, x, y) {
      for (let i = 0; i < 4; i++) { const wing = el("path", { d: "M0-13q11 13 0 26", fill: "none", stroke: "#ffd36e", "stroke-width": 3.5, "stroke-linecap": "round", opacity: 0 }, g); tl.fromTo(wing, { x: x + 26, y: y - 52, opacity: 1, scale: .4, transformOrigin: "50% 50%" }, { x: x + 62, opacity: 0, scale: 1.5, duration: .55, ease: "power2.out" }, .15 + i * .2); }
    },
    // coração: um grande que bate e uma revoada de pequenos
    heart(tl, g, x, y) {
      const big = glyph(g, "heart", "#ff6f91", 44);
      tl.fromTo(big, { x, y: y - 128, opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: .3, ease: "back.out(4)" }, 0).to(big, { scale: 1.35, duration: .14, yoyo: true, repeat: 5 }, .35).to(big, { y: y - 180, opacity: 0, scale: 1.8, duration: .5 }, 1.25);
      for (let i = 0; i < 14; i++) rise(tl, glyph(g, "heart", i % 2 ? "#ff6f91" : "#ffb3c6", 12 + (i % 3) * 5), x + spread(i, 14) * 80, y - 30 - (i % 4) * 9, { delay: .15 + i * .07, up: 80 + (i % 3) * 20, sway: i % 2 ? 16 : -16, time: 1.1 });
      ring(tl, g, x, y, "#ff6f91", { delay: .3, r: 62 });
    },
    party(tl, g, x, y) {
      const colors = ["#ff6f91", "#ffd36e", "#8ff0c4", "#86c8ff", "#b7a6ff"];
      pop(tl, g, x, y - 100, colors, { n: 26, reach: 90, fall: 90, time: 1.2, size: 8 });
      pop(tl, g, x - 56, y - 66, colors, { delay: .45, n: 14, reach: 50, fall: 60 });
      pop(tl, g, x + 56, y - 76, colors, { delay: .7, n: 14, reach: 50, fall: 60 });
      for (const delay of [.12, .84]) ring(tl, g, x, y, "#fff4ea", { delay: delay + .3, r: 52 });
    },
    coffee(tl, g, x, y) {
      for (let i = 0; i < 12; i++) rise(tl, dot(g, 4 + (i % 3), "#fbf7f0", { "fill-opacity": .6 }), x + 20 + spread(i, 6) * 12, y - 58, { delay: .3 + i * .13, up: 54, sway: i % 2 ? 12 : -12 });
      for (let i = 0; i < 5; i++) rise(tl, glyph(g, "spark", "#e0a96d", 13), x + spread(i, 5) * 56, y - 20, { delay: .9 + i * .1, up: 48 });
    },
  };
  function react(actor, kind, { film = false } = {}) {
    const tl = line(), [x, y] = iso(actor.gx, actor.gy);
    reactions[kind]?.(tl, group(actor.floor, tl, film), x, y);
    return tl;
  }
  // falando: ondas de voz dos dois lados da boca
  function speak(actor, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, y] = iso(actor.gx, actor.gy);
    for (let i = 0; i < 4; i++) for (const side of [1, -1]) {
      const wave = el("path", { d: `M0-9q${side * 8} 9 0 18`, fill: "none", stroke: actor.spec.coat, "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, g);
      tl.fromTo(wave, { x: x + side * 20, y: y - 56, opacity: .95, scale: .5, transformOrigin: "50% 50%" }, { x: x + side * 44, opacity: 0, scale: 1.3, duration: .45, ease: "power1.out" }, i * .3);
    }
    return tl;
  }
  // falando no microfone: um arco de cada lado da cabeça, que se abre
  function hum(actor, level = .1, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, y] = iso(actor.gx, actor.gy);
    const top = y - actor.lift - actor.hop - 66, size = 1 + Math.min(1, level * 5);
    for (const side of [1, -1]) {
      const arc = el("path", { d: `M0-8q${side * 9} 8 0 16`, fill: "none", stroke: "#8ff0c4", "stroke-width": 3.2, "stroke-linecap": "round", opacity: 0 }, g);
      tl.fromTo(arc, { x: x + side * 24, y: top, opacity: 1, scale: .6, transformOrigin: "50% 50%" }, { x: x + side * (36 + size * 10), opacity: 0, scale: size, duration: .5, ease: "power1.out" }, 0);
    }
    return tl;
  }
  // câmera ligada: o visor fecha em volta do boneco e o flash estoura
  function flash(actor, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, floor] = iso(actor.gx, actor.gy), y = floor - 50;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sy] of corners) {
      const corner = el("path", { d: `M0 ${-sy * 16}V0H${-sx * 16}`, fill: "none", stroke: "#86c8ff", "stroke-width": 5, "shape-rendering": "crispEdges", opacity: 0 }, g);
      tl.fromTo(corner, { x: x + sx * 96, y: y + sy * 104, opacity: 0 }, { x: x + sx * 42, y: y + sy * 54, opacity: 1, duration: .34, ease: "back.out(2.6)" }, 0)
        .to(corner, { x: x + sx * 36, y: y + sy * 46, duration: .09, yoyo: true, repeat: 1 }, .42)
        .to(corner, { x: x + sx * 76, y: y + sy * 88, opacity: 0, duration: .35, ease: "power2.in" }, 1.15);
    }
    const light = dot(g, 56, "#ffffff", { cx: x, cy: y });
    tl.fromTo(light, { opacity: .95, scale: .1, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.7, duration: .45, ease: "power2.out" }, .55);
    const rec = el("circle", { cx: x + 30, cy: y - 42, r: 6, fill: "#ff4d5e", opacity: 0 }, g);
    tl.fromTo(rec, { opacity: 1 }, { opacity: .15, duration: .16, yoyo: true, repeat: 4 }, .5).to(rec, { opacity: 0, duration: .2 }, 1.4);
    pop(tl, g, x, y, ["#86c8ff", "#fff4ea", "#ffd36e"], { delay: .55, n: 16, reach: 72, fall: 50 });
    return tl;
  }
  // tela compartilhada: um monitor salta sobre a cabeça e transmite para os lados
  function beam(actor, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, floor] = iso(actor.gx, actor.gy), y = floor - 132;
    const set = el("g", { opacity: 0 }, g);
    el("rect", { x: -30, y: -22, width: 60, height: 40, rx: 4, fill: "#1c1426", stroke: "#ffd36e", "stroke-width": 4 }, set);
    el("path", { d: "M-6 18h12l4 8h-20z", fill: "#ffd36e" }, set);
    tl.fromTo(set, { x, y: y + 60, scale: 0, opacity: 1 }, { y, scale: 1, duration: .45, ease: "back.out(3)" }, 0);
    [34, 46, 24].forEach((width, i) => {
      const bar = el("rect", { x: -22, y: -14 + i * 10, width, height: 5, fill: ["#8ff0c4", "#86c8ff", "#ff8fa3"][i] }, set);
      tl.fromTo(bar, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: .22, ease: "steps(5)" }, .35 + i * .16);
    });
    for (let i = 0; i < 3; i++) for (const side of [1, -1]) {
      const wave = el("path", { d: `M0-16q${side * 14} 16 0 32`, fill: "none", stroke: "#ffd36e", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, g);
      tl.fromTo(wave, { x: x + side * 38, y, opacity: 1, scale: .5, transformOrigin: "50% 50%" }, { x: x + side * 92, opacity: 0, scale: 1.4, duration: .55, ease: "power1.out" }, .55 + i * .24);
    }
    tl.to(set, { y: y - 26, scale: 0, opacity: 0, duration: .3, ease: "back.in(2)" }, 1.75);
    pop(tl, g, x, y, ["#ffd36e", "#fff4ea"], { delay: .3, n: 12, reach: 58, fall: 40 });
    return tl;
  }
  // voando: o rastro de onde passou
  function trail(actor, turn = 0, { film = false } = {}) {
    const tl = line(), g = group(actor.floor, tl, film), [x, y] = iso(actor.gx, actor.gy, 40);
    const high = y - (actor.hop + actor.lift) * 1.36;
    const ghost = block(g, 12, 12, turn % 2 ? actor.spec.coat : "#fff4ea");
    tl.fromTo(ghost, { x: x + spread(turn, 7) * 16, y: high, opacity: .8, scale: 1, rotation: 0 }, { opacity: 0, scale: .2, rotation: 120, y: high + 12, duration: .45 }, 0);
    return tl;
  }
  // pegada do bichinho
  function paw(floor, gx, gy, { film = false } = {}) {
    const tl = line(), g = group(floor, tl, film), [x, y] = iso(gx, gy);
    const print = el("g", { opacity: 0, fill: "#fff4ea" }, g);
    el("ellipse", { cx: 0, cy: 2, rx: 3.5, ry: 2.6 }, print);
    for (const [px, py] of [[-4, -2], [0, -3.5], [4, -2]]) el("circle", { cx: px, cy: py, r: 1.5 }, print);
    tl.fromTo(print, { x, y, opacity: .45 }, { opacity: 0, duration: 1.6, ease: "power1.in" }, 0);
    return tl;
  }
  // uma borboleta que passa batendo as asas
  function butterfly(floor, from, to, { film = false, time = 3.2 } = {}) {
    const tl = line(), g = group(floor, tl, film);
    const fly = el("g", { opacity: 0 }, g), wings = el("g", {}, fly);
    el("path", { d: "M0 0q-14-14-13-1q0 8 13 1zM0 0q14-14 13-1q0 8-13 1z", fill: "#ffb3e0", stroke: INK, "stroke-width": 1.8 }, wings);
    el("rect", { x: -1.5, y: -5, width: 3, height: 10, fill: INK }, fly);
    const [x0, y0] = iso(from[0], from[1], 40), [x1, y1] = iso(to[0], to[1], 34);
    tl.fromTo(fly, { x: x0, y: y0, opacity: 1 }, { keyframes: [{ x: x0 + (x1 - x0) * .3, y: y0 - 34, duration: time * .3 }, { x: x0 + (x1 - x0) * .65, y: y1 + 8, duration: time * .3 }, { x: x1, y: y1 - 6, duration: time * .25 }, { x: x1 + 60, y: y1 - 170, opacity: 0, duration: time * .35 }], ease: "sine.inOut" }, 0)
      .fromTo(wings, { scaleX: 1, transformOrigin: "50% 50%" }, { scaleX: .15, duration: .1, yoyo: true, repeat: Math.floor(time * 11) }, 0);
    return tl;
  }

  return { use, ambient, step, plop, arrive, desk, react, speak, hum, flash, beam, trail, paw, butterfly, kinds };
})();

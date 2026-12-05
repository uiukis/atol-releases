// Vida das salas: caminhada, atividades e o movimento próprio de cada ambiente.
// Cada coisa é uma timeline pausada no padrão HyperFrames (sem relógio nem sorteio).
window.AtolLife = (() => {
  const { el, iso, W, D } = window.AtolWorld;
  const gsap = () => window.gsap;
  const line = () => gsap().timeline({ paused: true, defaults: { ease: "power2.inOut", immediateRender: false } });
  // STEPS: quadros do passo por unidade de chão
  const SPEED = 2.7, CELL = .5, STEPS = 2.8;

  const blocked = (room, x, y) => x < .35 || y < .35 || x > W - .35 || y > D - .35 ||
    room.items.some((item) => item.solid && x > item.x - .2 && x < item.x + item.w + .2 && y > item.y - .2 && y < item.y + item.d + .2);

  function path(room, from, to) {
    const key = (c) => c[0] + "," + c[1];
    const cell = ([x, y]) => [Math.round(x / CELL), Math.round(y / CELL)];
    const start = cell(from), goal = cell(to), queue = [start], came = new Map([[key(start), null]]);
    for (let i = 0; i < queue.length; i++) {
      const here = queue[i];
      if (here[0] === goal[0] && here[1] === goal[1]) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const next = [here[0] + dx, here[1] + dy];
        const near = Math.abs(next[0] - goal[0]) <= 1 && Math.abs(next[1] - goal[1]) <= 1;
        if (came.has(key(next)) || (!near && blocked(room, next[0] * CELL, next[1] * CELL))) continue;
        came.set(key(next), here);
        queue.push(next);
      }
    }
    if (!came.has(key(goal))) return [to];
    const cells = [];
    for (let node = goal; node; node = came.get(key(node))) cells.unshift(node);
    const turns = cells.filter((c, i) => i === 0 || i === cells.length - 1 || c[0] - cells[i - 1][0] !== cells[i + 1][0] - c[0] || c[1] - cells[i - 1][1] !== cells[i + 1][1] - c[1]);
    return [...turns.slice(1, -1).map(([x, y]) => [x * CELL, y * CELL]), to];
  }

  function walk(tl, actor, to, at = ">") {
    const route = path(actor.floor, actor.plan, to);
    tl.set(actor, { sit: 0, lie: 0, armL: 0, armR: 0, head: 0, nod: 0, hop: 0, squash: 0, lift: 0, perch: 0, moving: 1, stride: 0, eyes: 1, mood: 0 }, at);
    let here = actor.plan, walked = 0;
    for (const point of route) {
      const dx = point[0] - here[0], dy = point[1] - here[1], distance = Math.hypot(dx, dy);
      if (distance < .02) continue;
      tl.set(actor, { face: dx - dy >= 0 ? 1 : -1, back: dx + dy < 0 ? 1 : 0 }, ">").to(actor, { gx: point[0], gy: point[1], stride: (walked += distance) * STEPS, duration: distance / SPEED, ease: "none" }, ">");
      here = point;
    }
    tl.set(actor, { moving: 0 }, ">");
    actor.plan = to;
    return tl;
  }

  const say = (tl, actor, glyph, at = ">", hold = 1.1) => tl
    .set(actor.icon, { glyph }, at)
    .fromTo(actor.bubble, { opacity: 0, scale: .3, svgOrigin: "0 -90" }, { opacity: 1, scale: 1, duration: .26, ease: "back.out(2.6)" }, "<")
    .to(actor.bubble, { opacity: 0, duration: .2 }, ">" + hold);
  const hold = (tl, actor, key, on, at = ">") => tl.set(actor.holding[key], { attr: { opacity: on ? 1 : 0 } }, at);
  const all = (actor, selector) => Array.from(actor.floor.node.querySelectorAll(selector));
  // um pulo inteiro: agacha, sobe, desce, amortece
  const jump = (tl, actor, height = 22, at = ">") => tl.set(actor, { squash: 1 }, at)
    .set(actor, { squash: 0 }, ">.1").to(actor, { hop: height, duration: .22, ease: "power2.out" }, ">")
    .to(actor, { hop: 0, duration: .2, ease: "power2.in" }, ">").set(actor, { squash: 1 }, ">").set(actor, { squash: 0 }, ">.12");
  const cheer = (tl, actor, at = ">") => {
    tl.set(actor, { back: 0, mood: 1 }, at).set(actor, { armL: 160, armR: -160 }, "<");
    jump(tl, actor, 22, "<");
    jump(tl, actor, 22);
    return tl.to(actor, { armL: 0, armR: 0, duration: .2 }, ">");
  };

  function particles(actor, tl, at, gx, gy, z, glyphs, color, rise = 50) {
    const [x, y] = iso(gx, gy, z);
    glyphs.forEach((glyph, i) => {
      const node = window.AtolIcons.draw(actor.floor.air, glyph, { size: 18, color });
      node.setAttribute("opacity", 0);
      node.setAttribute("data-layout-ignore", "");
      // quem cortar a timeline no meio tira o que ela deixou no ar
      (tl.loose ||= []).push(node);
      // ao vivo, o que já sumiu sai da tela; no filme fica, para poder voltar no tempo
      tl.set(node, { x, y, opacity: 0 }, at).fromTo(node, { x: x + ((i * 13) % 20) - 10, y, opacity: 1 }, { x: x + ((i * 29) % 40) - 20, y: y - rise - (i % 3) * 10, opacity: 0, duration: 1.1, ease: "power1.out", onComplete: actor.live ? () => node.remove() : undefined }, at + i * .24);
    });
  }

  // O que se faz em cada ponto de uma sala.
  const acts = {
    type(tl, actor, spot) {
      const at = tl.duration();
      if (spot.chair) { actor.chair = spot.chair; tl.set(actor, { lift: spot.chair.height, perch: 1 }, at); }
      // sem cadeira ele digita em pé: sentado no ar, de costas, ficaria sem pernas
      tl.set(actor, { back: 1, face: 1 }, at).to(actor, { sit: spot.chair ? 1 : 0, armL: -62, armR: -62, duration: .3 }, at)
        .to(actor, { armR: -80, duration: .1, yoyo: true, repeat: 49 }, at + .3).to(actor, { armL: -76, duration: .14, yoyo: true, repeat: 35 }, at + .3);
      all(actor, '.code-line[data-desk="' + (spot.desk ?? 0) + '"]').forEach((code, i) => tl.fromTo(code, { opacity: .1 }, { opacity: 1, duration: .3, yoyo: true, repeat: 14, ease: "none" }, at + .3 + i * .15));
      say(tl, actor, "laptop", at + 1);
      particles(actor, tl, at + 2, actor.plan[0], actor.plan[1] - 1.4, 70, ["{ }", "</>", "check"], "#8ff0c4");
    },
    mix(tl, actor) {
      const at = tl.duration();
      tl.to(actor, { armR: -90, armL: -60, duration: .25 }, at).to(actor, { armR: -60, duration: .18, yoyo: true, repeat: 23 }, at + .25);
      all(actor, ".bubble-fx").forEach((bubble, i) => tl.fromTo(bubble, { opacity: .9, y: 0 }, { opacity: 0, y: -28, duration: .6, repeat: 6, ease: "power1.out" }, at + (i % 6) * .12));
      say(tl, actor, "flask", at + .8);
      particles(actor, tl, at + 2.6, actor.plan[0], actor.plan[1] - 1, 76, ["burst", "spark", "spark"], "#ffd36e", 60);
      say(tl, actor, "check", at + 3.8, .7);
      tl.to(actor, { armR: 0, armL: 0, duration: .2 }, at + 4.8);
    },
    inspect(tl, actor) {
      const at = tl.duration();
      hold(tl, actor, "paper", true, at);
      tl.to(actor, { armR: -80, nod: 2, duration: .3 }, at).to(actor, { head: 9, duration: .5, yoyo: true, repeat: 7 }, at + .3);
      say(tl, actor, "search", at + .6);
      say(tl, actor, "note", at + 3, .8);
      tl.to(actor, { armR: 0, nod: 0, head: 0, duration: .2 }, at + 4.6);
      hold(tl, actor, "paper", false, at + 4.6);
    },
    tinker(tl, actor) {
      const at = tl.duration();
      tl.to(actor, { armR: -85, duration: .25 }, at).to(actor, { armR: -55, duration: .14, yoyo: true, repeat: 29 }, at + .25);
      say(tl, actor, "wrench", at + .7);
      particles(actor, tl, at + 2.2, actor.plan[0] + .4, actor.plan[1] - .6, 50, ["spark", "spark", "spark", "spark"], "#ffd36e", 36);
      tl.to(actor, { armR: 0, duration: .2 }, at + 4.5);
    },
    read(tl, actor) {
      const at = tl.duration();
      tl.to(actor, { armR: -150, duration: .35 }, at);
      hold(tl, actor, "book", true, at + .4);
      tl.set(actor, { back: 0 }, at + .6).to(actor, { armR: -70, armL: -70, nod: 3, duration: .35 }, at + .6);
      for (let i = 0; i < 3; i++) tl.to(actor, { head: 7, duration: .45 }, at + 1 + i * .9).to(actor, { head: -4, duration: .45 }, at + 1.45 + i * .9);
      say(tl, actor, "bulb", at + 3.4);
      tl.to(actor, { armR: 0, armL: 0, nod: 0, head: 0, duration: .3 }, at + 4.4);
      hold(tl, actor, "book", false, at + 4.4);
    },
    draw(tl, actor) {
      const at = tl.duration();
      hold(tl, actor, "pen", true, at);
      tl.to(actor, { armR: -125, duration: .25 }, at).to(actor, { armR: -155, duration: .3, yoyo: true, repeat: 11 }, at + .25);
      all(actor, ".chalk").forEach((stroke) => tl.fromTo(stroke, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 3, ease: "none" }, at + .3));
      say(tl, actor, "question", at + 3.4);
      tl.to(actor, { armR: 0, duration: .2 }, at + 4.3);
      hold(tl, actor, "pen", false, at + 4.3);
    },
    coffee(tl, actor) {
      const at = tl.duration();
      all(actor, ".steam").forEach((steam, i) => tl.fromTo(steam, { y: 0, opacity: .75, scale: .6, transformOrigin: "50% 50%" }, { y: -36, opacity: 0, scale: 1.8, duration: .9, repeat: 4, ease: "power1.out" }, at + (i % 3) * .22));
      tl.to(actor, { armR: -80, duration: .25 }, at);
      hold(tl, actor, "cup", true, at + .8);
      tl.set(actor, { back: 0 }, at + 1.1);
      for (let sip = 0; sip < 3; sip++) tl.to(actor, { armR: -125, head: -8, duration: .3 }, at + 1.2 + sip * 1.1).to(actor, { armR: -30, head: 0, duration: .3 }, at + 1.75 + sip * 1.1);
      say(tl, actor, "coffee", at + 1.6);
      hold(tl, actor, "cup", false, at + 4.5);
      tl.to(actor, { armR: 0, duration: .2 }, at + 4.5);
    },
    arcade(tl, actor) {
      const at = tl.duration();
      tl.to(actor, { armR: -75, armL: -75, duration: .25 }, at).to(actor, { armR: -55, duration: .09, yoyo: true, repeat: 41 }, at + .25).to(actor, { head: 6, duration: .2, yoyo: true, repeat: 15 }, at + .25);
      // a tela só pisca; trocar a cor das formas pintava o gabinete inteiro de rosa
      const screens = all(actor, ".arcade-screen");
      if (screens.length) tl.fromTo(screens, { opacity: 1 }, { opacity: .35, duration: .24, yoyo: true, repeat: 15, ease: "none" }, at + .3);
      particles(actor, tl, at + 1.4, actor.plan[0] - .8, actor.plan[1], 80, ["star", "+1", "star", "+1", "star"], "#ffd36e");
      tl.to(actor, { armL: 0, armR: 0, head: 0, duration: .2 }, at + 4.1);
      cheer(tl, actor, at + 4.3);
      say(tl, actor, "trophy", "<");
    },
    sofa(tl, actor, spot) {
      const chair = spot.chair;
      if (chair) {
        // um pulinho de costas para cima do assento
        actor.chair = chair;
        tl.set(actor, { squash: 1 }, ">").set(actor, { squash: 0, back: 0, perch: 1 }, ">.12")
          .to(actor, { gx: chair.at[0], gy: chair.at[1], lift: chair.height, duration: .32 }, ">").set(actor, { sit: 1 }, ">");
      } else tl.to(actor, { gy: spot.at[1] - (spot.seat ?? 0), duration: .3 }, ">").set(actor, { back: 0 }, "<").to(actor, { sit: 1, duration: .35 }, ">");
      const at = tl.duration();
      tl.set(actor, { eyes: 0 }, at + .4).to(actor, { head: 14, nod: 4, duration: .7 }, at + .4).to(actor, { nod: 7, duration: .8, yoyo: true, repeat: 3, ease: "sine.inOut" }, at + 1.1);
      particles(actor, tl, at + 1, actor.plan[0] + .2, actor.plan[1] - .8, 80, ["z", "Z", "z", "Z", "z"], "#d6caff");
      tl.set(actor, { eyes: 1 }, at + 4.4).to(actor, { head: 0, nod: 0, armL: 150, armR: -150, duration: .4 }, at + 4.4).to(actor, { armL: 0, armR: 0, sit: 0, duration: .35 }, at + 5);
      // desce do assento e volta para onde estava
      if (chair) tl.to(actor, { gx: spot.at[0], gy: spot.at[1], lift: 0, duration: .3 }, ">").set(actor, { perch: 0, squash: 1 }, ">").set(actor, { squash: 0 }, ">.12");
      else tl.to(actor, { gy: spot.at[1], duration: .3 }, ">");
    },
    dance(tl, actor, spot) {
      const at = tl.duration();
      all(actor, ".spot-light").forEach((light, i) => tl.fromTo(light, { opacity: 0 }, { opacity: .5, duration: .22, yoyo: true, repeat: 19, ease: "none" }, at + (i % 5) * .09));
      // passinhos no lugar e um pulo no fim
      tl.set(actor, { moving: 1, stride: 0 }, at).to(actor, { stride: 22, duration: 3.9, ease: "none" }, at).set(actor, { moving: 0 }, at + 3.9);
      jump(tl, actor, 18, at + 3.9);
      tl.to(actor, { armL: 145, armR: -20, duration: .44, yoyo: true, repeat: 9 }, at).to(actor, { armR: -145, duration: .44, yoyo: true, repeat: 9 }, at + .22);
      [1, -1, 1, -1, 1].forEach((side, i) => tl.set(actor, { face: side * (spot.face ?? 1) }, at + i * .9));
      particles(actor, tl, at + .2, actor.plan[0], actor.plan[1], 80, ["music", "music", "music", "music", "music", "music"], "#ffd36e", 60);
      tl.to(actor, { armL: 0, armR: 0, duration: .25 }, at + 4.6);
    },
    // sozinho na mesa não se joga: raquete na mão, procura companhia e pergunta cadê
    pingpong(tl, actor) {
      const at = tl.duration();
      hold(tl, actor, "paddle", true, at);
      tl.set(actor, { back: 0, armR: -60 }, at).to(actor, { head: -9, duration: .5 }, at + .4).to(actor, { head: 9, duration: .8 }, at + 1.4)
        .to(actor, { head: 0, duration: .4 }, at + 2.6).set(actor, { squash: 1 }, at + 3).set(actor, { squash: 0 }, at + 3.15);
      say(tl, actor, "question", at + 3.2, .9);
      hold(tl, actor, "paddle", false, at + 4.6);
      tl.to(actor, { armR: 0, duration: .2 }, at + 4.6);
    },
    greet(tl, actor) {
      const at = tl.duration();
      tl.set(actor, { back: 0 }, at).to(actor, { armR: -160, duration: .2 }, at).to(actor, { armR: -120, duration: .16, yoyo: true, repeat: 7 }, at + .2).to(actor, { armR: 0, duration: .2 }, at + 1.6);
      say(tl, actor, "wave", at, 1.2);
      tl.to(actor, { head: -10, duration: .6 }, at + 2).to(actor, { head: 10, duration: 1 }, at + 2.6).to(actor, { head: 0, duration: .5 }, at + 3.6);
    },
    mail(tl, actor) {
      const at = tl.duration();
      tl.to(actor, { armR: -120, duration: .3 }, at);
      all(actor, ".mail").forEach((box_, i) => tl.fromTo(box_, { attr: { fill: "#5b5274" } }, { attr: { fill: "#ffd36e" }, duration: .18, yoyo: true, repeat: 1 }, at + .3 + i * .17));
      hold(tl, actor, "paper", true, at + 2);
      say(tl, actor, "mail", at + 2.1);
      tl.set(actor, { back: 0 }, at + 3).to(actor, { armR: -80, nod: 3, duration: .3 }, at + 3).to(actor, { armR: 0, nod: 0, duration: .3 }, at + 4.4);
      hold(tl, actor, "paper", false, at + 4.4);
    },
    watch(tl, actor) {
      const at = tl.duration();
      all(actor, ".fish").forEach((fish, i) => tl.to(fish, { x: i % 2 ? -26 : 26, duration: 1.2, yoyo: true, repeat: 3, ease: "sine.inOut" }, at + i * .14));
      tl.to(actor, { head: -11, duration: .6 }, at).to(actor, { head: 11, duration: 1.2 }, at + 1).to(actor, { head: 0, duration: .5 }, at + 2.7);
      say(tl, actor, "eyes", at + .8);
      tl.to(actor, { armL: 165, armR: -165, duration: .5 }, at + 3.1).to(actor, { armL: 0, armR: 0, duration: .5 }, at + 3.9);
    },
    wait(tl, actor, spot) {
      const at = tl.duration();
      tl.set(actor, { face: spot.face, back: 0 }, at);
      [["wave", .2], ["bug", 1.4], ["bulb", 2.6], ["thumb", 3.7]].forEach(([glyph, when], i) => {
        if ((i % 2 === 0) === (spot.face === 1)) { say(tl, actor, glyph, at + when, .5); tl.to(actor, { armR: -95, duration: .2, yoyo: true, repeat: 1 }, at + when); }
        else tl.to(actor, { nod: 3, duration: .14, yoyo: true, repeat: 3 }, at + when);
      });
    },
    launch(tl, actor) {
      const at = tl.duration();
      tl.to(actor, { armR: -110, duration: .3 }, at).to(actor, { armR: -80, duration: .3, yoyo: true, repeat: 5 }, at + .3);
      say(tl, actor, "rocket", at + .6, 1.4);
      tl.to(actor, { armR: 0, duration: .3 }, at + 2.6);
      cheer(tl, actor, at + 3);
    },
  };

  // Vai até o ponto e faz o que se faz lá.
  function perform(actor, spot) {
    const tl = line();
    for (const key of Object.keys(actor.holding)) tl.set(actor.holding[key], { attr: { opacity: 0 } }, 0);
    tl.set(actor.bubble, { opacity: 0 }, 0);
    actor.plan = [actor.gx, actor.gy];
    walk(tl, actor, spot.at, 0);
    tl.set(actor, { face: spot.face ?? 1, back: spot.back ?? 0, mood: moods[spot.act] ?? 0 }, ">");
    acts[spot.act](tl, actor, spot);
    return tl;
  }
  const moods = { type: 3, mix: 3, tinker: 3, inspect: 3, draw: 3, read: 0, coffee: 1, arcade: 2, sofa: 4, dance: 1, pingpong: 1, greet: 1, mail: 0, watch: 2, wait: 1, launch: 1 };

  const doors = (room, tl, at, open) => room.lift && tl.to(room.lift, { open: open ? 1 : 0, duration: .35 }, at);
  // em frente à porta e dentro do elevador
  // "inside" fica um passo além da parede: o boneco cabe inteiro no vão, acima da soleira
  const DOOR = [.85, 10.8], INSIDE = [-.35, 10.45];
  // a porta abre, ele aparece lá dentro, sai andando e ela fecha
  function enter(actor, spot) {
    const tl = line();
    actor.plan = INSIDE;
    tl.set([actor.node, actor.above], { attr: { opacity: 0 } }, 0).set(actor, { gx: INSIDE[0], gy: INSIDE[1], inside: 1 }, 0);
    doors(actor.floor, tl, 0, true);
    tl.set([actor.node, actor.above], { attr: { opacity: 1 } }, .4);
    walk(tl, actor, DOOR, .45);
    // daqui em diante já está do lado de fora
    tl.outside = tl.recent().endTime() + .05;
    // passou da soleira: deixa de ser recortado pelo vão
    tl.set(actor, { inside: 0 }, .63);
    walk(tl, actor, spot.at, tl.outside);
    doors(actor.floor, tl, tl.outside + .35, false);
    tl.set(actor, { face: spot.face ?? 1, back: spot.back ?? 0 }, tl.recent().endTime());
    acts[spot.act](tl, actor, spot);
    return tl;
  }
  // acena, vai até a porta, espera abrir, entra e some quando ela fecha
  function leave(actor) {
    const tl = line();
    actor.plan = [actor.gx, actor.gy];
    for (const key of Object.keys(actor.holding)) tl.set(actor.holding[key], { attr: { opacity: 0 } }, 0);
    tl.set(actor.bubble, { opacity: 0 }, 0);
    say(tl, actor, "wave", 0, .5);
    walk(tl, actor, DOOR, 0);
    const arrived = tl.recent().endTime();
    doors(actor.floor, tl, arrived, true);
    walk(tl, actor, INSIDE, arrived + .4);
    tl.set(actor, { face: 1, back: 0, inside: 1 }, ">");
    const inside = tl.recent().endTime() + .15;
    // o nome some, as folhas fecham na frente dele e só então ele sai de cena
    tl.set(actor.above, { attr: { opacity: 0 } }, inside);
    if (actor.floor.lift) tl.set(actor.floor.lift, { cover: 1 }, inside);
    doors(actor.floor, tl, inside, false);
    tl.set(actor.node, { attr: { opacity: 0 } }, inside + .4);
    if (actor.floor.lift) tl.set(actor.floor.lift, { cover: 0 }, inside + .45);
    tl.set(actor, { inside: 0 }, inside + .45);
    return tl;
  }

  // Cada sala se mexe sozinha: telas rolam, luzes piscam, braço robótico gira.
  function ambient(room, seconds = 18) {
    const tl = line();
    const node = room.node, q = (selector) => Array.from(node.querySelectorAll(selector));
    const times = (each) => Math.max(1, Math.floor(seconds / each) - 1);
    const loop = (targets, vars, each, extra = {}) => { if (targets.length) tl.to(targets, { ...vars, duration: each, yoyo: true, repeat: times(each), ease: "sine.inOut", ...extra }, 0); };
    loop(q(".led"), { opacity: .25 }, .45, { stagger: { each: .06, from: "start" } });
    loop(q(".cone"), { opacity: .13 }, 1.7, { stagger: { each: .4 } });
    loop(q(".glow"), { scale: 1.12, transformOrigin: "50% 50%" }, 1.2, { stagger: { each: .27 } });
    loop(q(".window-light"), { opacity: .25 }, 1.4, { stagger: { each: .23 } });
    loop(q(".sway"), { x: 3, skewX: 2 }, 1.8, { stagger: { each: .3 } });
    loop(q(".scroll-line"), { opacity: .15 }, .5, { stagger: { each: .09 } });
    loop(q(".bar"), { opacity: .3 }, .7, { stagger: { each: .12 } });
    loop(q(".arm"), { x: 34, y: 9 }, 1.6);
    loop(q(".crate"), { x: 26, y: 13 }, 1.2);
    loop(q(".holo"), { y: -12 }, 1.7);
    loop(q(".diff-line"), { opacity: .2 }, .6, { stagger: { each: .11 } });
    loop(q(".wheel"), { rotation: 40, transformOrigin: "50% 50%" }, 2.4);
    loop(q(".disco"), { x: 5, opacity: .7 }, .7);
    loop(q(".spot-light"), { opacity: .28, x: 20 }, 1.1, { stagger: { each: .14 } });
    loop(q(".dish"), { x: 7, skewY: 8 }, 2.2);
    loop(q(".string-light"), { opacity: .35 }, .8, { stagger: { each: .1 } });
    loop(q(".fish"), { x: 9 }, 2, { stagger: { each: .3 } });
    q(".check").forEach((check, i) => tl.fromTo(check, { attr: { fill: "#233052" } }, { attr: { fill: i % 7 === 5 ? "#ff8fa3" : "#8ff0c4" }, duration: .25, repeat: times(3.4), repeatDelay: 3.15 }, .4 + i * .22));
    return tl;
  }

  /* ---------- trabalho visível ---------- */
  const point = (actor, z = 46) => iso(actor.gx, actor.gy, z);
  // Um pacote de luz que voa em arco, deixando rastro.
  function packet(parent, from, to, color, { lift = 120, glyph = "" } = {}) {
    const tl = line();
    for (let i = 7; i >= 0; i--) {
      const dot = el("circle", { r: 8 - i * .8, fill: color, opacity: 0, "pointer-events": "none" }, parent);
      dot.style.filter = `drop-shadow(0 0 8px ${color})`;
      const mid = Math.min(from[1], to[1]) - lift;
      tl.set(dot, { x: from[0], y: from[1], opacity: 0 }, 0)
        .set(dot, { opacity: 1 - i * .11 }, .01 + i * .045)
        .to(dot, { x: to[0], duration: .85, ease: "sine.inOut" }, .01 + i * .045)
        .to(dot, { keyframes: [{ y: mid, duration: .42, ease: "power2.out" }, { y: to[1], duration: .43, ease: "power2.in" }] }, .01 + i * .045)
        .set(dot, { opacity: 0 }, .86 + i * .045);
    }
    if (glyph) {
      const icon = window.AtolIcons.draw(parent, glyph, { size: 24, color });
      icon.setAttribute("opacity", 0);
      icon.setAttribute("data-layout-ignore", "");
      tl.set(icon, { x: from[0], y: from[1], opacity: 0 }, 0).set(icon, { opacity: 1 }, .02).to(icon, { x: to[0], duration: .85, ease: "sine.inOut" }, .02)
        .to(icon, { keyframes: [{ y: Math.min(from[1], to[1]) - lift - 8, duration: .42, ease: "power2.out" }, { y: to[1] - 6, duration: .43, ease: "power2.in" }] }, .02).set(icon, { opacity: 0 }, .9);
    }
    const ring = el("ellipse", { cx: to[0], cy: to[1], rx: 30, ry: 18, fill: "none", stroke: color, "stroke-width": 4, opacity: 0, "pointer-events": "none" }, parent);
    tl.fromTo(ring, { opacity: 1, scale: .2, transformOrigin: "50% 50%" }, { opacity: 0, scale: 2, duration: .5 }, .88);
    return tl;
  }
  const delegate = (room, from, to, color = "#ffb27a") => {
    const tl = line();
    tl.set(from, { back: 0 }, 0).to(from, { armR: -120, duration: .2 }, 0).to(from, { armR: 0, duration: .3 }, .4);
    say(tl, from, "send", 0, .5);
    tl.add(packet(room.air, point(from), point(to), color, { glyph: "note" }).paused(false), .2);
    say(tl, to, "thumb", 1.15, .7);
    jump(tl, to, 14, 1.15);
    return tl;
  };

  /* ---------- conversas entre eles ---------- */
  const near = (room, [x, y]) => {
    for (const [dx, dy] of [[1, .2], [-1, -.2], [.2, 1], [-.2, -1], [1.2, 1.2], [-1.2, 1.2]]) if (!blocked(room, x + dx, y + dy)) return [x + dx, y + dy];
    return [x, y];
  };
  // vai até o colega, entrega um papel, os dois comentam
  function handoff(actor, other, target) {
    const tl = line();
    actor.plan = [actor.gx, actor.gy];
    for (const key of Object.keys(actor.holding)) tl.set(actor.holding[key], { attr: { opacity: 0 } }, 0);
    hold(tl, actor, "paper", true, 0);
    walk(tl, actor, target ?? near(actor.floor, [other.gx, other.gy]), 0);
    const at = tl.duration();
    tl.set(actor, { face: other.gx - actor.plan[0] - (other.gy - actor.plan[1]) >= 0 ? 1 : -1, back: 0, mood: 1 }, at).to(actor, { armR: -95, duration: .25 }, at);
    say(tl, actor, "eyes", at, .8);
    hold(tl, actor, "paper", false, at + .7);
    tl.to(actor, { armR: 0, duration: .2 }, at + .8);
    say(tl, other, "handshake", at + .8, .9);
    tl.to(other, { nod: 4, duration: .13, yoyo: true, repeat: 3 }, at + .9).set(actor, { mood: 0 }, at + 2);
    return tl;
  }
  // cada um vai ao seu lugar; quem chega antes espera. Devolve quando todos chegaram.
  function gather(tl, actors, spots) {
    const trips = actors.map((actor, i) => {
      const go = line();
      actor.plan = [actor.gx, actor.gy];
      for (const key of Object.keys(actor.holding)) go.set(actor.holding[key], { attr: { opacity: 0 } }, 0);
      go.set(actor.bubble, { opacity: 0 }, 0);
      walk(go, actor, spots[i].at, 0);
      go.set(actor, { face: spots[i].face ?? 1, back: spots[i].back ?? 0 }, ">");
      return go;
    });
    const arrived = Math.max(...trips.map((go) => go.duration()));
    trips.forEach((go, i) => {
      // só depois de saber quem demora mais dá para mostrar quem está esperando
      if (arrived - go.duration() > 1) say(go, actors[i], "eyes", ">.1", .6);
      tl.add(go.paused(false), 0);
    });
    return arrived + .15;
  }
  // dois batem papo, um de cada vez, e o outro acena com a cabeça
  function talk(actors, spots, topics = ["question", "bulb", "thumb", "smile"]) {
    const tl = line(), at = gather(tl, actors, spots);
    actors.forEach((actor) => tl.set(actor, { mood: 1 }, at));
    topics.forEach((glyph, i) => {
      const speaker = actors[i % actors.length], listener = actors[(i + 1) % actors.length];
      say(tl, speaker, glyph, at + i * 1.1, .6);
      tl.to(speaker, { armR: -100, duration: .18, yoyo: true, repeat: 1 }, at + i * 1.1)
        .to(listener, { nod: 3, duration: .14, yoyo: true, repeat: 3 }, at + i * 1.1 + .35);
    });
    const end = at + topics.length * 1.1 + .2;
    actors.forEach((actor) => tl.set(actor, { mood: 0 }, end));
    return tl;
  }
  // a mesma atividade juntos (pingue-pongue, café): só começa quando os dois chegam
  function pair(actors, spots, act) {
    const tl = line(), at = gather(tl, actors, spots);
    if (act === "pingpong") {
      // quem olha para a direita fica à esquerda da mesa; quem vence faz dois pontos de três
      const left = spots[0].face === 1 ? 0 : 1, sides = [actors[left], actors[1 - left]], seats = [spots[left].at, spots[1 - left].at];
      actors.forEach((actor, i) => { actor.plan = spots[i].at; });
      const winner = spots[left].won ? 0 : 1;
      return tl.add(rally(...sides, { seats, servers: [1 - winner, winner, winner], score: spots[left].score }).paused(false), at);
    }
    actors.forEach((actor, i) => {
      const own = line();
      actor.plan = spots[i].at;
      own.set(actor, { mood: 1 }, 0);
      acts[act](own, actor, spots[i]);
      tl.add(own.paused(false), at);
    });
    return tl;
  }
  // o subagente que terminou leva o resultado ao Chat
  function report(actor, chief, spots) {
    const tl = line();
    hold(tl, actor, "paper", true, 0);
    const trips = line(), at = gather(trips, [actor, chief], spots);
    tl.add(trips.paused(false), 0);
    // o papel some na saída de gather; devolve para a mão durante o caminho
    hold(tl, actor, "paper", true, .02);
    tl.to(actor, { armR: -95, duration: .25 }, at);
    say(tl, actor, "check", at, 1);
    hold(tl, actor, "paper", false, at + 1);
    hold(tl, chief, "paper", true, at + 1);
    tl.to(actor, { armR: 0, duration: .2 }, at + 1.05).to(chief, { armR: -80, nod: 3, duration: .25 }, at + 1.05);
    say(tl, chief, "eyes", at + 1.1, .6);
    say(tl, chief, "thumb", at + 2.2, .8);
    hold(tl, chief, "paper", false, at + 2.2);
    tl.to(chief, { armR: 0, nod: 0, duration: .2 }, at + 2.2);
    cheer(tl, actor, at + 2.4);
    return tl;
  }
  // chegam e apontam para quem precisa de ajuda
  function point_at(actors, spots) {
    const tl = line(), at = gather(tl, actors, spots);
    actors.forEach((actor, i) => {
      tl.set(actor, { mood: 2 }, at).to(actor, { armR: -95, duration: .2 }, at + i * .15);
      for (let k = 0; k < 3; k++) say(tl, actor, "alert", at + i * .15 + k * 1.2, .6);
      tl.to(actor, { armR: -60, duration: .25, yoyo: true, repeat: 11 }, at + .4 + i * .15);
      tl.to(actor, { armR: 0, duration: .2 }, at + 3.8).set(actor, { mood: 0 }, at + 3.8);
    });
    return tl;
  }
  function clap(actors, spots) {
    const tl = line(), at = gather(tl, actors, spots);
    actors.forEach((actor, i) => {
      tl.set(actor, { mood: 1 }, at).set(actor, { armL: 60, armR: -60 }, at)
        .to(actor, { armL: 20, armR: -20, duration: .13, yoyo: true, repeat: 15 }, at + (i % 3) * .06);
      say(tl, actor, i % 2 ? "party" : "star", at + .3, 1.4);
      jump(tl, actor, 14, at + 2.2 + (i % 3) * .1);
      tl.set(actor, { armL: 0, armR: 0, mood: 0 }, at + 3);
    });
    return tl;
  }
  // em volta da bancada, inclinando a cabeça para ver
  function watch_over(actors, spots) {
    const tl = line(), at = gather(tl, actors, spots);
    actors.forEach((actor, i) => {
      tl.set(actor, { mood: 2 }, at).to(actor, { head: i % 2 ? 11 : -11, duration: .6, yoyo: true, repeat: 5 }, at + (i % 3) * .2);
      say(tl, actor, ["eyes", "flask", "question", "search"][i % 4], at + .4 + i * .5, 1);
      say(tl, actor, "eyes", at + 3 + i * .2, .8);
      tl.set(actor, { head: 0, mood: 0 }, at + 4.4);
    });
    return tl;
  }
  function help(actors, spots) {
    const tl = line(), at = gather(tl, actors, spots);
    say(tl, actors[0], "question", at, .8);
    tl.to(actors[0], { armR: -90, nod: 5, duration: .3 }, at + .3).to(actors[0], { armR: -50, duration: .25, yoyo: true, repeat: 5 }, at + .6);
    say(tl, actors[0], "heart", at + 1.6, 1);
    tl.to(actors[0], { armR: 0, nod: 0, duration: .3 }, at + 2.8);
    return tl;
  }
  function laugh(actors, spots) {
    const tl = line(), at = gather(tl, actors, spots);
    tl.set(actors[0], { mood: 1 }, at).to(actors[0], { armR: -95, duration: .15 }, at);
    say(tl, actors[0], "smile", at, 1.8);
    for (let k = 0; k < 3; k++) jump(tl, actors[0], 9, at + .2 + k * .65);
    tl.set(actors[0], { armR: 0, mood: 0 }, at + 2.4);
    return tl;
  }
  // vai até o interruptor ao lado da porta e acende
  function switch_on(actor, spot) {
    const tl = line();
    say(tl, actor, "angry", 0, .8);
    const trip = line(), at = gather(trip, [actor], [spot]);
    tl.add(trip.paused(false), .8);
    tl.to(actor, { armR: -120, duration: .25 }, at + .9).to(actor, { armR: 0, duration: .25 }, at + 1.3);
    say(tl, actor, "bulb", at + 1.2, .8);
    return tl;
  }
  // parado há muito tempo: cochila no chão
  function doze(actor) {
    const tl = line();
    tl.set(actor, { sit: 1, eyes: 0, back: 0, mood: 4, moving: 0 }, 0).to(actor, { head: 9, nod: 5, duration: .8 }, 0).to(actor, { nod: 8, duration: 1, yoyo: true, repeat: 7, ease: "sine.inOut" }, .8);
    particles(actor, tl, .6, actor.gx + .2, actor.gy - .6, 74, ["z", "Z", "z", "Z", "z", "Z"], "#d6caff");
    return tl;
  }
  function wake(actor) {
    const tl = line();
    tl.set(actor, { eyes: 1, head: 0, nod: 0, sit: 0, mood: 2 }, 0).set(actor, { armL: 150, armR: -150 }, 0);
    say(tl, actor, "alert", 0, .7);
    jump(tl, actor, 30, 0);
    tl.set(actor, { armL: 0, armR: 0, mood: 0 }, ">.2");
    return tl;
  }
  function yawn(actor) {
    const tl = line();
    tl.set(actor, { eyes: 0, back: 0, mood: 2 }, 0).to(actor, { armL: 160, armR: -160, head: 7, duration: .5 }, 0);
    say(tl, actor, "sleep", .2, 1);
    tl.to(actor, { armL: 0, armR: 0, head: 0, duration: .4 }, 1.4).set(actor, { eyes: 1, mood: 0 }, 1.8);
    return tl;
  }
  // abaixa ao lado do bichinho e faz carinho
  function pat(actor, spot) {
    const tl = line(), at = gather(tl, [actor], [spot]);
    tl.set(actor, { sit: 1, mood: 1 }, at).to(actor, { armR: -70, duration: .2 }, at).to(actor, { armR: -40, duration: .2, yoyo: true, repeat: 7 }, at + .2);
    say(tl, actor, "heart", at + .4, 1);
    tl.set(actor, { sit: 0, armR: 0, mood: 0 }, at + 2);
    return tl;
  }
  // todos em volta do centro: um fala por vez e no fim comemoram
  function meeting(room, actors, spots, center) {
    const tl = line(), arrived = gather(tl, actors, spots);
    const [x, y] = iso(center[0], center[1], 2);
    const ring = el("ellipse", { class: "meet", cx: x, cy: y, rx: 100, ry: 50, fill: "#ffd36e22", stroke: "#ffd36e", "stroke-width": 3, "stroke-dasharray": "14 10", opacity: 0, "pointer-events": "none" }, room.air);
    tl.to(ring, { opacity: .9, duration: .3 }, arrived).to(ring, { rotation: 40, transformOrigin: "50% 50%", duration: 4, ease: "none" }, arrived);
    ["bulb", "question", "map", "check"].forEach((glyph, i) => {
      const speaker = actors[i % actors.length];
      say(tl, speaker, glyph, arrived + .2 + i * .8, .45);
      tl.to(speaker, { armR: -100, duration: .18, yoyo: true, repeat: 1 }, arrived + .2 + i * .8);
      actors.filter((other) => other !== speaker).forEach((other) => tl.to(other, { nod: 3, duration: .12, yoyo: true, repeat: 1 }, arrived + .5 + i * .8));
    });
    actors.forEach((actor, i) => cheer(tl, actor, arrived + 3.5 + i * .05));
    tl.to(ring, { opacity: 0, duration: .3 }, arrived + 4.3);
    return tl;
  }
  // piscadas, para ninguém parecer parado
  function blink(actors, seconds = 18) {
    const tl = line();
    actors.forEach((actor, i) => {
      tl.fromTo(actor, { breath: 0 }, { breath: 1, duration: 1.1 + (i % 3) * .2, yoyo: true, repeat: Math.floor(seconds / 1.4), ease: "sine.inOut" }, (i % 4) * .2);
      for (let at = .8 + (i % 5) * .4; at < seconds; at += 2.6 + (i % 3) * .5) tl.set(actor, { blink: 1 }, at).set(actor, { blink: 0 }, at + .12);
    });
    return tl;
  }

  /* ---------- pingue-pongue de verdade ---------- */
  // Os dois no lugar: a bola vai e volta, quica na mesa, e no fim de cada ponto um deles deixa
  // passar.
  // "seats" são os lugares combinados (os dois ainda podem estar a caminho), "servers" a ordem
  // dos pontos (quem saca leva) e "score" o placar do andar, mostrado no fim
  function rally(a, b, { seats, servers = [0, 1], score } = {}) {
    const tl = line(), LEG = .55, SHOTS = 5;
    const where = new Map([[a, seats?.[0] ?? [a.gx, a.gy]], [b, seats?.[1] ?? [b.gx, b.gy]]]);
    const across = (from, to, k, z) => { const [x0, y0] = where.get(from), [x1, y1] = where.get(to); return iso(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z); };
    const ball = el("circle", { class: "pong", r: 5, fill: "#fff4ea", stroke: "#1c1426", "stroke-width": 1.5, opacity: 0 }, a.floor.air);
    for (const player of [a, b]) {
      tl.set(player, { armR: -60, armL: 0, head: 0, nod: 0, mood: 1, squash: 0 }, 0);
      hold(tl, player, "paddle", true, 0);
    }
    tl.set(a, { face: 1, back: 0 }, 0).set(b, { face: -1, back: 0 }, 0);
    let at = .5;
    for (const [server, other] of servers.map((side) => (side ? [b, a] : [a, b]))) {
      const [sx, sy] = across(server, other, .14, 50);
      for (const player of [server, other]) hold(tl, player, "paddle", true, at);
      // quica a bola na mão antes de sacar
      tl.set([server, other], { mood: 1 }, at).set(ball, { opacity: 1, x: sx, y: sy }, at)
        .to(ball, { keyframes: [{ y: sy - 26, duration: .22, ease: "power1.out" }, { y: sy, duration: .22, ease: "power1.in" }] }, at);
      at += .6;
      for (let shot = 0; shot < SHOTS; shot++, at += LEG) {
        const [from, to] = shot % 2 ? [other, server] : [server, other];
        const missed = shot === SHOTS - 1;
        const [x0, y0] = across(from, to, .14, 46), [bx, by] = across(from, to, .66, 31), [x1, y1] = missed ? across(from, to, 1.3, 2) : across(from, to, .86, 46);
        tl.to(from, { armR: -130, duration: .1, yoyo: true, repeat: 1 }, at - .08).set(from, { squash: 1 }, at - .08).set(from, { squash: 0 }, at + .06)
          .fromTo(ball, { x: x0, y: y0 }, { x: bx, duration: LEG * .6, ease: "none" }, at)
          .to(ball, { keyframes: [{ y: Math.min(y0, by) - 30, duration: LEG * .3, ease: "power1.out" }, { y: by, duration: LEG * .3, ease: "power1.in" }] }, at)
          .to(ball, { x: x1, duration: LEG * .4, ease: "none" }, at + LEG * .6)
          .to(ball, { y: missed ? y1 - 40 : y1, duration: LEG * .4, ease: "power1.out" }, at + LEG * .6);
        if (!missed) continue;
        // passou: a raquete chega tarde, a bola cai e quica no chão
        tl.to(to, { armR: -140, head: 10 * (to === a ? -1 : 1), duration: .16 }, at + LEG * .9)
          .to(ball, { y: y1, duration: .2, ease: "power1.in" }, at + LEG)
          .to(ball, { keyframes: [{ y: y1 - 16, duration: .16, ease: "power1.out" }, { y: y1, duration: .16, ease: "power1.in" }] }, at + LEG + .2)
          .to(ball, { opacity: 0, duration: .2 }, at + LEG + .7)
          .set(to, { armR: -20, nod: 5, mood: 0 }, at + LEG + .35);
        say(tl, to, "angry", at + LEG + .35, .7);
        say(tl, from, "party", at + LEG + .1, .7);
        jump(tl, from, 20, at + LEG + .1);
        tl.set(to, { armR: -60, nod: 0, head: 0 }, at + LEG + 1.5);
      }
      at += 1.7;
    }
    if (score) {
      const [x, y] = across(a, b, .5, 110);
      const board = el("text", { class: "pong", x, y, "text-anchor": "middle", "font-size": 22, "font-weight": 900, "font-family": "ui-monospace, monospace", fill: "#fff4ea", stroke: "#1c1426", "stroke-width": 4, "paint-order": "stroke", opacity: 0 }, a.floor.air);
      board.textContent = score;
      tl.set(board, { opacity: 1 }, at - 1.2).set(board, { opacity: 0 }, at);
    }
    for (const player of [a, b]) { hold(tl, player, "paddle", false, at); tl.set(player, { armR: 0, head: 0, nod: 0, mood: 0 }, at); }
    tl.set({}, {}, at + .1);
    return tl;
  }

  // jogando no gabinete, enquanto a partida durar: as mãos nos botões e o corpo torcendo junto
  function gaming(actor, spot) {
    const tl = gsap().timeline({ repeat: -1 });
    tl.set(actor, { face: spot.face, back: 1, mood: 0, armL: -65, armR: -65 }, 0)
      .to(actor, { armR: -48, duration: .09, yoyo: true, repeat: 13 }, .05)
      .to(actor, { head: 8, duration: .22, yoyo: true, repeat: 1 }, .2)
      .to(actor, { armL: -80, duration: .12, yoyo: true, repeat: 5 }, .7)
      .to(actor, { head: -8, duration: .22, yoyo: true, repeat: 1 }, 1.2)
      .to(actor, { squash: .6, duration: .07, yoyo: true, repeat: 1 }, 1.75)
      .to(actor, { armR: -48, duration: .08, yoyo: true, repeat: 9 }, 1.9);
    say(tl, actor, "star", 2.6);
    tl.to({}, { duration: .4 }, 3.9);
    return tl;
  }

  return { path, walk, say, jump, cheer, particles, acts, perform, rally, gaming, enter, leave, ambient, doors, DOOR, packet, delegate, handoff, talk, pair, report, meeting, point_at, clap, watch_over, help, laugh, switch_on, doze, wake, yawn, pat, blink, point };
})();

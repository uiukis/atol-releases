// O que cada um faz quando o andar sai do chão. Quem estava tomando café perde o café, quem
// jogava pingue-pongue se agarra na mesa, quem digitava segura o teclado. Cada atuação tem
// começo (o susto), meio (no ar), pouso e o depois (a reação), e devolve o boneco como estava.
// Tudo timeline pausada, sem relógio nem sorteio: quem chama escolhe o "variant".
window.AtolVoo = (() => {
  const { el, iso } = window.AtolWorld;
  const gsap = () => window.gsap;
  const INK = "#1c1426", CREAM = "#fbf7f0", COFFEE = "#7a4a2b", MILK = "#c99a6b";
  const SIZE = 1.36;
  const POSE = ["gx", "gy", "lift", "perch", "sit", "back", "face", "armL", "armR", "head", "nod", "hop", "squash", "eyes", "moving", "stride", "mood", "lie", "reach", "rx", "ry", "reachL", "lx", "ly", "tip", "px", "py"];

  // o som de cada instante: quem toca ao vivo diz como ele soa (api.sound); filme e passeio ficam quietos
  const api = {};
  const cue = (tl, name, ...times) => { for (const time of times) tl.call(() => api.sound?.(name), null, time); };

  /* ---------- o que ele estava fazendo ---------- */
  const SPOTS = { type: "mesa", arcade: "fliperama", pingpong: "pingpong", coffee: "cafe", sofa: "sofa", read: "papel", mail: "papel", inspect: "papel", draw: "papel", watch: "aquario", tinker: "planta" };
  // "actor.act" é dito por quem monta a cena; sem isso, vale o que se vê: a mão e o lugar
  function doing(actor) {
    if (actor.act) return SPOTS[actor.act] ?? "solto";
    const holds = (name) => actor.holding[name]?.getAttribute("opacity") === "1";
    if (holds("cup") || holds("can")) return "cafe";
    if (holds("paddle")) return "pingpong";
    if (holds("book") || holds("paper") || holds("phone")) return "papel";
    const spot = actor.floor.spec.spots.find((entry) => Math.hypot(entry.at[0] - actor.gx, entry.at[1] - actor.gy) < .7);
    if (actor.sit > .5) return spot?.act === "type" ? "mesa" : "sofa";
    const found = spot && SPOTS[spot.act];
    return found && found !== "mesa" && found !== "sofa" ? found : "solto";
  }
  // a pose de quem está na atividade, para quem monta a cena do zero (o site)
  const BASE = {
    mesa: { sit: 1, back: 1, face: 1, armL: -62, armR: -62 }, sofa: { sit: 1, back: 0 }, pingpong: { back: 0, armR: -60 },
    fliperama: { back: 1, armL: -75, armR: -75 }, cafe: { back: 0, armR: -80 }, papel: { back: 0, armR: -80, nod: 3 },
    planta: { back: 0, armR: -80 }, aquario: { back: 0 }, lanche: { back: 0 }, solto: {},
  };
  const KIT = { cafe: "cup", pingpong: "paddle", papel: "paper" };

  /* ---------- coisas em pixel ---------- */
  const ART = {
    cup: [[-9, -9, 18, 18, INK], [-6, -6, 12, 12, CREAM], [-6, -6, 12, 4, COFFEE], [9, -5, 6, 10, INK], [9, -2, 3, 4, CREAM]],
    can: [[-6, -10, 12, 20, INK], [-3, -7, 6, 14, "#86c8ff"], [-3, -2, 6, 4, CREAM]],
    paddle: [[-9, -15, 18, 18, INK], [-6, -12, 12, 12, "#e8554d"], [-3, 3, 6, 12, INK], [-1, 3, 2, 9, "#b98d5e"]],
    keyboard: [[-21, -6, 42, 14, INK], [-18, -3, 36, 8, "#c3cae8"], [-15, -2, 4, 3, INK], [-7, -2, 4, 3, INK], [1, -2, 4, 3, INK], [9, -2, 4, 3, INK], [-11, 2, 20, 2, INK]],
    key: [[-3, -3, 7, 7, INK], [-1, -1, 3, 3, "#c3cae8"]],
    coin: [[-4, -4, 9, 9, INK], [-2, -2, 5, 5, "#ffd36e"]],
    mouse: [[-6, -8, 12, 15, INK], [-3, -5, 6, 9, CREAM], [-1, -5, 2, 4, INK]],
    paper: [[-9, -11, 18, 22, INK], [-6, -8, 12, 16, CREAM], [-3, -5, 6, 2, "#8d7484"], [-3, -1, 6, 2, "#8d7484"], [-3, 3, 4, 2, "#8d7484"]],
    cushion: [[-16, -10, 32, 20, INK], [-13, -7, 26, 14, "#ff8fa3"], [-3, -2, 6, 4, "#c9566e"]],
    ball: [[-5, -5, 10, 10, INK], [-3, -3, 6, 6, CREAM]],
    fish: [[-9, -6, 15, 12, INK], [-6, -3, 9, 6, "#ffb27a"], [6, -9, 6, 18, INK], [6, -4, 3, 8, "#ffb27a"], [-4, -2, 3, 3, INK]],
    leaf: [[-8, -5, 16, 10, INK], [-5, -2, 10, 4, "#6fd08c"]],
    drop: [[-3, -4, 7, 9, INK], [-1, -2, 3, 5, COFFEE]],
    water: [[-3, -4, 7, 9, INK], [-1, -2, 3, 5, "#86c8ff"]],
    // o café fora da xícara, uma poça que treme no ar
    blob: [[-10, -5, 20, 11, INK], [-6, -9, 12, 19, INK], [-7, -3, 14, 7, COFFEE], [-4, -7, 8, 14, COFFEE], [-3, -4, 4, 4, MILK]],
    // o que escorre na cabeça de quem levou o banho
    stain: [[-15, -3, 30, 7, COFFEE], [-12, -7, 20, 4, COFFEE], [-15, 4, 6, 9, COFFEE], [-3, 4, 5, 5, COFFEE], [9, 4, 6, 12, COFFEE], [-8, -5, 6, 3, MILK]],
  };

  // o palco de uma atuação: onde ele está, para onde olha, e as peças que ela cria
  function stage(tl, actor, pose, nodes) {
    const room = actor.floor;
    const [x, floorY] = iso(pose.gx, pose.gy), y = floorY - (pose.lift || 0);
    const side = pose.face < 0 ? -1 : 1;
    // um ponto nas medidas do boneco (x para a frente dele) vira um ponto da sala; "up" sobe junto com o voo
    const at = (lx, ly, up = 0) => [x + side * lx * SIZE, y + ly * SIZE - up];
    function prop(name, from, scale = 1) {
      const outer = el("g", { class: "voo-fx", "shape-rendering": "crispEdges", "pointer-events": "none", opacity: 0, "data-layout-ignore": "" }, room.air);
      const flip = el("g", { transform: `scale(${side * scale} ${scale})` }, outer), inner = el("g", {}, flip);
      for (const [px, py, width, height, fill] of ART[name]) el("rect", { x: px, y: py, width, height, fill }, inner);
      nodes.push(outer);
      // o centro de giro é fixado uma vez só, com a peça parada: repetido num tween, o GSAP soma um desvio
      gsap().set(inner, { svgOrigin: "0 0" });
      tl.set(outer, { x: from[0], y: from[1] }, 0);
      return { outer, inner };
    }
    const show = (thing, time) => tl.set(thing.outer, { opacity: 1 }, time);
    const hide = (thing, time, duration = .12) => tl.to(thing.outer, { opacity: 0, duration }, time);
    // vai até um ponto fazendo arco; "spin" são os graus girados no caminho
    function arc(thing, to, time, duration, { lift = 30, spin = 0 } = {}) {
      tl.to(thing.outer, { x: to[0], duration, ease: "none" }, time)
        .to(thing.outer, { y: to[1], duration, ease: "power1.in" }, time);
      if (lift) tl.to(thing.inner, { y: -lift, duration: duration / 2, ease: "power2.out", yoyo: true, repeat: 1 }, time);
      if (spin) tl.to(thing.inner, { rotation: `+=${spin}`, duration, ease: "none" }, time);
    }
    // sobe e fica boiando, girando devagar
    function hover(thing, to, time, until, spin = 90) {
      tl.to(thing.outer, { x: to[0], y: to[1], duration: .34, ease: "back.out(1.6)" }, time)
        .to(thing.outer, { y: to[1] - 12, duration: Math.max(.1, until - time - .34), ease: "sine.inOut" }, time + .34)
        .to(thing.inner, { rotation: spin, duration: Math.max(.2, until - time), ease: "none" }, time);
    }
    function say(glyph, time, stay = .6) {
      tl.set(actor.icon, { glyph }, time)
        .fromTo(actor.bubble, { opacity: 0, scale: .3, svgOrigin: "0 -90" }, { opacity: 1, scale: 1, duration: .2, ease: "back.out(2.6)", immediateRender: false }, time + .001)
        .to(actor.bubble, { opacity: 0, duration: .16 }, time + .2 + stay);
    }
    // estica um braço (ou os dois) até um ponto, saindo de onde ele descansa
    function reach(time, { right, left }, duration = .18) {
      if (right) tl.set(actor, { reach: 1, rx: 15, ry: -18 }, time).to(actor, { rx: right[0], ry: right[1], duration, ease: "back.out(2)" }, time + .001);
      if (left) tl.set(actor, { reachL: 1, lx: -15, ly: -18 }, time).to(actor, { lx: left[0], ly: left[1], duration, ease: "back.out(2)" }, time + .001);
    }
    const letGo = (time) => tl.set(actor, { reach: 0, reachL: 0 }, time);
    // pernas pedalando no vazio
    function kick(time, until) {
      tl.set(actor, { moving: 1, stride: 0 }, time).to(actor, { stride: (until - time) * 11, duration: Math.max(.05, until - time), ease: "none" }, time + .001).set(actor, { moving: 0 }, until);
    }
    // agarrado em "grip", o corpo gira em volta da mão e as pernas voam
    function cling(time, until, grip, angle) {
      tl.set(actor, { px: grip[0], py: grip[1] }, time)
        .to(actor, { tip: angle, duration: .32, ease: "back.out(1.7)" }, time);
      const each = .17, beats = Math.max(1, Math.floor((until - time - .32) / each));
      for (let i = 0; i < beats; i++) tl.to(actor, { tip: angle * (i % 2 ? 1.15 : .68), duration: each, ease: "sine.inOut" }, time + .32 + i * each);
      kick(time + .1, until);
      tl.to(actor, { tip: 0, duration: .24, ease: "power3.in" }, until);
    }
    // o baque: achata, e volta
    const sfx = (name, ...times) => cue(tl, name, ...times);
    const thud = (time) => { sfx("land", time); return tl.set(actor, { squash: 1 }, time).set(actor, { squash: 0 }, time + .13); };
    const shakeHead = (time, times = 5) => { for (let i = 0; i < times; i++) tl.set(actor, { head: i % 2 ? 12 : -12 }, time + i * .08); tl.set(actor, { head: 0 }, time + times * .08); };
    // a mão vai e volta na cabeça: limpando o café, esfregando o galo. Devolve quando acaba
    function rub(time, times = 4) {
      reach(time, { right: [9, -50] }, .16);
      for (let i = 0; i < times; i++) tl.to(actor, { rx: i % 2 ? 10 : -7, ry: i % 2 ? -48 : -53, duration: .13, ease: "sine.inOut" }, time + .18 + i * .13);
      letGo(time + .2 + times * .13);
      return time + .2 + times * .13;
    }
    return { actor, at, prop, show, hide, arc, hover, say, reach, letGo, cling, kick, thud, shakeHead, rub, side, sfx };
  }

  /* ---------- as atuações ---------- */
  // "o" traz o relógio do voo: rise (subiu), fall (começa a cair), touch (encostou), high, variant
  const ACTS = {
    // o café sai voando: ou cai todo na cabeça, ou volta inteiro para a xícara
    cafe(tl, s, o) {
      const { actor, at } = s, spill = o.variant % 2 === 0;
      const hand = at(17, -24), cup = s.prop("cup", hand), blob = s.prop("blob", hand);
      s.show(cup, .001);
      s.sfx("clink", .06);
      tl.set(actor, { eyes: 1, mood: 2 }, .001);
      // a xícara escapa primeiro; o café demora um tempinho e sai atrás
      s.hover(cup, at(34, -54, o.high), .06, o.fall - .24, 210);
      s.show(blob, .2);
      tl.set(blob.outer, { x: hand[0] + s.side * 8, y: hand[1] - o.high * .8 }, .19);
      s.hover(blob, at(-34, -76, o.high), .2, o.fall, -40);
      tl.fromTo(blob.inner, { scaleX: 1, scaleY: 1 }, { scaleX: 1.35, scaleY: .7, duration: .14, yoyo: true, repeat: 5, immediateRender: false }, .24);
      for (let i = 0; i < 3; i++) {
        const drop = s.prop("drop", at(14 + i * 9, -50, o.high * .9));
        s.show(drop, .26 + i * .07);
        s.hover(drop, at(-20 + i * 26, -70 - i * 9, o.high), .27 + i * .07, o.fall, i * 90);
        s.arc(drop, at(-30 + i * 34, 2), o.fall + i * .04, .34, { lift: 0 });
        s.hide(drop, o.touch + .5 + i * .05);
      }
      // no ar: tenta alcançar, um braço de cada vez, pedalando
      s.say("surprised", .14, .4);
      s.reach(.26, { right: [26, -52] });
      s.reach(.38, { left: [8, -60] });
      s.kick(.2, o.fall);
      for (let t = .58, i = 0; t < o.fall - .4; t += .16, i++) tl.to(actor, { rx: i % 2 ? 28 : 20, ry: i % 2 ? -56 : -44, lx: i % 2 ? 2 : 14, ly: i % 2 ? -52 : -64, duration: .15 }, t);
      if (spill) {
        // aterrissa primeiro; um instante depois, o café lembra da gravidade
        s.letGo(o.touch);
        s.thud(o.touch);
        tl.set(actor, { armL: 0, armR: 0, mood: 0, nod: -5 }, o.touch + .02);
        s.arc(blob, at(0, -54), o.touch + .16, .28, { lift: 0 });
        const splash = o.touch + .44;
        s.hide(blob, splash, .02);
        s.sfx("splash", splash);
        s.sfx("bonk", splash + .3);
        s.sfx("clink", splash + .66);
        s.sfx("rustle", splash + 1.4);
        const stain = s.prop("stain", at(0, -53), 1.15);
        s.show(stain, splash);
        tl.fromTo(stain.inner, { scaleY: .3, y: -4 }, { scaleY: 1, y: 0, duration: .2, ease: "back.out(2)", immediateRender: false }, splash)
          .to(stain.inner, { scaleY: 1.5, y: 7, duration: 1.1, ease: "power1.in" }, splash + .25);
        for (let i = 0; i < 6; i++) {
          const bit = s.prop("drop", at(0, -54), .8);
          s.show(bit, splash);
          s.arc(bit, at((i - 2.5) * 13, 2), splash, .38, { lift: 18 + (i % 3) * 8 });
          s.hide(bit, splash + .46);
        }
        tl.set(actor, { squash: 1, eyes: 0, nod: 5, mood: 3 }, splash).set(actor, { squash: 0 }, splash + .14);
        // a xícara vem por último: bate na cabeça e rola
        s.arc(cup, at(0, -62), splash + .04, .26, { lift: 0 });
        tl.set(actor, { squash: 1 }, splash + .3).set(actor, { squash: 0 }, splash + .42);
        s.arc(cup, at(30, 0), splash + .31, .36, { lift: 26, spin: 240 });
        s.say("angry", splash + .55, 1.1);
        s.shakeHead(splash + .6, 6);
        for (let i = 0; i < 4; i++) {
          const bit = s.prop("drop", at(0, -50), .7);
          s.show(bit, splash + .62 + i * .08);
          s.arc(bit, at(i % 2 ? 30 : -30, -18 + i * 6), splash + .63 + i * .08, .3, { lift: 12 });
          s.hide(bit, splash + .94 + i * .08);
        }
        tl.set(actor, { eyes: 1 }, splash + 1.15);
        const clean = s.rub(splash + 1.2, 5);
        s.hide(stain, clean - .3, .3);
        s.hide(cup, clean + .1);
        return clean + .35;
      }
      // se salva: agarra a xícara no ar e apara o café antes de ele chegar no chão
      s.arc(cup, at(24, -40, o.high), o.fall - .22, .2, { lift: 0 });
      tl.to(cup.inner, { rotation: 0, duration: .18 }, o.fall - .22).to(actor, { rx: 24, ry: -40, duration: .2 }, o.fall - .22);
      s.arc(cup, at(24, -40), o.fall, o.touch - o.fall, { lift: 0 });
      s.thud(o.touch);
      tl.to(actor, { lx: -4, ly: -34, duration: .2 }, o.touch);
      s.arc(blob, at(24, -46), o.touch + .06, .34, { lift: 26 });
      s.hide(blob, o.touch + .4, .02);
      s.sfx("clink", o.fall - .02);
      s.sfx("splash", o.touch + .4);
      s.sfx("gulp", o.touch + 1.34);
      tl.fromTo(cup.inner, { scale: 1 }, { scale: 1.35, duration: .1, yoyo: true, repeat: 1, immediateRender: false }, o.touch + .4);
      s.letGo(o.touch + .65);
      tl.set(actor, { armR: -80, mood: 2, eyes: 0 }, o.touch + .66);
      // ufa, e um gole
      s.say("check", o.touch + .75, .5);
      tl.set(actor, { eyes: 1, mood: 1 }, o.touch + 1.05).to(actor, { armR: -125, head: -8, duration: .24 }, o.touch + 1.1)
        .to(cup.outer, { x: at(10, -42)[0], y: at(10, -42)[1], duration: .24 }, o.touch + 1.1)
        .to(actor, { armR: -80, head: 0, duration: .22 }, o.touch + 1.6).to(cup.outer, { x: at(24, -34)[0], y: at(24, -34)[1], duration: .22 }, o.touch + 1.6);
      s.hide(cup, o.touch + 1.85);
      return o.touch + 1.9;
    },
    // os dois se agarram na mesa; a bolinha fica no meio e cobra depois
    pingpong(tl, s, o) {
      const { actor, at } = s, server = s.side > 0;
      const grip = [24, -20], paddle = s.prop("paddle", at(18, -26));
      s.show(paddle, .001);
      tl.set(actor, { back: 0, mood: 2, armL: 0, armR: 0 }, .001);
      s.hover(paddle, at(server ? -16 : -26, -82, o.high), .05, o.fall, server ? 540 : -420);
      s.say("surprised", .08, .32);
      s.reach(.14, { right: [grip[0] + 2, grip[1] - 3], left: [grip[0] - 5, grip[1] + 3] }, .16);
      s.cling(.24, o.fall, grip, 36);
      tl.set(actor, { eyes: 0, mood: 3 }, .62).set(actor, { eyes: 1, mood: 2 }, .8);
      s.thud(o.touch);
      // cai de queixo na mesa antes de soltar
      tl.set(actor, { nod: 6, eyes: 0 }, o.touch).set(actor, { nod: 0, eyes: 1 }, o.touch + .3);
      s.letGo(o.touch + .32);
      s.arc(paddle, at(18, -26), o.touch - .02, .42, { lift: 40, spin: 360 });
      tl.set(actor, { armR: -60, mood: 0 }, o.touch + .33).set(paddle.inner, { rotation: 0 }, o.touch + .41);
      if (server) {
        const ball = s.prop("ball", at(20, -30));
        s.show(ball, .001);
        s.hover(ball, at(34, -96, o.high), .1, o.fall, 360);
        // um quique na mesa e o segundo bem na testa
        s.arc(ball, at(28, -24), o.touch, .3, { lift: 0 });
        s.arc(ball, at(2, -56), o.touch + .3, .3, { lift: 44 });
        const bonk = o.touch + .6;
        s.sfx("tap", o.touch + .3, bonk + .46);
        s.sfx("bonk", bonk);
        tl.set(actor, { squash: 1, eyes: 0, nod: 5 }, bonk).set(actor, { squash: 0 }, bonk + .13).set(actor, { eyes: 1, nod: 0, mood: 3 }, bonk + .3);
        s.arc(ball, at(46, 2), bonk + .01, .45, { lift: 38 });
        s.hide(ball, bonk + .8);
        s.say("angry", bonk + .2, .7);
        for (let i = 0; i < 3; i++) tl.to(actor, { armR: -140, duration: .1, yoyo: true, repeat: 1 }, bonk + .35 + i * .2);
        s.hide(paddle, bonk + 1.1, .02);
        return bonk + 1.12;
      }
      // o outro acha graça
      s.say("smile", o.touch + .8, .8);
      for (let i = 0; i < 6; i++) tl.set(actor, { hop: i % 2 ? 0 : 5, eyes: 0, mood: 1 }, o.touch + .85 + i * .11);
      tl.set(actor, { eyes: 1, hop: 0 }, o.touch + 1.55);
      s.hide(paddle, o.touch + 1.7, .02);
      return o.touch + 1.72;
    },
    // segura a mesa com uma mão e caça o teclado com a outra
    mesa(tl, s, o) {
      const { actor, at } = s, keys = s.prop("keyboard", at(15, -34)), mouse = s.prop("mouse", at(28, -30));
      tl.set(actor, { mood: 2 }, .001);
      s.show(keys, .08);
      s.show(mouse, .12);
      s.hover(keys, at(-26, -68, o.high), .08, o.fall - .32, -140);
      s.hover(mouse, at(40, -78, o.high), .12, o.fall, 320);
      s.say("surprised", .1, .3);
      s.reach(.16, { right: [14, -29] });
      s.cling(.26, o.fall, [14, -29], 36);
      // a mão livre alcança o teclado e puxa de volta contra o peito
      s.reach(.42, { left: [-19, -54] }, .24);
      s.arc(keys, at(-19, -54, o.high), o.fall - .32, .14, { lift: 0 });
      tl.to(keys.inner, { rotation: 0, duration: .14 }, o.fall - .32).to(actor, { lx: -3, ly: -34, duration: .17 }, o.fall - .17);
      s.arc(keys, at(-3, -34, o.high), o.fall - .17, .17, { lift: 0 });
      s.arc(keys, at(-3, -34), o.fall, o.touch - o.fall, { lift: 0 });
      s.thud(o.touch);
      s.arc(mouse, at(3, -56), o.touch + .06, .28, { lift: 0 });
      const bonk = o.touch + .35;
      tl.set(actor, { squash: 1, nod: 5, eyes: 0 }, bonk).set(actor, { squash: 0 }, bonk + .12).set(actor, { eyes: 1, nod: 0 }, bonk + .3);
      s.arc(mouse, at(28, -30), bonk + .01, .34, { lift: 22, spin: 400 });
      s.sfx("clunk", o.fall - .17);
      s.sfx("bonk", bonk);
      s.sfx("key", bonk + .55, bonk + .6, bonk + 1.26, bonk + 1.4, bonk + 1.54, bonk + 1.7, bonk + 1.79, bonk + 1.88);
      // põe o teclado no lugar; saltam três teclas, que ele apanha e encaixa
      tl.to(actor, { lx: 10, ly: -32, duration: .22 }, bonk + .3);
      s.arc(keys, at(15, -34), bonk + .3, .22, { lift: 10 });
      for (let i = 0; i < 3; i++) {
        const key = s.prop("key", at(12 + i * 4, -36));
        s.show(key, bonk + .52);
        s.arc(key, at(-28 + i * 30, -6 - (i % 2) * 8), bonk + .53, .4, { lift: 40 + i * 9, spin: 280 });
        tl.to(actor, { lx: -14 + i * 15, ly: -14, duration: .1 }, bonk + .94 + i * .14);
        s.arc(key, at(12 + i * 4, -36), bonk + 1.05 + i * .14, .2, { lift: 18 });
        s.hide(key, bonk + 1.26 + i * .14, .03);
      }
      s.say("bug", bonk + .65, .7);
      s.letGo(bonk + 1.65);
      tl.set(actor, { mood: 3 }, bonk + 1.66);
      for (let i = 0; i < 4; i++) tl.set(actor, { armR: i % 2 ? -62 : -84, armL: i % 2 ? -84 : -62 }, bonk + 1.68 + i * .09);
      s.hide(keys, bonk + 1.75);
      s.hide(mouse, bonk + 1.75);
      return bonk + 2.1;
    },
    // abraça o braço do sofá, a almofada foge, e ele tenta voltar a dormir
    sofa(tl, s, o) {
      const { actor, at } = s, pillow = s.prop("cushion", at(-16, -18));
      tl.set(actor, { eyes: 0, mood: 4 }, .001).set(actor, { eyes: 1, mood: 2 }, .18);
      s.say("alert", .18, .28);
      s.sfx("rustle", .1, o.fall - .18);
      s.show(pillow, .1);
      s.hover(pillow, at(28, -76, o.high), .1, o.fall - .32, 200);
      s.reach(.22, { right: [-18, -16] });
      s.cling(.3, o.fall, [-18, -16], -50);
      // pega a almofada no ar e se abraça nela
      s.reach(.48, { left: [22, -60] }, .22);
      s.arc(pillow, at(22, -60, o.high), o.fall - .32, .14, { lift: 0 });
      tl.to(pillow.inner, { rotation: 0, duration: .14 }, o.fall - .32).to(actor, { lx: 3, ly: -24, duration: .18 }, o.fall - .16);
      s.arc(pillow, at(3, -24, o.high), o.fall - .16, .16, { lift: 0 });
      s.arc(pillow, at(3, -24), o.fall, o.touch - o.fall, { lift: 0 });
      s.thud(o.touch);
      tl.set(actor, { sit: 1, mood: 0 }, o.touch);
      s.letGo(o.touch + .5);
      tl.set(actor, { armL: -80, armR: -80 }, o.touch + .51);
      // olha para um lado, para o outro, e volta a cochilar
      tl.set(actor, { head: -12 }, o.touch + .55).set(actor, { head: 12 }, o.touch + .9).set(actor, { head: 0, mood: 4 }, o.touch + 1.2);
      s.say("sleep", o.touch + 1.3, .6);
      tl.set(actor, { eyes: 0 }, o.touch + 1.3).to(actor, { head: 12, nod: 6, duration: .4 }, o.touch + 1.35);
      s.hide(pillow, o.touch + 2, .3);
      return o.touch + 2.35;
    },
    // não larga o manche; a partida não perdoa (ou perdoa)
    fliperama(tl, s, o) {
      const { actor, at } = s, won = o.variant % 2 === 1;
      tl.set(actor, { back: 1, mood: 3 }, .001);
      s.say("surprised", .08, .3);
      s.reach(.14, { right: [9, -38] });
      s.cling(.24, o.fall, [9, -38], 54);
      // a outra mão continua batendo no botão, mesmo voando
      s.reach(.3, { left: [-4, -40] });
      for (let t = .52; t < o.fall - .16; t += .18) tl.to(actor, { ly: -49, duration: .08, yoyo: true, repeat: 1 }, t);
      for (let i = 0; i < 5; i++) {
        const coin = s.prop("coin", at(-8, -22, o.high * .6));
        s.show(coin, .34 + i * .09);
        s.sfx("coin", .35 + i * .09);
        s.arc(coin, at(-34 - i * 9, 4 + (i % 2) * 6), .35 + i * .09, .6, { lift: 30, spin: 300 });
        s.hide(coin, 1.3 + i * .09);
      }
      s.thud(o.touch);
      s.letGo(o.touch + .28);
      tl.set(actor, { armL: -75, armR: -75 }, o.touch + .29);
      if (won) {
        s.say("trophy", o.touch + .45, .9);
        s.sfx("win", o.touch + .45);
        tl.set(actor, { back: 0, mood: 1, armL: 160, armR: -160 }, o.touch + .45);
        for (const t of [.5, .95]) tl.to(actor, { hop: 20, duration: .18, ease: "power2.out", yoyo: true, repeat: 1 }, o.touch + t);
        return o.touch + 1.6;
      }
      // perdeu: soca o botão e desanima
      s.say("angry", o.touch + .45, .9);
      s.sfx("press", o.touch + .6, o.touch + .84, o.touch + 1.08);
      for (let i = 0; i < 3; i++) tl.to(actor, { armR: -140, duration: .1 }, o.touch + .5 + i * .24).to(actor, { armR: -60, duration: .08 }, o.touch + .61 + i * .24).set(actor, { squash: 1 }, o.touch + .7 + i * .24).set(actor, { squash: 0 }, o.touch + .73 + i * .24);
      tl.set(actor, { back: 0, nod: 6, eyes: 0, armL: 0, armR: 0 }, o.touch + 1.3);
      return o.touch + 1.9;
    },
    // o aquário joga um peixe para fora; ele leva uma rabada e apara com as duas mãos
    aquario(tl, s, o) {
      const { actor, at } = s, home = at(34, -46), fish = s.prop("fish", home);
      tl.set(actor, { back: 0, mood: 2 }, .001);
      s.show(fish, .15);
      s.hover(fish, at(14, -94, o.high), .15, o.fall - .36, -50);
      tl.fromTo(fish.inner, { scaleX: 1 }, { scaleX: -1, duration: .13, yoyo: true, repeat: 7, immediateRender: false }, .3);
      for (let i = 0; i < 4; i++) {
        const drop = s.prop("water", home);
        s.show(drop, .18 + i * .05);
        s.hover(drop, at(-24 + i * 20, -66 - (i % 2) * 22, o.high), .18 + i * .05, o.fall, 180);
        s.arc(drop, at(-30 + i * 22, 2), o.fall + i * .03, .32, { lift: 0 });
        s.hide(drop, o.touch + .45);
      }
      s.say("surprised", .2, .35);
      s.sfx("splash", .18);
      s.sfx("bubble", .4);
      s.sfx("bonk", o.fall - .18);
      s.sfx("splash", o.touch + .9);
      s.kick(.2, o.fall);
      s.reach(.32, { right: [16, -56], left: [-4, -58] }, .25);
      // rabada na cara, e só então cai nas mãos
      s.arc(fish, at(3, -46, o.high), o.fall - .36, .18, { lift: 0 });
      tl.set(actor, { eyes: 0, nod: 4 }, o.fall - .18).set(actor, { eyes: 1, nod: 0 }, o.fall + .1);
      tl.to(actor, { rx: 16, ry: -32, lx: 4, ly: -32, duration: .22 }, o.fall);
      s.arc(fish, at(12, -34), o.fall - .08, o.touch - o.fall + .16, { lift: 30 });
      s.thud(o.touch);
      // devolve com cuidado
      tl.to(actor, { rx: 24, ry: -40, lx: 12, ly: -40, duration: .3 }, o.touch + .55);
      s.arc(fish, home, o.touch + .56, .34, { lift: 22 });
      s.hide(fish, o.touch + .91, .08);
      s.letGo(o.touch + 1);
      s.say("heart", o.touch + 1.05, .5);
      tl.set(actor, { mood: 1, armR: 0 }, o.touch + 1.01);
      return o.touch + 1.8;
    },
    // abraça o vaso; chove folha e ele sai com uma na cabeça
    planta(tl, s, o) {
      const { actor, at } = s, hat = s.prop("leaf", at(28, -30), 1.4);
      tl.set(actor, { back: 0, mood: 2, armR: 0 }, .001);
      s.say("surprised", .08, .3);
      s.reach(.14, { right: [23, -18], left: [14, -26] });
      s.cling(.24, o.fall, [22, -20], 58);
      for (let i = 0; i < 6; i++) {
        const leaf = s.prop("leaf", at(28, -30));
        s.show(leaf, .2 + i * .06);
        s.hover(leaf, at(-10 + (i % 3) * 22, -60 - (i % 4) * 14, o.high), .2 + i * .06, o.fall, (i % 2 ? 1 : -1) * 220);
        s.arc(leaf, at(-26 + i * 15, 4), o.fall + i * .05, .5, { lift: 0 });
        s.hide(leaf, o.touch + .85);
      }
      s.show(hat, .25);
      s.sfx("rustle", .2, .55, o.fall, o.touch + 1.2);
      s.hover(hat, at(-4, -98, o.high), .25, o.touch - .2, 160);
      s.thud(o.touch);
      s.letGo(o.touch + .3);
      s.arc(hat, at(0, -58), o.touch + .15, .55, { lift: 0 });
      tl.to(hat.inner, { rotation: 0, duration: .5 }, o.touch + .15);
      s.say("question", o.touch + .75, .4);
      s.shakeHead(o.touch + 1.2, 6);
      s.arc(hat, at(30, 4), o.touch + 1.32, .4, { lift: 24, spin: 200 });
      s.hide(hat, o.touch + 1.75);
      return o.touch + 1.9;
    },
    // abraça a máquina; ela devolve uma lata na cabeça dele
    lanche(tl, s, o) {
      const { actor, at } = s, can = s.prop("can", at(30, -26));
      tl.set(actor, { back: 0, mood: 2, armR: 0 }, .001);
      s.say("surprised", .08, .3);
      s.reach(.14, { right: [24, -38], left: [18, -22] });
      s.cling(.24, o.fall, [23, -32], 62);
      s.show(can, .4);
      s.hover(can, at(8, -98, o.high), .4, o.touch - .2, 420);
      s.thud(o.touch);
      s.letGo(o.touch + .24);
      s.arc(can, at(0, -58), o.touch + .1, .32, { lift: 0 });
      const bonk = o.touch + .43;
      s.sfx("clunk", .4);
      s.sfx("bonk", bonk);
      tl.set(actor, { squash: 1, eyes: 0, nod: 5, mood: 3 }, bonk).set(actor, { squash: 0 }, bonk + .14);
      s.arc(can, at(20, -24), bonk + .01, .42, { lift: 34, spin: 320 });
      s.say("angry", bonk + .15, .5);
      const done = s.rub(bonk + .22, 4);
      tl.set(actor, { eyes: 1, nod: 0 }, bonk + .5);
      // pelo menos o lanche veio
      tl.to(can.inner, { rotation: 0, duration: .1 }, done).set(actor, { armR: -80, mood: 1 }, done);
      s.arc(can, at(21, -26), done, .14, { lift: 0 });
      s.say("heart", done + .1, .5);
      s.sfx("chime", done + .14);
      s.hide(can, done + .95);
      return done + 1.1;
    },
    // a papelada se espalha e uma folha acaba grudada na cara
    papel(tl, s, o) {
      const { actor, at } = s, hand = at(17, -26);
      const sheets = [[34, -78], [-32, -68], [10, -102], [-18, -34]].map(([lx, ly], i) => {
        const sheet = s.prop("paper", hand);
        s.show(sheet, .05 + i * .05);
        s.hover(sheet, at(lx, ly, o.high), .05 + i * .05, i ? o.fall - .5 + i * .16 : o.touch - .05, (i % 2 ? 1 : -1) * 260);
        return sheet;
      });
      tl.set(actor, { back: 0, mood: 2, nod: 0, armR: 0 }, .001);
      s.say("surprised", .1, .3);
      s.sfx("rustle", .05, o.fall - .34, o.fall - .02, o.touch + .3, o.touch + 1.34);
      s.kick(.2, o.fall);
      // apanha uma de cada vez
      s.reach(.34, { right: [-26, -62], left: [-12, -34] });
      [[-32, -68], [10, -94], [-18, -34]].forEach(([lx, ly], k) => {
        const time = o.fall - .34 + k * .16;
        tl.to(actor, k % 2 ? { rx: lx + 14, ry: ly, duration: .13 } : { lx, ly, duration: .13 }, time - .14);
        s.arc(sheets[k + 1], at(2, -28, o.high * (1 - k * .35)), time, .15, { lift: 0 });
        s.hide(sheets[k + 1], time + .15, .03);
      });
      s.thud(o.touch);
      s.arc(sheets[0], at(0, -42), o.touch, .34, { lift: 0 });
      tl.to(sheets[0].inner, { rotation: 12, scale: 1.5, duration: .3 }, o.touch);
      s.letGo(o.touch + .3);
      // cego, se debate até achar a folha
      tl.set(actor, { eyes: 0, armL: 130, armR: -130 }, o.touch + .35);
      for (let i = 0; i < 5; i++) tl.set(actor, { armL: i % 2 ? 130 : 60, armR: i % 2 ? -60 : -130, head: i % 2 ? 9 : -9 }, o.touch + .4 + i * .13);
      s.reach(o.touch + 1.1, { right: [6, -40] });
      tl.to(actor, { rx: 24, ry: -24, duration: .2 }, o.touch + 1.34);
      s.arc(sheets[0], at(24, -24), o.touch + 1.34, .2, { lift: 0 });
      tl.set(actor, { eyes: 1, head: 0, armL: 0, armR: 0, mood: 0 }, o.touch + 1.34);
      s.say("note", o.touch + 1.6, .4);
      s.letGo(o.touch + 2);
      s.hide(sheets[0], o.touch + 2);
      return o.touch + 2.2;
    },
    // sem nada em que se segurar: nada no ar e cai sentado (ou de pé, todo orgulhoso)
    solto(tl, s, o) {
      const { actor } = s, proud = o.variant % 3 === 2;
      tl.set(actor, { back: 0, mood: 2, lie: 0, sit: 0 }, .001);
      s.say("surprised", .1, .4);
      s.kick(.16, o.fall - .46);
      for (let t = .12, i = 0; t < o.fall - .62; t += .17, i++) tl.to(actor, { armL: i % 2 ? 165 : 45, armR: i % 2 ? -45 : -165, head: i % 2 ? 12 : -12, duration: .16, ease: "sine.inOut" }, t);
      // estica o braço para o chão que fugiu
      s.reach(o.fall - .45, { right: [20, -9] }, .2);
      s.letGo(o.fall - .08);
      tl.set(actor, { px: 0, py: -22, head: 0 }, o.fall - .45).to(actor, { tip: proud ? 0 : -24, duration: .3 }, o.fall - .08);
      s.thud(o.touch);
      if (proud) {
        tl.set(actor, { armL: 150, armR: -150, mood: 1 }, o.touch + .14);
        s.say("thumb", o.touch + .3, .8);
        s.sfx("chime", o.touch + .3);
        tl.set(actor, { armL: 0, armR: 0 }, o.touch + 1.2);
        return o.touch + 1.4;
      }
      // cai sentado, vê estrelas, esfrega a cabeça e levanta
      tl.set(actor, { tip: 0, sit: 1, armL: 20, armR: -20, eyes: 0, nod: 5, mood: 3 }, o.touch);
      for (let i = 0; i < 6; i++) tl.set(actor, { head: i % 2 ? 10 : -10 }, o.touch + .12 + i * .1);
      s.say("star", o.touch + .2, .6);
      s.sfx("bonk", o.touch);
      s.sfx("bloom", o.touch + .24);
      tl.set(actor, { eyes: 1, head: 0, nod: 0 }, o.touch + .75);
      const done = s.rub(o.touch + .8, 4);
      tl.set(actor, { squash: 1, sit: 0 }, done).set(actor, { squash: 0, mood: 0 }, done + .16);
      tl.to(actor, { hop: 10, duration: .14, yoyo: true, repeat: 1 }, done + .18);
      return done + .55;
    },
  };

  // O bicho: se assusta, gira no ar, cai de pé e se sacode.
  function pet(rider, o) {
    const tl = gsap().timeline({ paused: true, defaults: { immediateRender: false } });
    const turns = o.variant % 2 ? 1 : -1;
    cue(tl, "squeak", .05);
    cue(tl, "rustle", o.touch + .36);
    tl.set(rider, { tilt: 0 }, 0).to(rider, { tilt: turns * 180, duration: Math.max(.2, o.rise), ease: "power2.out" }, .01)
      .to(rider, { tilt: turns * 340, duration: Math.max(.1, o.fall - o.rise - .01), ease: "sine.inOut" }, o.rise + .02)
      .to(rider, { tilt: turns * 360, duration: Math.max(.1, o.touch - o.fall - .02), ease: "power2.in" }, o.fall + .02)
      .set(rider, { tilt: 0, squash: 1 }, o.touch + .02).set(rider, { squash: 0 }, o.touch + .16);
    for (let i = 0; i < 8; i++) tl.set(rider, { tilt: i % 2 ? 11 : -11 }, o.touch + .36 + i * .07);
    tl.set(rider, { tilt: 0 }, o.touch + .95);
    return { name: "bicho", timeline: tl, stop() { tl.kill(); Object.assign(rider, { tilt: 0, squash: 0 }); } };
  }

  // Uma atuação pronta para tocar. "o": { rise, fall, touch, high, variant, act }.
  // Devolve a timeline e o "stop", que tira as peças e devolve o boneco como estava.
  function act(actor, o) {
    if (actor.pet) return pet(actor, o);
    const name = o.act ?? doing(actor);
    // quem monta a cena do zero diz a atividade e o lugar: a pose e o que vai na mão saem daí
    const posed = actor.act ? { ...BASE[name], face: actor.spot.face ?? 1, gx: actor.spot.at[0], gy: actor.spot.at[1] - (name === "sofa" ? actor.spot.seat ?? 0 : 0) } : {};
    if (actor.act === "pingpong") posed.back = 0;
    const before = { ...Object.fromEntries(POSE.map((key) => [key, actor[key]])), ...posed };
    const held = Object.entries(actor.holding).map(([key, prop]) => [prop, actor.act ? (key === KIT[name] ? "1" : "0") : prop.getAttribute("opacity") ?? "0"]);
    const tl = gsap().timeline({ paused: true, defaults: { ease: "power2.inOut", immediateRender: false } });
    const nodes = [];
    // o ponto de partida fica escrito na timeline, para poder voltar no tempo
    tl.set(actor, { ...before, tip: 0, reach: 0, reachL: 0 }, 0);
    for (const [prop, opacity] of held) tl.set(prop, { attr: { opacity } }, 0).set(prop, { attr: { opacity: 0 } }, .002);
    const end = ACTS[name](tl, stage(tl, actor, before, nodes), o);
    tl.set(actor, before, end);
    for (const [prop, opacity] of held) tl.set(prop, { attr: { opacity } }, end);
    tl.set(actor.bubble, { opacity: 0 }, end);
    for (const node of nodes) tl.set(node, { opacity: 0 }, end);
    return {
      name, timeline: tl,
      stop() {
        tl.kill();
        for (const node of nodes) node.remove();
        Object.assign(actor, before, { tip: 0, reach: 0, reachL: 0 });
        for (const [prop, opacity] of held) prop.setAttribute("opacity", opacity);
        gsap().set(actor.bubble, { opacity: 0 });
      },
    };
  }
  // some com as peças que sobraram de voos anteriores
  const clear = (room) => { for (const node of room.node.querySelectorAll(".voo-fx")) node.remove(); };

  return Object.assign(api, { act, doing, clear });
})();

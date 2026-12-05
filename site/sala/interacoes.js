// Usar as coisas: o boneco mexe nas coisas de verdade. A mão vai até o botão, o objeto responde,
// o que sai dele passa para a mão e é usado. Tudo timeline pausada, sem relógio nem sorteio.
window.AtolSalto = (() => {
  const { AtolWorld: world, AtolActors: actors, AtolLife: life, AtolVida: vida, AtolIcons: icons } = window;
  const { el, iso } = world;
  const gsap = () => window.gsap;
  const line = (options) => gsap().timeline({ paused: true, defaults: { immediateRender: false, ease: "power2.inOut" }, ...options });
  const INK = "#1c1426", SIZE = actors.SIZE;
  const spread = (i, n) => ((i * 7 + 3) % n) / n - .5;
  // o som de cada instante: quem toca ao vivo diz como ele soa (api.sound); o filme fica quieto
  const api = { sound: null };
  const sfx = (tl, name, ...times) => { for (const at of times) tl.call(() => api.sound?.(name), null, at); };

  /* ---------- peças ---------- */
  // "salto-fx" marca o que uma cena cria, para quem toca ao vivo poder tirar depois
  const group = (parent) => el("g", { class: "salto-fx", "pointer-events": "none", "data-layout-ignore": "", "shape-rendering": "crispEdges" }, parent);
  const box = (g, x, y, w, h, fill, extra = {}) => el("rect", { x, y, width: w, height: h, fill, ...extra }, g);
  // um objeto solto, desenhado em volta do ponto por onde se segura; começa invisível
  function prop(floor, parts) {
    const node = group(floor.air);
    node.setAttribute("opacity", 0);
    const body = el("g", {}, node);
    for (const part of parts) box(body, ...part);
    // o desenho gira e cresce em torno do ponto por onde se segura
    gsap().set(body, { svgOrigin: "0 0" });
    node.body = body;
    return node;
  }
  const appear = (tl, node, at, [x, y], extra = {}) => tl.fromTo(node, { x, y, opacity: 0 }, { x, y, opacity: 1, duration: .01, ...extra }, at);
  const vanish = (tl, node, at, dur = .2) => tl.fromTo(node, { opacity: 1 }, { opacity: 0, duration: dur }, at);
  const slide = (tl, node, at, dur, from, to, ease = "power2.inOut") => tl.fromTo(node, { x: from[0], y: from[1] }, { x: to[0], y: to[1], duration: dur, ease }, at);

  function ring(tl, floor, [x, y], color, at, r = 20, time = .45) {
    const node = el("ellipse", { class: "salto-fx", cx: x, cy: y, rx: r, ry: r, fill: "none", stroke: color, "stroke-width": 3, opacity: 0, "data-layout-ignore": "" }, floor.air);
    tl.fromTo(node, { opacity: 1, scale: .1, transformOrigin: "50% 50%" }, { opacity: 0, scale: 1.4, duration: time, ease: "power2.out" }, at);
  }
  function burst(tl, floor, [x, y], colors, at, { n = 10, reach = 30, size = 5, time = .55, fall = 16 } = {}) {
    const g = group(floor.air);
    for (let i = 0; i < n; i++) {
      const bit = box(g, -size / 2, -size / 2, size - (i % 3), size - (i % 3), colors[i % colors.length], { opacity: 0 });
      const angle = (i / n) * Math.PI * 2 + (i % 2) * .35, far = reach * (.6 + (i % 4) * .15);
      tl.fromTo(bit, { x, y, opacity: 1 }, { x: x + Math.cos(angle) * far, duration: time, ease: "power2.out" }, at)
        .fromTo(bit, { y }, { keyframes: [{ y: y + Math.sin(angle) * far * .7, duration: time * .55, ease: "power2.out" }, { y: y + Math.sin(angle) * far * .7 + fall, opacity: 0, duration: time * .45 }] }, at);
    }
  }
  // o toque: um anel e faíscas exatamente onde o dedo encosta
  const touch = (tl, floor, point, at, color = "#fff4ea") => { ring(tl, floor, point, color, at, 15, .35); burst(tl, floor, point, [color, "#ffd36e"], at, { n: 7, reach: 18, size: 4, time: .35, fall: 6 }); };
  function float(tl, floor, name, color, [x, y], at, { up = 44, size = 18, sway = 10, time = 1.1 } = {}) {
    const g = group(floor.air), node = icons.draw(g, name, { size, color });
    node.setAttribute("opacity", 0);
    tl.fromTo(node, { x, y, opacity: 1, scale: .3, transformOrigin: "50% 50%" }, { keyframes: [{ x: x + sway, y: y - up * .5, scale: 1.1, duration: time * .5 }, { x: x - sway * .5, y: y - up, opacity: 0, duration: time * .5 }], ease: "sine.inOut" }, at);
  }
  // letreiro em pixel que salta sobre o resultado
  function stamp(tl, floor, text, color, [x, y], at, hold = 1.1) {
    const g = group(floor.air), wide = text.length * 7.4 + 22, card = el("g", { opacity: 0 }, g);
    box(card, -wide / 2, -12, wide, 24, INK, { stroke: color, "stroke-width": 2.5 });
    el("text", { y: 4.5, "text-anchor": "middle", fill: color, "font-size": 12, "font-weight": 800, "font-family": "ui-monospace, monospace" }, card).textContent = text;
    tl.fromTo(card, { x, y: y + 18, scale: 0, opacity: 1, transformOrigin: "50% 50%" }, { y, scale: 1, opacity: 1, duration: .35, ease: "back.out(3)" }, at)
      .fromTo(card, { y, opacity: 1 }, { y: y - 20, opacity: 0, duration: .35, ease: "power2.in" }, at + .35 + hold);
  }

  /* ---------- as mãos ---------- */
  // Em pé (ou sentado) num ponto, olhando para um lado: leva a mão a qualquer ponto da tela,
  // com o que estiver nela. "R" é o braço do lado para onde ele olha; "L", o outro.
  function hands(tl, actor, { at, face, lift = 0, sunk = 0 }) {
    const [bx, floorY] = iso(at[0], at[1]), by = floorY - lift;
    const SIDE = { R: { on: "reach", x: "rx", y: "ry", rest: [15, -18] }, L: { on: "reachL", x: "lx", y: "ly", rest: [-15, -18] } };
    const here = { R: null, L: null };
    const local = ([x, y]) => [((x - bx) / SIZE) * face, (y - by) / SIZE - sunk];
    const screen = ([x, y]) => [bx + x * SIZE * face, by + (y + sunk) * SIZE];
    const api = {
      screen: (side = "R") => screen(here[side] ?? SIDE[side].rest),
      move(when, dur, point, { side = "R", ease = "power2.inOut", carry, off = [0, 0] } = {}) {
        const arm = SIDE[side], from = here[side] ?? arm.rest, to = local(point);
        if (!here[side]) tl.set(actor, { [arm.on]: 1, [arm.x]: from[0], [arm.y]: from[1] }, when);
        tl.fromTo(actor, { [arm.x]: from[0], [arm.y]: from[1] }, { [arm.x]: to[0], [arm.y]: to[1], duration: dur, ease }, when);
        // o que está na mão anda junto, com a mesma curva
        if (carry) { const a = screen(from); tl.fromTo(carry, { x: a[0] + off[0], y: a[1] + off[1] }, { x: point[0] + off[0], y: point[1] + off[1], duration: dur, ease }, when); }
        here[side] = to;
        return api;
      },
      rest(when, dur = .25, { side = "R", carry, off } = {}) {
        api.move(when, dur, screen(SIDE[side].rest), { side, carry, off });
        tl.set(actor, { [SIDE[side].on]: 0 }, when + dur);
        here[side] = null;
        return api;
      },
      mouth: () => screen([6, -37]),
    };
    return api;
  }
  // do ponto de um móvel (na tela) para o chão onde ficar: dx, dy a partir de (gx, gy)
  const beside = (gx, gy, dx, dy) => [gx + (dx / 36 + dy / 18) / 2, gy + (dy / 18 - dx / 36) / 2];
  // um pixel de um desenho: coluna e linha dele na tela
  const pixel = (gx, gy, z, px, cols, rows) => { const [x, y] = iso(gx, gy, z); return (c, r) => [x + (c - cols / 2) * px, y + px * 1.5 - (rows - r) * px]; };
  const thing = (floor, name) => floor.items.find((entry) => entry.name === name);
  const art = (floor, name, kind) => thing(floor, name).node.querySelector(".sprite-" + kind);
  const arrive = (tl, actor, to, face, when) => { life.walk(tl, actor, to, when); tl.set(actor, { face, back: 0, mood: 0 }, ">"); return tl.recent().endTime(); };

  /* ---------- a câmera ---------- */
  // onde o assunto fica na tela de quem mostra, e quanto aproximar
  const frame = { x: 930, y: 475, zoom: 1 };
  const at = (point, zoom) => { const s = zoom * frame.zoom; return { s, x: frame.x - s * (point[0] - 790), y: frame.y - s * (point[1] - 435) }; };

  /* ---------- qual coisa tem cena, e onde ficar para usar ---------- */
  const NAMES = { "Máquina de lanches": "lanche", "Máquina de café": "cafe", "Planta": "planta", "Aquário": "aquario", "Mesa com computador": "computador", "Fliperama": "fliperama" };
  const SIDE = { lanche: [64, 15], cafe: [42, 13], planta: [-62, 12], aquario: [-55, 28] };
  const middle = (item) => [item.x + item.w / 2, item.y + item.d / 2];
  const deskOf = (item) => Number(item.node.querySelector(".code-line[data-desk]")?.dataset.desk ?? 1);
  // a cena de um objeto de uma sala vista de frente, ou nada
  const kind = (item) => (item.name === "Mesa com computador" && !item.node.querySelector(".code-line[data-desk]") ? undefined : NAMES[item.name]);
  function onde(id, floor, item) {
    if (id === "computador") return floor.spec.spots[deskOf(item)].at;
    if (id === "fliperama") return [2.14, item.y + .16];
    return beside(...middle(item), ...SIDE[id]);
  }

  /* ---------- máquina de lanches ---------- */
  function lanche(tl, floor, actor, start, item = thing(floor, "Máquina de lanches")) {
    const [gx, gy] = middle(item), px = pixel(gx, gy, 0, 5.2, 14, 15), slot = px(11.5, 8.5), button = px(11.5, 4.5), shelf = px(4, 5), tray = px(5, 12.6);
    const [cx, cy] = iso(gx, gy), spot = onde("lanche", floor, item), machine = item.node.querySelector(".sprite-vending");
    let t = arrive(tl, actor, spot, -1, start) + .1;
    const hand = hands(tl, actor, { at: spot, face: -1 });
    // a moeda: sai do bolso, entra na fenda
    const coin = prop(floor, [[-5, -5, 10, 10, INK], [-3, -3, 6, 6, "#ffd36e"], [-1, -3, 2, 6, "#e59a2c"]]);
    appear(tl, coin, t, hand.screen());
    tl.fromTo(actor, { head: 0 }, { head: -9, duration: .2 }, t);
    hand.move(t + .05, .35, [slot[0] + 22, slot[1] + 8], { carry: coin }).move(t + .5, .22, slot, { carry: coin, ease: "power3.in" });
    tl.fromTo(coin.body, { scaleX: 1 }, { scaleX: 0, duration: .14 }, t + .66);
    vanish(tl, coin, t + .8, .05);
    touch(tl, floor, slot, t + .72, "#ffd36e");
    sfx(tl, "coin", t + .72);
    sfx(tl, "press", t + 1.38);
    sfx(tl, "hum", t + 1.52);
    sfx(tl, "clunk", t + 2.44, t + 2.7);
    sfx(tl, "fizz", t + 3.85);
    sfx(tl, "gulp", t + 4.3, t + 4.9);
    sfx(tl, "chime", t + 5.4);
    // o letreiro sobe para longe do botão e some antes de o dedo apertar
    stamp(tl, floor, "clinc!", "#ffd36e", [slot[0] - 44, slot[1] - 46], t + .74, 0);
    // o botão afunda sob o dedo
    const key = prop(floor, [[-6, -4, 12, 8, INK], [-4, -3, 8, 5, "#fbf7f0"]]);
    appear(tl, key, t + .8, button);
    hand.move(t + .95, .3, [button[0] + 7, button[1] + 3]).move(t + 1.3, .1, [button[0] + 1, button[1]]).move(t + 1.52, .14, [button[0] + 12, button[1] + 5]);
    tl.fromTo(key.body, { scale: 1 }, { scale: .6, fill: "#8ff0c4", duration: .09, yoyo: true, repeat: 1 }, t + 1.36);
    touch(tl, floor, button, t + 1.38, "#8ff0c4");
    vanish(tl, key, t + 2.2);
    // a máquina trabalha: luzes correm e ela treme
    const lamps = group(floor.air);
    for (let i = 0; i < 12; i++) { const p = px(1.5 + (i % 4) * 2, 4.5 + Math.floor(i / 4) * 3); const lamp = box(lamps, p[0] - 4, p[1] - 6, 8, 12, ["#fff4ea", "#ffd36e", "#8ff0c4"][i % 3], { opacity: 0 }); tl.fromTo(lamp, { opacity: 0 }, { opacity: .85, duration: .07, yoyo: true, repeat: 3 }, t + 1.5 + (i % 4) * .06 + Math.floor(i / 4) * .04); }
    tl.fromTo(machine, { x: 0 }, { x: 2.5, duration: .045, yoyo: true, repeat: 13, ease: "none" }, t + 1.55);
    hand.rest(t + 1.75, .25);
    // a latinha se solta da prateleira, cai e bate na bandeja
    const can = prop(floor, [[-6, -9, 12, 18, INK], [-4, -7, 8, 14, "#86c8ff"], [-4, -2, 8, 4, "#fbf7f0"], [-2, -9, 4, 2, "#8d93ac"]]);
    appear(tl, can, t + 1.9, shelf);
    tl.fromTo(can, { x: shelf[0], y: shelf[1] }, { x: shelf[0] + 4, duration: .15 }, t + 1.95)
      .fromTo(can, { y: shelf[1] }, { y: tray[1], duration: .32, ease: "power2.in" }, t + 2.12)
      .fromTo(can, { y: tray[1], x: shelf[0] + 4 }, { keyframes: [{ y: tray[1] - 12, duration: .13, ease: "power2.out" }, { y: tray[1], x: tray[0], duration: .13, ease: "power2.in" }] }, t + 2.44)
      .fromTo(can.body, { rotation: 0 }, { rotation: 360, duration: .75, ease: "none" }, t + 1.95);
    burst(tl, floor, [tray[0], tray[1] + 4], ["#fbf7f0", "#8d93ac"], t + 2.44, { n: 8, reach: 22 });
    tl.fromTo(machine, { y: 0 }, { y: 3, duration: .06, yoyo: true, repeat: 1 }, t + 2.42);
    // agacha, enfia a mão na bandeja e pega
    tl.fromTo(actor, { squash: 0 }, { squash: 1, duration: .05 }, t + 2.75).fromTo(actor, { nod: 0 }, { nod: 5, duration: .2 }, t + 2.75);
    hand.move(t + 2.75, .35, tray);
    touch(tl, floor, tray, t + 3.1, "#86c8ff");
    tl.fromTo(actor, { squash: 1 }, { squash: 0, duration: .05 }, t + 3.3).fromTo(actor, { nod: 5, head: -9 }, { nod: 0, head: 0, duration: .25 }, t + 3.3);
    hand.move(t + 3.3, .45, hand.mouth(), { carry: can, off: [0, -2] });
    // abre o lacre: estouro de gás
    burst(tl, floor, [hand.mouth()[0], hand.mouth()[1] - 14], ["#fff4ea", "#d6f4ff"], t + 3.85, { n: 12, reach: 26, size: 4, fall: -18 });
    stamp(tl, floor, "tsss!", "#86c8ff", [hand.mouth()[0] + 36, hand.mouth()[1] - 34], t + 3.85, .3);
    // dois goles, com a cabeça para trás e os olhos fechados
    const lips = hand.mouth();
    for (let i = 0; i < 2; i++) {
      const g = t + 4.15 + i * .6;
      tl.fromTo(can.body, { rotation: 360 }, { rotation: 360 - 55 * (i ? 1.2 : 1), duration: .2 }, g).fromTo(can.body, { rotation: 360 - 55 * (i ? 1.2 : 1) }, { rotation: 360, duration: .2 }, g + .36)
        .fromTo(actor, { eyes: 1, nod: 0 }, { eyes: 0, nod: -4, duration: .18 }, g).fromTo(actor, { eyes: 0, nod: -4 }, { eyes: 1, nod: 0, duration: .18 }, g + .38);
      float(tl, floor, "drop", "#86c8ff", [lips[0] + 4, lips[1] - 22], g + .15, { up: 26, size: 12 });
    }
    tl.set(actor, { mood: 1 }, t + 5.35);
    stamp(tl, floor, "+ energia", "#8ff0c4", [lips[0], lips[1] - 52], t + 5.4, .6);
    for (let i = 0; i < 6; i++) float(tl, floor, "spark", i % 2 ? "#ffd36e" : "#8ff0c4", [lips[0] + spread(i, 6) * 56, lips[1] + 6], t + 5.4 + i * .06, { size: 13 });
    vanish(tl, can, t + 6.15);
    hand.rest(t + 6.15, .25);
    return { end: t + 6.4, focus: at([cx + 24, cy - 42], 3.2), begin: t - .9 };
  }

  /* ---------- café ---------- */
  function cafe(tl, floor, actor, start, item = thing(floor, "Máquina de café")) {
    const px = pixel(...middle(item), 38, 3.2, 12, 12), button = px(3.5, 3.5), spout = px(5, 6.2), rest = px(5, 9.4), light = px(7, 3.5);
    const spot = onde("cafe", floor, item), machine = item.node.querySelector(".sprite-coffee");
    let t = arrive(tl, actor, spot, -1, start) + .1;
    const hand = hands(tl, actor, { at: spot, face: -1 });
    // põe a xícara embaixo do bico
    const cup = prop(floor, [[-7, -7, 14, 13, INK], [-5, -5, 10, 9, "#fbf7f0"], [7, -4, 5, 8, INK], [7, -2, 2, 4, "#fbf7f0"]]);
    const fill = box(cup.body, -4, -4, 8, 3, "#7a4a2e", { opacity: 0 });
    appear(tl, cup, t, hand.screen());
    hand.move(t, .35, [rest[0] + 10, rest[1] - 8], { carry: cup }).move(t + .38, .2, rest, { carry: cup, ease: "power2.out" });
    ring(tl, floor, [rest[0], rest[1] + 6], "#fff4ea", t + .58, 12, .3);
    sfx(tl, "clink", t + .58, t + 3.06);
    sfx(tl, "press", t + 1.08);
    sfx(tl, "hum", t + 1.15);
    sfx(tl, "pour", t + 1.35);
    sfx(tl, "blow", t + 3.85);
    sfx(tl, "gulp", t + 4.45, t + 5.15);
    sfx(tl, "chime", t + 5.75);
    // aperta o botão
    hand.move(t + .72, .25, [button[0] + 6, button[1] + 3]).move(t + 1, .1, button).move(t + 1.22, .14, [button[0] + 14, button[1] + 10]);
    touch(tl, floor, button, t + 1.08, "#ff8f7a");
    const led = prop(floor, [[-4, -4, 8, 8, "#8ff0c4"]]);
    appear(tl, led, t + 1.1, light);
    tl.fromTo(led.body, { opacity: 1 }, { opacity: .1, duration: .14, yoyo: true, repeat: 11 }, t + 1.12);
    vanish(tl, led, t + 2.9);
    // a máquina treme, o café escorre em fio e enche a xícara
    tl.fromTo(machine, { y: 0 }, { y: 1.5, duration: .05, yoyo: true, repeat: 25, ease: "none" }, t + 1.15);
    const stream = prop(floor, [[-1.5, 0, 3, rest[1] - spout[1] - 4, "#7a4a2e"]]);
    appear(tl, stream, t + 1.3, spout);
    tl.fromTo(stream.body, { scaleY: 0 }, { scaleY: 1, duration: .2, ease: "none" }, t + 1.3)
      .fromTo(stream.body, { scaleX: 1 }, { scaleX: .55, duration: .08, yoyo: true, repeat: 15 }, t + 1.5);
    vanish(tl, stream, t + 2.75, .12);
    tl.fromTo(fill, { opacity: 1, scaleY: .1, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 1.2, ease: "none" }, t + 1.45);
    for (let i = 0; i < 12; i++) float(tl, floor, "spark", "#f0d9c0", [rest[0] + spread(i, 12) * 12, rest[1] - 10], t + 1.5 + i * .22, { up: 30, size: 8, sway: i % 2 ? 7 : -7 });
    // pega a xícara e leva à boca; o vapor acompanha
    hand.move(t + 2.8, .25, rest).move(t + 3.1, .55, hand.mouth(), { carry: cup, off: [-2, 2] });
    touch(tl, floor, rest, t + 3.06, "#ffd36e");
    const lips = hand.mouth();
    for (let i = 0; i < 10; i++) { const steam = prop(floor, [[-2.5, -4, 5, 8, "#fbf7f0"]]); const g = t + 3.65 + i * .2; tl.fromTo(steam, { x: lips[0] - 4 + spread(i, 5) * 8, y: lips[1] - 8, opacity: .7 }, { x: lips[0] - 4 + (i % 2 ? 9 : -9), y: lips[1] - 42, opacity: 0, duration: .8, ease: "sine.out" }, g); }
    // assopra, e depois o gole
    tl.set(actor, { mood: 2 }, t + 3.75);
    burst(tl, floor, [lips[0] - 12, lips[1] - 8], ["#fbf7f0"], t + 3.85, { n: 6, reach: 18, size: 3, fall: -8 });
    for (let i = 0; i < 2; i++) {
      const g = t + 4.3 + i * .7;
      tl.set(actor, { mood: 0 }, g).fromTo(cup.body, { rotation: 0 }, { rotation: 38, duration: .22 }, g).fromTo(cup.body, { rotation: 38 }, { rotation: 0, duration: .22 }, g + .45)
        .fromTo(actor, { eyes: 1, nod: 0 }, { eyes: 0, nod: -3, duration: .2 }, g).fromTo(actor, { eyes: 0, nod: -3 }, { eyes: 1, nod: 0, duration: .2 }, g + .46);
    }
    tl.set(actor, { mood: 1 }, t + 5.7);
    for (let i = 0; i < 9; i++) float(tl, floor, "heart", i % 2 ? "#ff8fa3" : "#ffb3c6", [lips[0] + spread(i, 9) * 50, lips[1] - 20], t + 5.7 + i * .07, { up: 46, size: 11 + (i % 3) * 3 });
    stamp(tl, floor, "café passado", "#ffd36e", [lips[0] + 6, lips[1] - 58], t + 5.75, .55);
    vanish(tl, cup, t + 6.5);
    hand.rest(t + 6.5, .25);
    return { end: t + 6.75, focus: at([button[0] + 22, button[1] + 6], 3.5), begin: t - .9 };
  }

  /* ---------- a planta ---------- */
  function planta(tl, floor, actor, start, item = floor.items.find((entry) => entry.name === "Planta" && Math.abs(entry.x - 12.9) < .1 && Math.abs(entry.y - 4) < .1)) {
    const [gx, gy] = middle(item), px = pixel(gx, gy, 0, 5, 14, 14), top = px(7, 2), spot = onde("planta", floor, item), leaves = item.node.querySelector(".sprite-plant");
    let t = arrive(tl, actor, spot, 1, start) + .1;
    const hand = hands(tl, actor, { at: spot, face: 1 });
    // o regador está na mão; o braço sobe até passar das folhas
    const can = prop(floor, [[-4, -8, 22, 18, INK], [-2, -6, 18, 14, "#86c8ff"], [-2, -2, 18, 3, "#5b9fe0"], [16, -6, 8, 5, INK], [22, -10, 8, 5, INK], [17, -5, 6, 3, "#86c8ff"], [23, -9, 6, 3, "#86c8ff"], [0, -14, 12, 4, INK], [0, -12, 3, 5, INK], [9, -12, 3, 5, INK]]);
    const pour = [top[0] - 36, top[1] - 10], mouth = [pour[0] + 30, pour[1] + 10];
    appear(tl, can, t, hand.screen());
    hand.move(t, .5, pour, { carry: can });
    tl.fromTo(can.body, { rotation: 0 }, { rotation: 32, duration: .3, ease: "back.out(2)" }, t + .55);
    const water = group(floor.air);
    sfx(tl, "pour", t + .8, t + 1.7);
    sfx(tl, "bloom", t + 2.1, t + 2.42, t + 2.74);
    sfx(tl, "rustle", t + 3.65, t + 4.33);
    sfx(tl, "chime", t + 5.2);
    for (let i = 0; i < 40; i++) {
      const drop = box(water, -2, -3, 4, 6, i % 3 ? "#86c8ff" : "#d6f4ff", { opacity: 0 }), g = t + .75 + i * .05, tx = top[0] + spread(i, 11) * 30;
      tl.fromTo(drop, { x: mouth[0], y: mouth[1], opacity: 1 }, { x: tx, opacity: 1, duration: .34, ease: "none" }, g).fromTo(drop, { opacity: 1 }, { opacity: 0, duration: .05 }, g + .34).fromTo(drop, { y: mouth[1] }, { y: top[1] + 14 + (i % 4) * 6, duration: .34, ease: "power2.in" }, g);
      if (i % 5 === 4) burst(tl, floor, [tx, top[1] + 16], ["#d6f4ff", "#86c8ff"], g + .34, { n: 4, reach: 9, size: 3, time: .25, fall: 5 });
    }
    // o braço balança enquanto rega
    hand.move(t + 1.3, .35, [pour[0] + 6, pour[1] - 3], { carry: can }).move(t + 1.9, .35, [pour[0] - 2, pour[1] + 2], { carry: can });
    // a planta bebe e cresce aos pulos
    tl.fromTo(leaves, { scaleX: 1, scaleY: 1, transformOrigin: "50% 100%" }, { keyframes: [{ scaleY: .9, scaleX: 1.08, duration: .2 }, { scaleY: 1.14, scaleX: .96, duration: .25 }, { scaleY: 1.06, scaleX: 1.04, duration: .2 }, { scaleY: 1.34, scaleX: 1.2, duration: .5, ease: "elastic.out(1.2, .4)" }] }, t + 1.2);
    tl.fromTo(can.body, { rotation: 32 }, { rotation: 0, duration: .25 }, t + 2.75);
    hand.move(t + 2.8, .35, [pour[0] - 26, pour[1] + 40], { carry: can });
    vanish(tl, can, t + 3.2);
    // brotam flores, uma a uma
    const base = px(7, 14), grown = (c, r) => { const p = px(c, r); return [base[0] + (p[0] - base[0]) * 1.2, base[1] + (p[1] - base[1]) * 1.34]; };
    [[3, 3, "#ff8fa3"], [11, 4, "#ffd36e"], [7, 1, "#b7a6ff"], [5, 7, "#fff4ea"], [10, 7, "#ff8fa3"]].forEach(([c, r, color], i) => {
      const p = grown(c, r), bloom = prop(floor, [[-2, -7, 4, 14, color], [-7, -2, 14, 4, color], [-4, -4, 8, 8, color], [-2, -2, 4, 4, "#ffd36e"]]);
      const g = t + 2.1 + i * .16;
      appear(tl, bloom, g, p);
      tl.fromTo(bloom.body, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: .35, ease: "back.out(4)" }, g);
      burst(tl, floor, p, [color, "#fff4ea"], g + .1, { n: 6, reach: 15, size: 3, time: .4, fall: 4 });
      tl.fromTo(bloom.body, { scale: 1 }, { scale: 0, duration: .3, ease: "back.in(2)" }, t + 6.3 + i * .04);
    });
    tl.fromTo(leaves, { scaleX: 1.2, scaleY: 1.34 }, { scaleX: 1, scaleY: 1, duration: .45, ease: "back.in(1.6)" }, t + 6.4);
    // faz carinho na folha: a mão vai e volta, a planta inclina junto
    const leaf = grown(3, 5);
    hand.move(t + 3.25, .4, leaf);
    for (let i = 0; i < 4; i++) {
      const g = t + 3.65 + i * .34;
      hand.move(g, .17, [leaf[0] + 10, leaf[1] - 6]).move(g + .17, .17, leaf);
      tl.fromTo(leaves, { skewX: 0 }, { skewX: i % 2 ? 3 : -5, duration: .17, yoyo: true, repeat: 1 }, g);
      float(tl, floor, "leaf", "#8ff0c4", [leaf[0] + 8, leaf[1]], g + .1, { up: 34, size: 12, sway: i % 2 ? 13 : -13 });
    }
    tl.set(actor, { mood: 1 }, t + 2.2);
    tl.add(vida.butterfly(floor, [gx - 2, gy + 1.7], [gx - .1, gy - .1], { film: true, time: 2.8 }).paused(false), t + 2.7);
    stamp(tl, floor, "floresceu!", "#8ff0c4", [top[0] - 10, top[1] - 54], t + 2.7, .9);
    hand.rest(t + 5.1, .35);
    for (let i = 0; i < 5; i++) float(tl, floor, "heart", "#8ff0c4", [top[0] + spread(i, 5) * 40, top[1] - 16], t + 5.2 + i * .1, { size: 13 });
    return { end: t + 6.4, focus: at([top[0] - 28, top[1] + 12], 3.1), begin: t - .9 };
  }

  /* ---------- o aquário ---------- */
  function aquario(tl, floor, actor, start, item = thing(floor, "Aquário")) {
    const px = pixel(...middle(item), 18, 4.2, 20, 14), spot = onde("aquario", floor, item), over = px(6, -.5), glass = px(6.5, 9.5);
    let t = arrive(tl, actor, spot, 1, start) + .1;
    const hand = hands(tl, actor, { at: spot, face: 1 });
    // peixes soltos por cima da água
    const water = group(floor.air);
    const fishes = [["#ff8f5a", 13, 4], ["#ffd36e", 8, 7], ["#ff6f91", 15, 8]].map(([color, c, r], i) => {
      const fish = el("g", {}, water), body = el("g", {}, fish);
      box(body, -6, -4, 11, 8, INK); box(body, -4, -3, 8, 6, color); box(body, -11, -5, 5, 10, color, { stroke: INK, "stroke-width": 1.5 }); box(body, 1, -2, 2, 2, INK);
      const home = px(c, r);
      gsap().set(fish, { x: home[0], y: home[1] });
      gsap().set(body, { scaleX: -1, transformOrigin: "50% 50%" });
      return { fish, body, home, i };
    });
    // segura o pote e sacode a ração
    const jar = prop(floor, [[-6, -10, 13, 18, INK], [-4, -8, 9, 14, "#ffd36e"], [-4, -3, 9, 5, "#e8554d"], [-6, -13, 13, 4, INK]]);
    appear(tl, jar, t, hand.screen());
    hand.move(t, .45, over, { carry: jar });
    tl.fromTo(jar.body, { rotation: 0 }, { rotation: 125, duration: .25, ease: "back.out(2)" }, t + .48);
    for (let i = 0; i < 4; i++) hand.move(t + .75 + i * .2, .1, [over[0] + 5, over[1] - 4], { carry: jar }).move(t + .85 + i * .2, .1, over, { carry: jar });
    const food = group(floor.air);
    sfx(tl, "rustle", t + .75, t + 1.15);
    sfx(tl, "bubble", t + 1.9, t + 2.4, t + 5.1);
    sfx(tl, "tap", t + 3.98, t + 4.32);
    for (let i = 0; i < 22; i++) {
      const flake = box(food, -2, -2, 4, 4, ["#ffd36e", "#e8804f", "#b9824f"][i % 3], { opacity: 0 }), g = t + .72 + i * .045, tx = px(6 + spread(i, 9) * 7, 3 + (i % 5) * .8);
      tl.fromTo(flake, { x: over[0] + 6, y: over[1] + 4, opacity: 1 }, { x: tx[0], y: tx[1], opacity: 1, duration: .55, ease: "sine.in" }, g).fromTo(flake, { opacity: 1 }, { opacity: 0, duration: .08 }, t + 2.25 + (i % 6) * .09);
    }
    // os peixes disparam para a comida e beliscam
    fishes.forEach(({ fish, body, home, i }) => {
      const meal = px(5 + i * 1.7, 3.2 + i * 1.2);
      slide(tl, fish, t + 1.45 + i * .1, .55, home, meal, "back.out(1.4)");
      tl.fromTo(fish, { x: meal[0] }, { x: meal[0] - 6, duration: .09, yoyo: true, repeat: 7 }, t + 2.1 + i * .05);
      float(tl, floor, "heart", "#ff8fa3", [meal[0], meal[1] - 8], t + 2.5 + i * .14, { up: 30, size: 11 });
    });
    for (let i = 0; i < 14; i++) { const b = el("circle", { class: "salto-fx", r: 2 + (i % 3), fill: "none", stroke: "#d6f4ff", "stroke-width": 1.5, opacity: 0, "data-layout-ignore": "" }, floor.air), from = px(4 + (i % 7), 7); tl.fromTo(b, { x: from[0], y: from[1], opacity: .9 }, { y: from[1] - 30, x: from[0] + (i % 2 ? 4 : -4), opacity: 0, duration: .8 }, t + 1.9 + i * .1); }
    tl.set(actor, { mood: 1 }, t + 2.1);
    tl.fromTo(jar.body, { rotation: 125 }, { rotation: 0, duration: .2 }, t + 3.05);
    hand.move(t + 3.1, .3, [over[0] - 30, over[1] + 34], { carry: jar });
    vanish(tl, jar, t + 3.4);
    // toc, toc no vidro: os peixes fogem e depois vêm espiar
    hand.move(t + 3.5, .3, [glass[0] - 8, glass[1] + 4]);
    for (let i = 0; i < 2; i++) {
      const g = t + 3.9 + i * .34;
      hand.move(g, .09, glass).move(g + .14, .14, [glass[0] - 8, glass[1] + 4]);
      touch(tl, floor, glass, g + .08, "#d6f4ff");
      stamp(tl, floor, "toc", "#d6f4ff", [glass[0] - 30 + i * 12, glass[1] - 30 - i * 12], g + .08, .12);
    }
    fishes.forEach(({ fish, body, i }) => {
      const meal = px(5 + i * 1.7, 3.2 + i * 1.2), away = px(16 - i * 1.5, 3 + i * 2.4), peek = px(4.2 + i * .6, 4 + i * 1.7);
      tl.fromTo(body, { scaleX: -1 }, { scaleX: 1, duration: .1 }, t + 4);
      slide(tl, fish, t + 4.05, .22, meal, away, "power3.out");
      tl.fromTo(body, { scaleX: 1 }, { scaleX: -1, duration: .15 }, t + 4.9);
      slide(tl, fish, t + 5 + i * .12, .8, away, peek);
      float(tl, floor, "alert", "#ff5f7a", [away[0], away[1] - 8], t + 4.15 + i * .06, { up: 18, size: 11, time: .6 });
    });
    hand.rest(t + 4.75, .3);
    tl.set(actor, { mood: 2 }, t + 4.1).set(actor, { mood: 1 }, t + 5);
    // ri, balançando os ombros
    tl.fromTo(actor, { nod: 0 }, { nod: 4, duration: .12, yoyo: true, repeat: 7 }, t + 5.2);
    fishes.forEach(({ fish, home, i }) => slide(tl, fish, t + 6.2, .6, px(4.2 + i * .6, 4 + i * 1.7), home));
    return { end: t + 6.6, focus: at([px(7, 4)[0] - 6, px(7, 4)[1] + 6], 3.2), begin: t - .9 };
  }

  /* ---------- o computador ---------- */
  function seat(floor, actor, spot) {
    const parts = floor.items.filter((entry) => !entry.solid && entry.node.classList.contains("prop") && Math.abs(entry.x + entry.w / 2 - spot[0]) < .6 && Math.abs(entry.y + entry.d / 2 - spot[1]) < .8).sort((a, b) => a.y - b.y);
    actor.chair = { at: spot, height: 19, from: spot, nodes: parts.map((entry) => entry.node).reverse(), behind: true };
    return parts;
  }
  let recortes = 0;
  function computador(tl, floor, actor, start, desk = floor.items.find((entry) => entry.node.querySelector('.code-line[data-desk="1"]'))) {
    const chair = floor.spec.spots[deskOf(desk)].at, spot = [chair[0] + .16, chair[1] - .04], X = desk.x, Y = desk.y;
    const lines = desk.node.querySelectorAll(".code-line");
    seat(floor, actor, chair);
    actor.chair.at = spot;
    const stand = [spot[0] + .9, spot[1] + .55];
    let t = arrive(tl, actor, stand, -1, start);
    // puxa a cadeira e senta
    tl.set(actor, { back: 1, face: 1, squash: 1 }, t + .05).set(actor, { squash: 0, perch: 1 }, t + .17)
      .fromTo(actor, { gx: stand[0], gy: stand[1], lift: 0 }, { gx: spot[0], gy: spot[1], lift: 19, duration: .3 }, t + .17)
      .set(actor, { sit: 1 }, t + .47);
    tl.add(vida.plop({ floor, gx: spot[0], gy: spot[1] }, actor.chair.nodes, { film: true }).paused(false), t + .47);
    sfx(tl, "clunk", t + .47);
    t += .8;
    const hand = hands(tl, actor, { at: spot, face: 1, lift: 19, sunk: 6 });
    // teclas e mouse desenhados no tampo, para cada dedo ter onde bater
    const keys = group(desk.node), pads = [];
    for (let row = 0; row < 2; row++) for (let k = 0; k < 5; k++) {
      const [x, y] = iso(X + .76 + k * .13, Y + .66 + row * .12, 37);
      pads.push({ node: box(keys, x - 3, y - 2, 6, 4, "#8d7484"), at: [x, y] });
    }
    const [mx, my] = iso(X + 1.6, Y + .72, 36), mouse = group(desk.node);
    box(mouse, -6, -4, 12, 9, INK); box(mouse, -4, -3, 8, 6, "#fbf7f0");
    gsap().set(mouse, { x: mx, y: my });
    const home = { R: pads[8].at, L: pads[1].at };
    hand.move(t, .3, home.R).move(t, .3, home.L, { side: "L" });
    // a janela do terminal flutua sobre a mesa e escreve junto com os dedos
    const [wx, wy] = iso(X + .8, Y + .3, 150), term = group(floor.air), win = el("g", { opacity: 0 }, term);
    box(win, -74, -44, 148, 88, "#131a2ef5", { stroke: "#86c8ff", "stroke-width": 2.5 });
    box(win, -74, -44, 148, 13, "#86c8ff");
    ["#e8554d", "#ffd36e", "#8ff0c4"].forEach((c, i) => box(win, -68 + i * 9, -41, 6, 6, c));
    const zoom = group(floor.air), inset = el("g", { opacity: 0 }, zoom), [ix, iy] = [wx + 116, wy + 112];
    box(inset, -62, -40, 124, 80, "#b9876b", { stroke: "#8ff0c4", "stroke-width": 2.5 });
    box(inset, -54, -14, 80, 36, "#e8d5c2", { stroke: INK, "stroke-width": 2 });
    const big = [];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 8; k++) big.push(box(inset, -50 + k * 9.4 + row * 1.5, -10 + row * 10, 8, 8, "#8d7484"));
    const clip = "recorte-teclado" + (recortes++ || ""), cut = el("clipPath", { id: clip }, inset);
    box(cut, -62, -40, 124, 80, "#000");
    const inside = el("g", { "clip-path": `url(#${clip})` }, inset);
    const rodent = el("g", {}, inside);
    box(rodent, -9, -12, 18, 26, "#fbf7f0", { stroke: INK, "stroke-width": 2 }); box(rodent, -1, -12, 2, 10, INK);
    const clicker = box(rodent, -8, -11, 7, 9, "#c3cae8");
    gsap().set(rodent, { x: 45, y: 2 });
    const glove = (side) => {
      const g = el("g", {}, inside);
      box(g, -9, 6, 18, 30, INK); box(g, -7, 8, 14, 28, "#4fd6a8");
      box(g, -9, -3, 18, 13, INK); box(g, -7, -1, 14, 11, "#f0bd96");
      for (let i = 0; i < 3; i++) { box(g, -8 + i * 5.6, -9, 5, 10, INK); box(g, -7 + i * 5.6, -8, 3, 9, "#f0bd96"); }
      gsap().set(g, { x: side === "L" ? -32 : 4, y: 20 });
      return g;
    };
    const gloves = { L: glove("L"), R: glove("R") };
    const typed = ["$ git pull", "const ilha = atol();", "ilha.abrir();", "$ npm test"].map((text, i) => {
      const node = el("text", { x: -66, y: -17 + i * 13, fill: i === 0 || i === 3 ? "#8ff0c4" : "#fff4ea", "font-size": 9.5, "font-weight": 700, "font-family": "ui-monospace, monospace" }, win);
      return { node, text };
    });
    const writer = (entry) => ({ set n(v) { entry.node.textContent = entry.text.slice(0, Math.round(v)); }, get n() { return entry.node.textContent.length; } });
    tl.fromTo(win, { x: wx + 44, y: wy + 42, scale: 0, opacity: 1, transformOrigin: "50% 50%" }, { x: wx + 40, y: wy, scale: 1, opacity: 1, duration: .4, ease: "back.out(2.2)" }, t + .1);
    tl.fromTo(inset, { x: ix - 50, y: iy - 30, scale: 0, opacity: 1, svgOrigin: "0 0" }, { x: ix, y: iy, scale: 1, opacity: 1, duration: .35, ease: "back.out(2)" }, t + .15);
    tl.fromTo(lines, { opacity: .1 }, { opacity: 1, duration: .2, stagger: .35, yoyo: true, repeat: 5 }, t + .4);
    let k = t + .45;
    typed.forEach((entry, row) => {
      const dur = entry.text.length * .055;
      tl.fromTo(writer(entry), { n: 0 }, { n: entry.text.length, duration: dur, ease: "none" }, k);
      for (let s = 0; s < Math.round(dur / .11); s++) {
        const side = s % 2 ? "L" : "R", pad = pads[side === "R" ? 5 + ((s * 3 + row) % 4) : (s + row) % 2], g = k + s * .11;
        hand.move(g, .055, [pad.at[0], pad.at[1] - 8], { side, ease: "none" }).move(g + .055, .055, pad.at, { side, ease: "none" });
        // a tecla afunda e acende quando o dedo chega
        sfx(tl, "key", g + .1);
        tl.fromTo(pad.node, { y: 0, attr: { fill: "#8d7484" } }, { y: 2, attr: { fill: "#8ff0c4" }, duration: .05, yoyo: true, repeat: 1 }, g + .09);
        const cell = (s * 5 + row * 3) % 4 + (side === "R" ? 4 : 0) + ((s + row) % 3) * 8, cx = -46 + (cell % 8) * 9.4 + Math.floor(cell / 8) * 1.5, cy = -6 + Math.floor(cell / 8) * 10;
        tl.to(gloves[side], { x: cx, y: cy + 14, duration: .07, ease: "none" }, g).to(gloves[side], { y: cy + 8, duration: .045, yoyo: true, repeat: 1, ease: "none" }, g + .07);
        tl.fromTo(big[cell], { y: 0, attr: { fill: "#8d7484" } }, { y: 1.5, attr: { fill: "#2fbf71" }, duration: .06, yoyo: true, repeat: 1 }, g + .1);
        if (s % 3 === 0) float(tl, floor, "spark", "#8ff0c4", [pad.at[0] + 6, pad.at[1] - 8], g + .1, { up: 22, size: 8, time: .5 });
      }
      k += dur + .16;
    });
    // pega o mouse, leva o ponteiro até "rodar" e clica
    hand.move(k, .3, [mx, my - 2]);
    hand.move(k + .35, .3, [mx + 10, my - 6]);
    slide(tl, mouse, k + .35, .3, [mx, my], [mx + 10, my - 4]);
    tl.to(gloves.R, { x: 45, y: 14, duration: .3 }, k).to(gloves.R, { x: 50, y: 6, duration: .3 }, k + .35).to(rodent, { x: 50, y: -6, duration: .3 }, k + .35)
      .to(gloves.R, { y: 9, duration: .07, yoyo: true, repeat: 1 }, k + .84).fromTo(clicker, { attr: { fill: "#c3cae8" } }, { attr: { fill: "#ffd36e" }, duration: .1, yoyo: true, repeat: 1 }, k + .84);
    const run = el("g", {}, win);
    const plate = box(run, 22, 20, 44, 16, "#2fbf71");
    el("text", { x: 44, y: 31, "text-anchor": "middle", fill: INK, "font-size": 9.5, "font-weight": 900, "font-family": "ui-monospace, monospace" }, run).textContent = "rodar";
    const arrow = el("path", { d: "M0 0v14l4-4h6z", fill: "#fff4ea", stroke: INK, "stroke-width": 1.8 }, win);
    tl.fromTo(run, { opacity: 0 }, { opacity: 1, duration: .15 }, k - .1).fromTo(arrow, { x: -30, y: -6, opacity: 0 }, { x: 46, y: 28, opacity: 1, duration: .55 }, k + .2);
    gsap().set([run, arrow], { opacity: 0 });
    tl.fromTo(run, { y: 0 }, { y: 2, duration: .07, yoyo: true, repeat: 1 }, k + .85).fromTo(mouse, { scale: 1 }, { scale: .82, duration: .07, yoyo: true, repeat: 1, transformOrigin: "50% 50%" }, k + .85);
    touch(tl, floor, [mx + 10, my - 6], k + .86, "#ffd36e");
    sfx(tl, "press", k + .86);
    // roda a barra e passa
    const track = box(win, -66, 30, 80, 6, "#2b3454", { opacity: 0 }), bar = box(win, -66, 30, 80, 6, "#8ff0c4", { opacity: 0 });
    tl.fromTo(track, { opacity: 0 }, { opacity: 1, duration: .05 }, k + .95).fromTo(bar, { opacity: 1, scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, opacity: 1, duration: .8, ease: "steps(12)" }, k + 1);
    k += 1.9;
    tl.fromTo(plate, { attr: { fill: "#2fbf71" } }, { attr: { fill: "#8ff0c4" }, duration: .15 }, k);
    stamp(tl, floor, "17 de 17 passaram", "#8ff0c4", [wx + 40, wy - 64], k, 1.2);
    sfx(tl, "chime", k);
    sfx(tl, "pop", k + .2);
    // joga os braços para o alto e gira na cadeira
    hand.rest(k + .05, .15).rest(k + .05, .15, { side: "L" });
    tl.set(actor, { armL: 165, armR: -165, mood: 1 }, k + .2);
    burst(tl, floor, [wx - 20, wy + 30], ["#ff6f91", "#ffd36e", "#8ff0c4", "#86c8ff"], k + .2, { n: 30, reach: 90, size: 8, time: 1, fall: 60 });
    for (let i = 0; i < 6; i++) tl.set(actor, { back: i % 2, face: i % 4 < 2 ? -1 : 1 }, k + .35 + i * .12);
    tl.set(actor, { back: 1, face: 1 }, k + 1.1);
    tl.fromTo(actor, { lift: 19 }, { lift: 31, duration: .18, yoyo: true, repeat: 3 }, k + .35);
    tl.set(actor, { armL: 0, armR: 0 }, k + 1.5);
    tl.fromTo(inset, { scale: 1, opacity: 1 }, { scale: 0, opacity: 0, duration: .25, ease: "back.in(2)" }, k + .05);
    tl.fromTo(win, { scale: 1, opacity: 1 }, { scale: 0, opacity: 0, duration: .3, ease: "back.in(2)" }, k + 1.5);
    // as mãos de perto: o corpo tapa o teclado, então um recorte mostra cada dedo batendo
    const focus = at([wx + 6, wy + 76], 3);
    return { end: k + 1.9, focus, begin: t - 1.5 };
  }

  /* ---------- o fliperama ---------- */
  function fliperama(tl, floor, actor, start, cabinet = floor.items.find((entry) => entry.name === "Fliperama" && Math.abs(entry.y - 1.7) < .1)) {
    // os dois gabinetes são iguais, um mais à frente que o outro
    const down = cabinet.y - 1.7, spot = onde("fliperama", floor, cabinet);
    let t = arrive(tl, actor, spot, -1, start);
    tl.set(actor, { back: 1, face: -1 }, t);
    t += .1;
    const hand = hands(tl, actor, { at: spot, face: -1 });
    const deck = group(cabinet.node);
    const stickAt = iso(1.18, 2.42 + down, 39), buttonA = iso(1.16, 2.1 + down, 39), buttonB = iso(1.16, 1.97 + down, 39);
    const stick = el("g", {}, deck);
    box(stick, -2, -13, 4, 13, "#c3cae8", { stroke: INK, "stroke-width": 1.5 }); box(stick, -5, -19, 10, 9, "#e8554d", { stroke: INK, "stroke-width": 2 });
    gsap().set(stick, { x: stickAt[0], y: stickAt[1], svgOrigin: "0 0" });
    const caps = [buttonA, buttonB].map(([x, y], i) => { const cap = el("ellipse", { cx: x, cy: y, rx: 5, ry: 3.5, fill: i ? "#8ff0c4" : "#ffd36e", stroke: INK, "stroke-width": 1.8 }, deck); return cap; });
    const knob = [stickAt[0], stickAt[1] - 15];
    // a ficha
    const slot = iso(1.0, 2.55 + down, 24), token = prop(floor, [[-5, -5, 10, 10, INK], [-3, -3, 6, 6, "#ffd36e"]]);
    appear(tl, token, t, hand.screen());
    hand.move(t, .35, slot, { carry: token });
    vanish(tl, token, t + .4, .1);
    touch(tl, floor, slot, t + .38, "#ffd36e");
    sfx(tl, "coin", t + .38);
    sfx(tl, "boot", t + .65);
    hand.move(t + .6, .3, knob).move(t + .6, .3, [buttonA[0], buttonA[1] - 6], { side: "L" });
    // a tela grande do jogo salta do gabinete
    const [sx, sy] = iso(1, 2.15 + down, 132), holder = group(floor.air), screen = el("g", { opacity: 0 }, holder);
    box(screen, -62, -48, 124, 96, "#101527", { stroke: "#ff8fa3", "stroke-width": 4 });
    const stars = Array.from({ length: 18 }, (_, i) => box(screen, -56 + ((i * 37) % 112), -42 + ((i * 23) % 70), 2, 2, "#86c8ff"));
    // a repetição fica dentro do escalonamento: fora dele a cena se arrastava depois do fim
    tl.fromTo(stars, { y: -8 }, { y: 14, duration: .5, ease: "none", stagger: { each: .02, repeat: 9 } }, t + 1);
    const ship = el("g", {}, screen);
    box(ship, -3, -10, 6, 8, "#8ff0c4"); box(ship, -10, -2, 20, 6, "#8ff0c4"); box(ship, -10, 4, 5, 4, "#ffd36e"); box(ship, 5, 4, 5, 4, "#ffd36e");
    gsap().set(ship, { x: 0, y: 32 });
    const foes = [-34, 6, 38, -12].map((x) => { const foe = el("g", {}, screen); box(foe, -8, -6, 16, 9, "#ff6f91"); box(foe, -11, -1, 4, 8, "#ff6f91"); box(foe, 7, -1, 4, 8, "#ff6f91"); box(foe, -4, -3, 3, 3, INK); box(foe, 2, -3, 3, 3, INK); gsap().set(foe, { x, y: -26 }); return { foe, x }; });
    const score = el("text", { x: 54, y: -36, "text-anchor": "end", fill: "#ffd36e", "font-size": 10, "font-weight": 900, "font-family": "ui-monospace, monospace" }, screen);
    const points = { set n(v) { score.textContent = String(Math.round(v)).padStart(4, "0"); }, get n() { return Number(score.textContent); } };
    points.n = 0;
    tl.fromTo(screen, { x: sx, y: sy + 40, scale: 0, opacity: 1, transformOrigin: "50% 50%" }, { y: sy, scale: 1, opacity: 1, duration: .4, ease: "back.out(2.4)" }, t + .6);
    let g = t + 1.15, from = 0;
    foes.forEach(({ foe, x }, i) => {
      // o manche inclina para o lado em que a nave vai, e a mão vai junto
      const way = Math.sign(x - from) || 1, tilt = way * 26, tipped = [knob[0] + way * 7, knob[1] + 2];
      hand.move(g, .12, tipped).move(g + .42, .12, knob);
      tl.fromTo(stick, { rotation: 0 }, { rotation: tilt, duration: .12 }, g).fromTo(stick, { rotation: tilt }, { rotation: 0, duration: .12 }, g + .42);
      tl.fromTo(ship, { x: from }, { x, duration: .4 }, g + .08);
      // o dedo desce no botão e o tiro sai
      const press = g + .55;
      hand.move(press - .09, .09, [buttonA[0], buttonA[1] - 1], { side: "L" }).move(press + .08, .1, [buttonA[0], buttonA[1] - 8], { side: "L" });
      tl.fromTo(caps[0], { attr: { cy: buttonA[1], fill: "#ffd36e" } }, { attr: { cy: buttonA[1] + 2, fill: "#fff4ea" }, duration: .07, yoyo: true, repeat: 1 }, press);
      const shot = box(screen, -2, -5, 4, 10, "#ffd36e", { opacity: 0 });
      tl.fromTo(shot, { x, y: 22, opacity: 1 }, { y: -26, opacity: 1, duration: .22, ease: "none" }, press + .03).fromTo(shot, { opacity: 1 }, { opacity: 0, duration: .02 }, press + .25);
      tl.fromTo(foe, { scale: 1, opacity: 1, transformOrigin: "50% 50%" }, { scale: 2.2, opacity: 0, duration: .22 }, press + .25);
      burst(tl, floor, [sx + x, sy - 26], ["#ffd36e", "#ff6f91", "#fff4ea"], press + .25, { n: 12, reach: 28 });
      sfx(tl, "shot", press + .03);
      sfx(tl, "zap", press + .25);
      tl.fromTo(points, { n: i * 250 }, { n: (i + 1) * 250, duration: .2, ease: "none" }, press + .26);
      tl.fromTo(screen, { x: sx }, { x: sx + 3, duration: .04, yoyo: true, repeat: 3 }, press + .25);
      tl.fromTo(actor, { head: 0 }, { head: way * 9, duration: .2, yoyo: true, repeat: 1 }, g + .1);
      from = x; g += .85;
    });
    const win = el("text", { y: 6, "text-anchor": "middle", fill: "#8ff0c4", "font-size": 17, "font-weight": 900, "font-family": "ui-monospace, monospace", opacity: 0 }, screen);
    win.textContent = "VENCEU!";
    sfx(tl, "win", g);
    sfx(tl, "coin", g + .75, g + .95, g + 1.15);
    tl.fromTo(win, { scale: 3, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: .3, ease: "back.out(2)" }, g);
    // solta os controles, pula e comemora; as fichas jorram
    hand.rest(g + .2, .15).rest(g + .2, .15, { side: "L" });
    tl.set(actor, { back: 0, armL: 165, armR: -165, mood: 1 }, g + .35);
    for (let i = 0; i < 2; i++) tl.fromTo(actor, { hop: 0 }, { hop: 26, duration: .22, yoyo: true, repeat: 1, ease: "power2.out" }, g + .4 + i * .48);
    for (let i = 0; i < 26; i++) { const c = prop(floor, [[-4, -4, 8, 8, INK], [-2.5, -2.5, 5, 5, "#ffd36e"]]); const w = g + .3 + i * .04, tx = slot[0] + 10 + ((i * 41) % 110) - 40, ty = iso(1.9, 2.8 + down)[1] + ((i * 17) % 26) - 8; tl.fromTo(c, { x: slot[0], y: slot[1], opacity: 1 }, { x: tx, duration: .65, ease: "none" }, w).fromTo(c, { y: slot[1] }, { keyframes: [{ y: slot[1] - 46 - (i % 4) * 9, duration: .26, ease: "power2.out" }, { y: ty, duration: .39, ease: "power2.in" }] }, w); vanish(tl, c, g + 2 + (i % 5) * .05); }
    tl.set(actor, { armL: 0, armR: 0 }, g + 1.5);
    tl.fromTo(screen, { scale: 1, opacity: 1 }, { scale: 0, opacity: 0, duration: .3, ease: "back.in(2)" }, g + 1.6);
    return { end: g + 2.4, focus: at([sx + 24, sy + 62], 2.8), begin: t - .8 };
  }

  return Object.assign(api, { line, at, frame, kind, onde, deskOf, lanche, cafe, planta, aquario, computador, fliperama });
})();

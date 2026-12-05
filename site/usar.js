// A sala de brincar do site, ao vivo: anda-se clicando no chão e, ao clicar numa coisa, o
// boneco vai até ela e usa com as próprias mãos, com a câmera chegando perto. Nada é filme:
// a cena parte de onde ele está e pode ser interrompida a qualquer momento.
window.AtolUsar = ({ find, whenSeen, still }) => {
  const { gsap, AtolWorld: world, AtolLife: life, AtolPalco: palco, AtolIcons: icons, AtolWebMotion: motion, AtolVida: vida, AtolSound: sound, AtolSalto: salto } = window;
  const { el, iso, W, D } = world;
  const REACH = 3, ZOOM = 1.22;
  Object.assign(salto.frame, { x: 790, y: 450, zoom: .8 });

  const desk = (floor) => floor.items.find((entry) => entry.node.querySelector('.code-line[data-desk="1"]'));
  const named = (name, test = () => true) => (floor) => floor.items.find((entry) => entry.name === name && test(entry));
  const ROOMS = [
    { id: "lobby", name: "Recepção", start: [5.8, 5.6], uses: [
      { id: "lanche", name: "Pegar um lanche", doing: "Pegando uma latinha", icon: "drop", item: named("Máquina de lanches"), hides: ["Balcão da recepção"] },
      { id: "cafe", name: "Passar um café", doing: "Passando um café", icon: "coffee", item: named("Máquina de café") },
      { id: "planta", name: "Regar a planta", doing: "Regando a planta", icon: "leaf", item: named("Planta", (entry) => Math.abs(entry.y - 4) < .1) },
      { id: "aquario", name: "Dar comida aos peixes", doing: "Cuidando do aquário", icon: "heart", item: named("Aquário") },
    ] },
    { id: "code", name: "Código", start: [9.8, 5.6], uses: [
      { id: "computador", name: "Sentar e programar", doing: "Programando", icon: "laptop", item: desk },
    ] },
    { id: "lounge", name: "Descanso", start: [4.4, 4], uses: [
      { id: "fliperama", name: "Jogar no fliperama", doing: "Jogando uma partida", icon: "pad", item: named("Fliperama", (entry) => Math.abs(entry.y - 1.7) < .1) },
    ] },
  ];

  const stage = find("#s-sala"), doing = find("#s-doing"), list = find("#s-near");
  // os colegas são agentes, cada um na cor da ferramenta
  const FRIENDS = [
    ["Codex", "codex", [3.2, 8.4], "long", ["rodando os testes", "faltam 3 casos", "passou tudo!"]],
    ["Cursor", "cursor", [11, 8.8], "beanie", ["ajustando as fotos", "quase lá", "quer ver o diff?"]],
    ["Explore", "sub", [8.8, 6.4], "bun", ["achei o cálculo de frete", "lendo 14 arquivos", "volto já"]],
  ];
  const pet = window.AtolPet.create({ name: "Pingo", species: "cat", color: "#e59a2c" }, { sound: sound.play });
  let room = null, play = null, you = null, ring = null, friends = [], loops = [], home = null;
  let walk = null, scene = null, visible = false, listed = null;

  function balloon(friend, text) {
    friend.balloon?.remove();
    const holder = el("g", { class: "say" }, friend.actor.above), inner = el("g", {}, holder);
    const box = el("rect", { y: -146, height: 30, rx: 7 }, inner);
    el("path", { d: "M-7 -117l7 8 7-8z" }, inner);
    const words = el("text", { y: -126, "text-anchor": "middle" }, inner);
    words.textContent = text;
    const width = words.getBBox().width + 22;
    box.setAttribute("x", -width / 2);
    box.setAttribute("width", width);
    friend.balloon = holder;
    motion.balloon(inner, 2.4).eventCallback("onComplete", () => holder.remove()).play();
  }
  // um alvo que abre no chão onde você clicou
  function ping(gx, gy) {
    const [x, y] = iso(gx, gy), mark = el("ellipse", { cx: x, cy: y, rx: 20, ry: 10, fill: "none", stroke: "#ffb27a", "stroke-width": 3, "pointer-events": "none" }, null);
    play.layer.prepend(mark);
    gsap.fromTo(mark, { scale: .3, opacity: 1, transformOrigin: "50% 50%" }, { scale: 1.7, opacity: 0, duration: .6, ease: "power2.out", onComplete: () => mark.remove() });
  }
  const distance = (friend) => Math.hypot(friend.actor.gx - you.gx, friend.actor.gy - you.gy);
  function nearby(near) {
    const key = room.id + near.map((friend) => friend.name).join();
    if (key !== listed) {
      listed = key;
      list.replaceChildren(...(near.length ? near.map((friend) => {
        const row = document.createElement("li");
        row.dataset.name = friend.name;
        row.style.setProperty("--c", friend.coat);
        row.innerHTML = "<i></i><span></span><b><em></em></b>";
        row.querySelector("span").textContent = friend.name;
        return row;
      }) : [Object.assign(document.createElement("li"), { className: "s-empty", textContent: friends.length ? "Ninguém por enquanto. Chegue mais perto." : "Os agentes estão na Recepção." })]));
      if (!still && near.length) gsap.from(list.children, { x: 30, opacity: 0, duration: .4, ease: "back.out(2)", stagger: .06 });
    }
    // a barra de cada um sobe quanto mais perto
    for (const friend of near) {
      const bar = list.querySelector(`[data-name="${friend.name}"] em`);
      if (bar) bar.style.scale = `${Math.max(.12, Math.min(1, 1 - ((distance(friend) - 1) / (REACH - 1)) * .88)).toFixed(2)} 1`;
    }
  }
  let seen = "";
  function look() {
    // parado, não há o que redesenhar
    const key = `${room.id} ${you.gx.toFixed(2)} ${you.gy.toFixed(2)} ${Boolean(scene)}`;
    if (key === seen) return;
    seen = key;
    const [x, y] = iso(you.gx, you.gy);
    ring.setAttribute("cx", x);
    ring.setAttribute("cy", y);
    ring.style.display = scene ? "none" : "";
    for (const friend of friends) {
      const near = distance(friend) <= REACH;
      if (near && !friend.close && !scene) {
        friend.actor.face = (you.gx - friend.actor.gx) - (you.gy - friend.actor.gy) >= 0 ? 1 : -1;
        balloon(friend, friend.lines[friend.said++ % friend.lines.length]);
        if (!still) { motion.gesture(friend.actor, "wave").play(); vida.speak(friend.actor).play(); }
      }
      friend.close = near;
    }
    nearby(friends.filter((friend) => friend.close));
  }

  /* ---------- usar ---------- */
  // devolve a câmera, os móveis e o boneco ao normal; com "now", a cena é cortada no meio
  function finish(now = false) {
    if (!scene) return;
    const { timeline, part, floor, kept, hidden } = scene, stood = [you.gx, you.gy];
    scene = null;
    // o fim da cena deixa tudo no lugar; depois ele volta para onde estava
    if (now) part.progress(1, true);
    timeline.kill();
    floor.air.querySelectorAll(".salto-fx, :scope > .fx").forEach((node) => { if (!kept.has(node)) node.remove(); });
    floor.layer.querySelectorAll(".salto-fx").forEach((node) => node.remove());
    if (hidden.length) gsap.to(hidden, { opacity: 1, duration: .3 });
    Object.assign(you, { reach: 0, reachL: 0, armL: 0, armR: 0, head: 0, nod: 0, squash: 0, hop: 0, eyes: 1, moving: 0 });
    gsap.to(you.tag, { opacity: 1, duration: .2 });
    if (now) {
      Object.assign(you, { sit: 0, perch: 0, lift: 0, back: 0, mood: 0, gx: stood[0], gy: stood[1] });
      gsap.to(floor.cam, { ...home, duration: .45, ease: "power2.out" });
    }
    doing.hidden = true;
    for (const button of find("#s-uses").children) button.removeAttribute("aria-current");
    seen = "";
  }
  function use(what) {
    if (scene?.id === what.id) return;
    finish(true);
    walk?.kill();
    const floor = play, kept = new Set(floor.air.querySelectorAll(".salto-fx, :scope > .fx"));
    you.plan = [you.gx, you.gy];
    const part = salto.line();
    salto.sound = sound.play;
    const result = salto[what.id](part, floor, you, 0);
    // de perto, os colegas, o que tapa a cena e os losangos saem da frente
    const hidden = [...(what.hides ?? []).map((name) => floor.items.find((entry) => entry.name === name).node), ...friends.flatMap((friend) => [friend.actor.node, friend.actor.above]), ...floor.air.querySelectorAll(".s-spot")];
    for (const friend of friends) friend.balloon?.remove();
    const timeline = gsap.timeline({ paused: true, onComplete: () => finish() });
    timeline.add(part.paused(false), 0);
    const near = Math.max(0, result.begin);
    gsap.killTweensOf(floor.cam);
    timeline.to(floor.cam, { ...result.focus, duration: 1, ease: "power3.inOut" }, near)
      .to(you.tag, { opacity: 0, duration: .3 }, near + .5)
      .to(floor.cam, { ...home, duration: .8, ease: "power3.inOut" }, result.end - .2);
    if (hidden.length) timeline.to(hidden, { opacity: (i, node) => (node.classList.contains("s-spot") ? 0 : .14), duration: .45 }, near);
    scene = { id: what.id, timeline, part, floor, kept, hidden };
    doing.textContent = what.doing;
    doing.hidden = false;
    for (const button of find("#s-uses").children) button.toggleAttribute("aria-current", button.dataset.use === what.id);
    seen = "";
    // quem pediu menos movimento vê só o resultado
    if (still) { timeline.progress(1); return; }
    gsap.fromTo(doing, { y: 16, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .35, ease: "back.out(2.4)" });
    timeline.paused(!visible);
  }

  /* ---------- montar uma sala ---------- */
  // o losango que pula em cima do que dá para usar
  function marker(floor, what) {
    const target = what.item(floor);
    const box = target.node.getBBox(), x = box.x + box.width / 2, y = box.y - 16;
    const spot = el("g", { class: "s-spot", transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, "data-use": what.id }, floor.air);
    el("circle", { r: 30, fill: "transparent" }, spot);
    const gem = el("g", {}, spot);
    el("path", { d: "M0-17L15 0L0 17L-15 0Z", fill: "#fbf7f0", stroke: "#1c1426", "stroke-width": 3 }, gem);
    icons.draw(gem, what.icon, { size: 17, color: "#1c1426" });
    const label = el("g", { class: "s-label" }, spot), wide = what.name.length * 8.4 + 20;
    el("rect", { x: -wide / 2, y: -52, width: wide, height: 26, rx: 8 }, label);
    el("text", { y: -34, "text-anchor": "middle" }, label).textContent = what.name;
    if (!still) loops.push(gsap.fromTo(gem, { y: 0 }, { y: -8, duration: .55, yoyo: true, repeat: -1, ease: "sine.inOut", paused: !visible }));
    for (const node of [spot, target.node]) {
      node.style.cursor = "pointer";
      node.addEventListener("click", (event) => { event.stopPropagation(); use(what); });
    }
  }
  function mount(next) {
    if (scene) { scene.timeline.kill(); scene = null; doing.hidden = true; }
    walk?.kill();
    loops.forEach((loop) => loop.kill());
    pet.remove();
    if (play) gsap.killTweensOf(play.cam);
    stage.replaceChildren();
    room = next;
    play = palco.room(stage, room.id);
    palco.shot(play, W / 2, D / 2, ZOOM, 40);
    home = { s: play.cam.s, x: play.cam.x, y: play.cam.y };
    you = palco.person(play, "voce", "Você", "claude", room.start, { style: "cap", hat: "#e8554d", tool: "" });
    friends = room.id !== "lobby" ? [] : FRIENDS.map(([name, tool, at, style, lines], i) => ({ name, coat: palco.TOOLS[tool][0], lines, said: 0, close: false, actor: palco.person(play, "s" + i, name, tool, at, { style, skin: ["#d99a6c", "#a96b45", "#f8d5bb"][i], hair: "#2a1c30" }) }));
    ring = el("ellipse", { rx: REACH * 36 * Math.SQRT2, ry: REACH * 18 * Math.SQRT2, fill: "#8ff0c414", stroke: "#8ff0c4", "stroke-width": 2, "stroke-dasharray": "8 8", "pointer-events": "none" }, null);
    play.layer.prepend(ring);
    if (!still && room.id === "lobby") pet.enter(play);
    loops = [life.ambient(play, 20).repeat(-1), vida.ambient(play)];
    for (const loop of loops) loop.paused(!visible || still);
    for (const what of room.uses) marker(play, what);
    find("#s-uses").replaceChildren(...room.uses.map((what) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.use = what.id;
      icons.label(button, what.icon, what.name);
      button.addEventListener("click", () => use(what));
      return button;
    }));
    find("#s-pet").hidden = still || room.id !== "lobby";
    for (const tab of find("#s-tabs").children) tab.setAttribute("aria-selected", String(tab.dataset.room === room.id));
    listed = null;
    seen = "";
    look();
  }

  find("#s-tabs").append(...ROOMS.map((entry) => {
    const tab = Object.assign(document.createElement("button"), { type: "button", textContent: entry.name });
    tab.dataset.room = entry.id;
    tab.setAttribute("role", "tab");
    tab.addEventListener("click", () => {
      if (entry === room) return;
      mount(entry);
      if (!still) gsap.fromTo(find(".s-play .s-stage"), { scale: .95, opacity: .2 }, { scale: 1, opacity: 1, duration: .45, ease: "back.out(2)", clearProps: "transform,opacity" });
    });
    return tab;
  }));

  function go([gx, gy]) {
    walk?.kill();
    you.plan = [you.gx, you.gy];
    const tl = gsap.timeline();
    life.walk(tl, you, [gx, gy], 0);
    if (still) tl.progress(1);
    walk = tl;
  }
  // do ponto da tela ao ponto do chão
  stage.addEventListener("click", (event) => {
    if (event.target.closest(".sprite-pet")) return pet.purr();
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(play.layer.getScreenCTM().inverse());
    const [ox, oy] = iso(0, 0), [ax, ay] = iso(1, 0), [bx, by] = iso(0, 1);
    const [ux, uy, vx, vy] = [ax - ox, ay - oy, bx - ox, by - oy], det = ux * vy - vx * uy;
    let gx = ((point.x - ox) * vy - vx * (point.y - oy)) / det, gy = (ux * (point.y - oy) - (point.x - ox) * uy) / det;
    if (gx < -.5 || gy < -.5 || gx > W + .5 || gy > D + .5) return;
    gx = Math.max(.5, Math.min(W - .5, gx));
    gy = Math.max(.5, Math.min(D - .5, gy));
    if (play.items.some((item) => item.solid && gx > item.x - .2 && gx < item.x + item.w + .2 && gy > item.y - .2 && gy < item.y + item.d + .2)) return;
    finish(true);
    if (!still) ping(gx, gy);
    go([gx, gy]);
  });

  const reacts = find("#s-reacts");
  [["wave", "Acenar"], ["heart", "Curtir"], ["party", "Comemorar"], ["coffee", "Café"]].forEach(([kind, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;
    icons.label(button, kind);
    button.addEventListener("click", () => {
      if (still || scene) return;
      motion.pop(button).play();
      motion.gesture(you, kind).play();
      vida.react(you, kind).play();
      // quem está perto responde
      friends.filter((friend) => friend.close).forEach((friend, i) => gsap.delayedCall(.5 + i * .25, () => { motion.gesture(friend.actor, kind).play(); vida.react(friend.actor, kind).play(); }));
    });
    reacts.append(button);
  });
  const petButton = find("#s-pet");
  icons.label(petButton, "heart", "Carinho no Pingo");
  petButton.addEventListener("click", () => pet.purr());

  mount(ROOMS[0]);
  whenSeen(stage, (on) => {
    if (on === visible) return;
    visible = on;
    for (const loop of loops) loop.paused(!on || still);
    scene?.timeline.paused(!on);
    if (on) gsap.ticker.add(look); else gsap.ticker.remove(look);
  });
};

// O Pingo, o bicho de estimação: mora no andar em que você está, passeia, senta, cochila
// e gosta de carinho. Nome, espécie e cor são os que você escolheu no escritório.
window.AtolPet = (() => {
  const { gsap, AtolWorld: world, AtolActors, AtolLife: life } = window;
  const { el, iso, W, D } = world;
  const NS_KEY = "sprite sprite-pet";
  const shade = (hex, amount) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * amount))).toString(16).padStart(2, "0")).join("");

  // k contorno · f pelo · l claro · d escuro · m focinho · e olho (de lado, olhando para a direita)
  const HEADS = {
    cat: ["..........k...k.", ".........kdk.kdk", ".........kffkffk", "........kfffffffk", "........kffefffek", "........kfffmmmfk", ".........kfmmmmk."],
    dog: [".................", "..........kkkkk..", "........kkfffffk.", ".......kddffffffk", ".......kddfeffek.", ".......kddffmmmek", "........kkfmmmmk."],
    rabbit: ["..........kk.kk..", "..........kfk.kfk", "..........kmk.kmk", ".........kfffffk.", "........kfefffek.", "........kffmmmfk.", ".........kmmmmk.."],
  };
  const BODY = ["..kk....kkkkkkk..", ".kdk..kkfffffk...", ".kfk.kfffffffk...", ".kffkffllllffk...", "..kffffllllffk..."];
  const LEGS = {
    stand: ["...kfk.kk.kfk....", "...kdk....kdk....", "...kk.....kk....."],
    step: ["..kfk..kk..kfk...", "..kdk.......kdk..", "..kk.........kk.."],
  };
  const SIT = ["..........kkkkk..", ".......kkkfffk...", "......kfffffffk..", ".kk..kffflllffk..", "kdfkkfffllllffk..", ".kffffkdk..kdk...", "..kkkkkkk..kk...."];
  const SLEEP = [".................", ".......kkkkkk....", ".....kkffffffkk..", "...kkfffffffffk..", "..kfffllllffffk..", ".kddffllllfffddk.", "..kkkkkkkkkkkkk.."];

  // O corpo é feito de partes — cabeça, rabo e o resto — para cada uma se mexer sozinha.
  const TAIL = BODY.slice(0, 3).map((row) => row.slice(0, 5).padEnd(17, "."));
  const TRUNK = BODY.map((row, i) => (i < 3 ? ".....".concat(row.slice(5)) : row));
  const BLANK = ".".repeat(17);
  function draw(parent, species, color) {
    // pelo muito escuro some no cenário: clareia um pouco, e os olhos viram amarelos
    const dim = [1, 3, 5].reduce((sum, i) => sum + parseInt(color.slice(i, i + 2), 16), 0) < 120;
    const fur = dim ? "#4a4560" : color;
    const palette = { k: "#1c1426", f: fur, l: shade(fur, 1.3), d: shade(fur, .72), m: dim ? "#cfc9dc" : "#fbeedd", e: dim ? "#ffd36e" : "#1c1426" };
    const group = el("g", { class: NS_KEY, "shape-rendering": "crispEdges" }, parent);
    const head = HEADS[species] ?? HEADS.cat;
    // cada parte sabe onde fica (linha de início) e o total de linhas do desenho todo
    const part = (target, rows, offset, total) => {
      const node = el("g", {}, target), paths = {};
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; ) {
          const key = row[x];
          let end = x + 1;
          while (row[end] === key) end++;
          if (palette[key]) paths[key] = (paths[key] ?? "") + `M${(x - 8.5) * 3.2} ${(offset + y - total) * 3.2}h${(end - x) * 3.2}v3.2h${-(end - x) * 3.2}z`;
          x = end;
        }
      });
      for (const [key, d] of Object.entries(paths)) el("path", { d, fill: palette[key] }, node);
      return node;
    };
    const poses = {
      stand: { total: 15, rest: [[TRUNK, 7], [LEGS.stand, 12]], tail: true },
      step: { total: 15, rest: [[TRUNK, 7], [LEGS.step, 12]], tail: true },
      sit: { total: 14, rest: [[SIT.slice(0), 7]], tail: false, headRows: head },
      sleep: { total: 14, rest: [[SLEEP, 7]], tail: false, noHead: true },
    };
    const nodes = {}, heads = [], tails = [];
    for (const [name, def] of Object.entries(poses)) {
      const node = el("g", { display: "none" }, group);
      for (const [rows, offset] of def.rest) part(node, rows, offset, def.total);
      if (!def.noHead) {
        const h = part(node, head, 0, def.total);
        // o pescoço, para a cabeça girar em torno dele
        h.dataset.neck = `${((9 - 8.5) * 3.2).toFixed(1)} ${((7 - def.total) * 3.2).toFixed(1)}`;
        heads.push(h);
      }
      if (def.tail) {
        const t = part(node, TAIL, 7, def.total);
        t.dataset.root = `${((4 - 8.5) * 3.2).toFixed(1)} ${((7 + 3 - def.total) * 3.2).toFixed(1)}`;
        tails.push(t);
      }
      nodes[name] = node;
    }
    const pose = (name) => { for (const [key, node] of Object.entries(nodes)) node.setAttribute("display", key === name ? "" : "none"); };
    pose.heads = heads;
    pose.tails = tails;
    return pose;
  }

  function mood(parent, x, y, glyphs, color) {
    glyphs.forEach((glyph, i) => {
      const node = window.AtolIcons.draw(parent, glyph, { size: 18, color });
      gsap.fromTo(node, { x: x + (i - 1) * 8, y, opacity: 1 }, { y: y - 46 - i * 8, opacity: 0, duration: 1.1, delay: i * .14, ease: "power1.out", onComplete: () => node.remove() });
    });
  }

  function create({ name = "Pingo", species = "cat", color = "#bf825d" } = {}, { sound, clear = () => true } = {}) {
    let room = null, node = null, pose = null, timeline = null, face = 1, kind = "room", scene = null, riding = false;
    // em frente à porta e dentro do elevador
    const DOOR = [.85, 10.8], INSIDE = [-.35, 10.45];
    const state = { ride: 0, gx: 7, gy: 8, x: 400, y: 806, hop: 0, dip: 0, nod: 0, wag: 0, squash: 0, tilt: 0 };
    const item = { node: null, x: 7, y: 8, w: .4, d: .4, solid: false };
    let shadow = null, tag = null, flip = null;

    function render() {
      if (!node) return;
      const [x, y] = kind === "room" ? iso(state.gx, state.gy) : [state.x, state.y];
      node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      // quando o andar voa, ele e o nome sobem; a sombra fica no chão
      tag.setAttribute("y", -52 + state.ride);
      shadow.setAttribute("rx", Math.max(9, 20 + state.ride * .18));
      flip.setAttribute("transform", `translate(0 ${state.ride - state.hop}) rotate(${state.tilt * face} 0 -15) scale(${face} ${1 - state.squash * .14})`);
      // cabeça (baixa, gira em torno do pescoço) e rabo (abana em torno da raiz)
      for (const head of pose?.heads ?? []) { const [nx, ny] = head.dataset.neck.split(" "); head.setAttribute("transform", `translate(0 ${state.dip}) rotate(${state.nod} ${nx} ${ny})`); }
      for (const tail of pose?.tails ?? []) { const [rx, ry] = tail.dataset.root.split(" "); tail.setAttribute("transform", `rotate(${state.wag} ${rx} ${ry})`); }
      const [vx, vy] = kind === "room" ? world.view(state.gx, state.gy) : [state.gx, state.gy];
      item.x = vx - .2;
      item.y = vy - .2;
    }
    const spot = {
      set gx(v) { state.gx = v; render(); AtolActors.sort(room); }, get gx() { return state.gx; },
      set gy(v) { state.gy = v; render(); AtolActors.sort(room); }, get gy() { return state.gy; },
      set x(v) { state.x = v; render(); }, get x() { return state.x; },
      set hop(v) { state.hop = v; render(); }, get hop() { return state.hop; },
      set dip(v) { state.dip = v; render(); }, get dip() { return state.dip; },
      set nod(v) { state.nod = v; render(); }, get nod() { return state.nod; },
      set wag(v) { state.wag = v; render(); }, get wag() { return state.wag; },
      set squash(v) { state.squash = v; render(); }, get squash() { return state.squash; },
      set tilt(v) { state.tilt = v; render(); }, get tilt() { return state.tilt; },
    };
    // como ele entra no voo do andar, junto com a turma
    const rider = {
      pet: true, get floor() { return kind === "room" && node ? room : null; }, get gx() { return state.gx; }, get gy() { return state.gy; },
      set ride(v) { state.ride = v; render(); }, get ride() { return state.ride; },
      set tilt(v) { state.tilt = v; render(); }, get tilt() { return state.tilt; },
      set squash(v) { state.squash = v; render(); }, get squash() { return state.squash; },
    };
    const reset = () => Object.assign(state, { ride: 0, hop: 0, dip: 0, nod: 0, wag: 0, squash: 0, tilt: 0 });

    function build(parent) {
      node = el("g", { class: "pet", "data-act": "pet", role: "button", "aria-label": `Fazer carinho no ${name}` }, parent);
      shadow = el("ellipse", { cx: 0, cy: 1, rx: 20, ry: 6, fill: "#0b0616", opacity: .35 }, node);
      flip = el("g", {}, node);
      pose = draw(flip, species, color);
      tag = el("text", { class: "pet-name", x: 0, y: -52, "text-anchor": "middle", "font-size": 11, "font-weight": 800, "font-family": "ui-monospace, monospace", fill: "#fff4ea", stroke: "#1c1426", "stroke-width": 3, "paint-order": "stroke" }, node);
      tag.textContent = name;
      pose("stand");
    }
    function stop() { timeline?.kill(); timeline = null; }
    function walkTo(tl, target) {
      if (kind === "city") {
        face = target > state.x ? 1 : -1;
        const time = Math.abs(target - state.x) / 90;
        tl.to(spot, { x: target, duration: time, ease: "none" }, ">");
        const begin = tl.duration() - time;
        for (let i = 0; i * .18 < time; i++) tl.call(pose, [i % 2 ? "stand" : "step"], begin + i * .18);
        return;
      }
      let from = [state.gx, state.gy];
      for (const point of life.path(room, from, target)) {
        const dx = point[0] - from[0], dy = point[1] - from[1], time = Math.hypot(dx, dy) / 2.6;
        if (time < .01) continue;
        const [a, b] = world.spin(dx, dy), side = a - b >= 0 ? 1 : -1;
        tl.call(() => { face = side; render(); }).to(spot, { gx: point[0], gy: point[1], duration: time, ease: "none" });
        const steps = Math.max(1, Math.round(time / .16));
        const start = tl.duration() - time;
        for (let i = 0; i < steps; i++) tl.call(pose, [i % 2 ? "stand" : "step"], start + (i * time) / steps);
        from = point;
      }
    }
    function free() {
      for (let i = 0; i < 30; i++) {
        const x = 1 + Math.random() * (W - 2), y = 1.5 + Math.random() * (D - 3);
        if (!room.items.some((entry) => entry.solid && x > entry.x - .4 && x < entry.x + entry.w + .4 && y > entry.y - .4 && y < entry.y + entry.d + .4) && clear(room, [x, y])) return [x, y];
      }
      return [7, 10];
    }
    // o que ele faz quando ninguém está mandando
    function wander(target, then) {
      stop();
      const mine = gsap.timeline({ onComplete: () => { if (timeline === mine) wander(); } });
      timeline = mine;
      const goal = target ?? (kind === "city" ? 150 + Math.random() * 1300 : free());
      walkTo(timeline, goal);
      if (then) timeline.call(then);
      const rest = then ? 0 : Math.random();
      reset();
      timeline.call(pose, [rest < .4 ? "sit" : rest < .78 ? "stand" : "sleep"]);
      if (rest >= .78) timeline.call(() => { const [x, y] = kind === "room" ? iso(state.gx, state.gy, 40) : [state.x, state.y - 40]; mood(scene, x, y, ["z", "Z", "z"], "#d6caff"); }, null, ">+.6");
      // parado ele também faz coisas: abana o rabo, se espreguiça, se sacode, olha para cima
      if (rest >= .4 && rest < .52) timeline.to(spot, { wag: 22, duration: .12, yoyo: true, repeat: 13 }, ">.2");
      else if (rest >= .52 && rest < .62) timeline.to(spot, { tilt: 9, dip: 5, duration: .5, ease: "power2.out" }, ">.2").to(spot, { tilt: 0, dip: 0, duration: .5 }, ">.5");
      else if (rest >= .62 && rest < .7) timeline.to(spot, { nod: 14, duration: .08, yoyo: true, repeat: 9 }, ">.2").to(spot, { nod: 0, duration: .1 });
      else if (rest < .4 && rest >= .3) timeline.to(spot, { nod: -10, dip: -1, duration: .5 }, ">.2").to(spot, { nod: 0, dip: 0, duration: .6 }, ">1");
      timeline.to({}, { duration: 1.6 + Math.random() * 3 });
    }

    /* ---------- cenas ---------- */
    const spark = (glyphs, color = "#ff6f91") => {
      if (!node) return;
      const [x, y] = kind === "room" ? iso(state.gx, state.gy, 46) : [state.x, state.y - 46];
      mood(scene, x, y, glyphs, color);
    };
    const cry = () => sound?.({ cat: "meow", dog: "bark", rabbit: "squeak" }[species] ?? "meow");
    // cada cena toma o comando, e no fim devolve o bichinho à rotina
    function begin() {
      stop();
      reset();
      render();
      // se outra cena tomou o lugar no meio do caminho, esta não devolve o bichinho à rotina
      const mine = gsap.timeline({ onComplete: () => { if (timeline !== mine) return; reset(); render(); wander(); } });
      timeline = mine;
      return mine;
    }
    const scenes = {
      hold() {
        if (!node) return;
        stop();
        reset();
        pose("sit");
        render();
        timeline = gsap.timeline().to(spot, { squash: .16, duration: .9, yoyo: true, repeat: -1, ease: "sine.inOut" });
      },
      purr(done) {
        if (!node) return;
        const tl = begin();
        pose("sit");
        tl.call(() => sound?.("pop"), null, 0).call(() => sound?.("purr"), null, .3).call(() => sound?.("purr"), null, 1.4)
          .to(spot, { nod: -14, dip: -1.5, duration: .45, ease: "sine.out" }, 0)
          .to(spot, { squash: .35, duration: .2, yoyo: true, repeat: 13, ease: "sine.inOut" }, .3)
          .call(() => spark(["heart", "heart"]), null, .3).call(() => spark(["heart", "heart", "heart"]), null, 1.5)
          .call(cry, null, 2.5)
          .to(spot, { nod: 0, dip: 0, duration: .3 }, 2.9)
          // levanta e se espreguiça, com a mão do dono ainda no ar
          .call(pose, ["stand"], 3.2).to(spot, { tilt: 11, dip: 5, duration: .45, ease: "power2.out" }, 3.2).to(spot, { tilt: 0, dip: 0, duration: .45 }, 4.2)
          .to(spot, { wag: 24, duration: .12, yoyo: true, repeat: 9 }, 3.4);
        if (done) tl.call(done);
      },
      eat(done) {
        if (!node) return;
        const tl = begin();
        pose("stand");
        tl.to(spot, { dip: 9, nod: 20, duration: .3, ease: "power2.out" }, 0).to(spot, { wag: 26, duration: .1, yoyo: true, repeat: 29 }, .2);
        for (let bite = 0; bite < 7; bite++) tl.to(spot, { dip: 4, duration: .12, yoyo: true, repeat: 1 }, .45 + bite * .42).call(() => sound?.("crunch"), null, .5 + bite * .42);
        tl.call(() => spark(["bone", "heart"]), null, 3.4)
          .to(spot, { dip: 0, nod: 0, duration: .3 }, 3.5)
          // senta, lambe o focinho e agradece
          .call(pose, ["sit"], 3.8).to(spot, { nod: -8, duration: .18, yoyo: true, repeat: 5 }, 3.9)
          .call(cry, null, 5);
        if (done) tl.call(done);
      },
      jump(done) {
        if (!node) return;
        const tl = begin();
        pose("stand");
        tl.to(spot, { squash: .5, duration: .12 }).to(spot, { hop: 36, squash: 0, duration: .26, ease: "power2.out" }).call(() => sound?.("catch"), null, ">")
          .to(spot, { hop: 0, duration: .24, ease: "power2.in" }).to(spot, { squash: .4, duration: .08, yoyo: true, repeat: 1 }).to(spot, { wag: 24, duration: .1, yoyo: true, repeat: 7 }, "<");
        if (done) tl.call(done);
      },
    };

    return {
      get name() { return name; },
      remove() {
        stop();
        // saiu da cena no meio da viagem: não deixa a porta aberta
        if (riding && room?.lift) Object.assign(room.lift, { cover: 0, open: 0 });
        riding = false;
        if (room) { const at = room.items.indexOf(item); if (at >= 0) room.items.splice(at, 1); }
        node?.remove();
        node = null;
        room = null;
      },
      enter(next) {
        this.remove();
        kind = "room";
        room = next;
        scene = next.air;
        build(next.layer);
        item.node = node;
        const [gx, gy] = free();
        Object.assign(state, { gx, gy, hop: 0 });
        room.items.push(item);
        render();
        AtolActors.sort(room);
        wander();
      },
      // vai até a porta, entra e ela fecha na frente dele
      exit(done) {
        if (!node || kind !== "room" || !room.lift) { this.remove(); return done?.(); }
        stop();
        riding = true;
        const lift = room.lift;
        timeline = gsap.timeline({ onComplete: () => { riding = false; this.remove(); done?.(); } });
        walkTo(timeline, DOOR);
        timeline.to(lift, { open: 1, duration: .35 });
        // o segundo trecho parte da porta, não de onde ele está agora
        const from = DOOR, dx = INSIDE[0] - from[0], dy = INSIDE[1] - from[1];
        timeline.call(pose, ["step"]).to(spot, { gx: INSIDE[0], gy: INSIDE[1], duration: Math.hypot(dx, dy) / 2.6, ease: "none" });
        timeline.call(pose, ["sit"]).set(lift, { cover: 1 }, "+=.15").to(lift, { open: 0, duration: .35 }).set(node, { attr: { display: "none" } }).set(lift, { cover: 0 });
      },
      // a porta abre e ele sai de dentro
      arrive(next, done) {
        this.enter(next);
        stop();
        riding = true;
        const lift = room.lift;
        Object.assign(state, { gx: INSIDE[0], gy: INSIDE[1] });
        face = 1;
        render();
        AtolActors.sort(room);
        node.setAttribute("display", "none");
        pose("sit");
        timeline = gsap.timeline({ onComplete: () => { riding = false; done?.(); wander(); } });
        timeline.to(lift, { open: 1, duration: .35 }).set(node, { attr: { display: "" } }).call(pose, ["step"])
          .to(spot, { gx: DOOR[0], gy: DOOR[1], duration: .55, ease: "none" }, "+=.1").to(spot, { gx: 2.4, duration: .6, ease: "none" })
          .to(lift, { open: 0, duration: .35 }, "<.2");
      },
      outside(svg) {
        this.remove();
        kind = "city";
        scene = svg;
        build(svg);
        Object.assign(state, { x: 300 + Math.random() * 900, y: 832, hop: 0 });
        render();
        wander();
      },
      // a sala girou: reposiciona
      refresh() { render(); },
      // vai até o ponto; "then" roda quando chega
      come(point, then) { if (node) wander(point, then); },
      // um símbolo saindo dele
      feel(glyphs, color = "#ff6f91") {
        if (!node) return;
        const [x, y] = kind === "room" ? iso(state.gx, state.gy, 46) : [state.x, state.y - 46];
        mood(scene, x, y, glyphs, color);
      },
      get outdoors() { return kind === "city"; },
      // ronrona de olhos fechados no carinho, depois se espreguiça
      cuddle(done) { scenes.purr(done); },
      purr: (done) => scenes.purr(done),
      eat: (done) => scenes.eat(done),
      // pula (para pegar a bolinha, por exemplo)
      jump: (done) => scenes.jump(done),
      // fica de olho no que acontece, respirando, até mandarem outra coisa
      hold: () => scenes.hold(),
      // vira o corpo para um ponto do chão
      faceTo([gx, gy]) { const [a, b] = world.spin(gx - state.gx, gy - state.gy); face = a - b >= 0 ? 1 : -1; render(); },
      get facing() { return face; },
      get busy() { return Boolean(timeline?.isActive()); },
      get position() { return [state.gx, state.gy]; },
      get room() { return room; },
      get rider() { return rider; },
      // a sala foi redesenhada (giro): ele continua onde estava, com o que fazia
      move(next) {
        if (!node || kind !== "room" || !room) return;
        const at = room.items.indexOf(item);
        if (at >= 0) room.items.splice(at, 1);
        room = next;
        scene = next.air;
        next.layer.append(node);
        next.items.push(item);
        render();
      },
      stop,
    };
  }
  return { create };
})();

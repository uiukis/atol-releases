// A direção do espetáculo: cidade, prédio que se abre, voo entre andares, câmera,
// clima e acontecimentos. Tudo timeline pausada, sem relógio nem sorteio.
window.AtolShow = (() => {
  const world = window.AtolWorld;
  const life = window.AtolLife;
  const { el, iso, rooms } = world;
  const gsap = () => window.gsap;
  const line = () => gsap().timeline({ paused: true, defaults: { ease: "power3.out", immediateRender: false } });

  const looks = [["#ffb27a", "#3c2c3d", "#efbd98"], ["#86c8ff", "#5b3a58", "#e8a982"], ["#b7a6ff", "#241d2e", "#bd836c"], ["#8ff0c4", "#8a4b3a", "#f4c7a3"], ["#ff8fa3", "#2f2233", "#cf9475"], ["#ffd36e", "#a6603f", "#f4c7a3"]];
  const gears = ["phones", "glasses", "bun", "cap", "none", "beanie"];

  /* ---------- enquadramentos ---------- */
  const FULL = { x: 765, y: 452, s: 1.22 };
  // o prédio aberto: andares em zigue-zague, de baixo para cima
  const slot = (i) => ({ x: i % 2 ? 985 : 615, y: 690 - i * 132, s: .335 });
  // aproxima num ponto do chão, deixando-o em "to" na tela
  const closeUp = ([gx, gy], zoom = 2.1, to = [640, 470]) => {
    const [px, py] = iso(gx, gy, 40);
    return { x: to[0] - zoom * (px - 790), y: to[1] - zoom * (py - 435), s: zoom };
  };
  const frame = (room, shot, duration = .8, ease = "power3.inOut") => line().to(room.cam, { ...shot, duration, ease }, 0);

  /* ---------- cidade viva ---------- */
  function cityLife(stage, town, seconds = 24) {
    const tl = line();
    const q = (selector) => Array.from(town.group.querySelectorAll(selector));
    const heaven = (selector) => Array.from(town.heavens.querySelectorAll(selector));
    const times = (each) => Math.max(1, Math.floor(seconds / each) - 1);
    tl.to(heaven(".star"), { opacity: .08, duration: 1.3, yoyo: true, repeat: times(1.3), stagger: { each: .05 } }, 0)
      .to(heaven(".cloud"), { x: 260, duration: seconds, ease: "none" }, 0)
      .fromTo(heaven(".plane"), { x: 0, y: 40 }, { x: 1750, y: -10, duration: seconds * .7, ease: "none" }, 1)
      .to(heaven(".blink"), { opacity: 0, duration: .35, yoyo: true, repeat: times(.35) }, 0)
      .to(q(".lit"), { opacity: .6, duration: .9, yoyo: true, repeat: times(.9), stagger: { each: .07, from: "edges" } }, 0)
      .to(q(".lamp-glow"), { opacity: .05, duration: 1.1, yoyo: true, repeat: times(1.1), stagger: .05 }, 0)
      .to(q(".sway"), { skewX: 3, transformOrigin: "50% 100%", duration: 1.7, yoyo: true, repeat: times(1.7), ease: "sine.inOut", stagger: { each: .12 } }, 0)
      .to(q(".ripple"), { x: 14, opacity: .2, duration: 1.3, yoyo: true, repeat: times(1.3), stagger: { each: .2 } }, 0)
      .fromTo(heaven(".bird"), { x: 0, y: 0 }, { x: 900, y: -80, duration: seconds, ease: "none" }, 0)
      .to(Array.from(town.heavens.querySelectorAll(".bird path")), { scaleY: .3, transformOrigin: "50% 50%", duration: .22, yoyo: true, repeat: times(.22) }, 0);
    // nem toda cidade tem forks
    if (q(".link").length) tl.to(q(".link"), { strokeDashoffset: -220, duration: seconds, ease: "none" }, 0);
    for (const at of [3, 11, 19, 31].filter((t) => t < seconds)) tl.fromTo(town.star, { opacity: 0, x: 0, y: 0 }, { opacity: 1, x: -260, y: 130, duration: .5, ease: "power2.in" }, at).to(town.star, { opacity: 0, duration: .2 }, at + .5);
    q(".car").forEach((car, i) => {
      const way = Number(car.getAttribute("data-way"));
      tl.fromTo(car, { x: 0, y: 0 }, { x: way * 2600, duration: 11 + (i % 3), ease: "none", repeat: times(11 + (i % 3)) }, i * .7);
    });
    // o prédio pulsa conforme o movimento: mais agentes, mais rápido
    Object.values(town.towers).forEach((tower) => {
      const each = Math.max(1, 3 - tower.spec.agents.length * .17);
      tower.node.querySelectorAll(".pulse").forEach((ring, i) => tl.fromTo(ring, { opacity: .9, scale: .2, transformOrigin: "50% 50%" }, { opacity: 0, scale: 2.4, duration: each, repeat: times(each), ease: "power1.out" }, i * each / 3));
    });
    return tl;
  }

  // Fork: o prédio novo desce andar por andar e a passarela se estende.
  function raise(tower, bridge) {
    const tl = line();
    tl.set(tower.node, { opacity: 1 }, 0)
      .fromTo(tower.node.querySelector(".body"), { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: .7, ease: "back.out(1.3)" }, 0)
      .fromTo(tower.sign, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .35 }, ">-.1");
    if (bridge) tl.fromTo(bridge, { opacity: 0, scaleX: 0, transformOrigin: "0% 50%" }, { opacity: 1, scaleX: 1, duration: .6 }, ">");
    return tl;
  }
  /* ---------- a entrada na cidade ---------- */
  // A câmera desce do céu, montanhas e chão sobem em camadas, os prédios brotam da terra
  // com poeira, as janelas acendem em sequência e as placas caem. Tudo nasce escondido.
  function intro(ui, town) {
    const tl = line();
    const q = (selector) => Array.from(town.group.querySelectorAll(selector));
    const heaven = (selector) => Array.from(town.heavens.querySelectorAll(selector));
    const range = heaven(".range"), clouds = heaven(".cloud"), sun = heaven(".sun, .moon");
    const hidden = (targets, vars) => { if (targets.length) tl.set(targets, vars, 0); };
    tl.fromTo(town.group, { y: 520 }, { y: 0, duration: 1.15, ease: "expo.out" }, .05);
    if (range.length) tl.fromTo(range, { y: 260 }, { y: 0, duration: 1.4, ease: "expo.out" }, 0);
    if (clouds.length) tl.fromTo(clouds, { y: -190 }, { y: 0, duration: 1.1, ease: "back.out(1.4)", stagger: .08 }, .25);
    if (sun.length) tl.fromTo(heaven(".moon").length ? heaven(".moon").map((moon) => moon.parentNode) : sun, { y: 240 }, { y: 0, duration: 1.6, ease: "power2.out" }, .1);
    // árvores, bancos e postes estalam no lugar, da esquerda para a direita
    const things = q(".ground .sprite-tree, .ground .sprite-pine, .ground .sprite-bush, .ground .sprite-bench, .ground .sprite-lamp, .ground .sprite-fountain, .ground .sprite-rock");
    things.sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
    hidden(things, { scale: 0, transformOrigin: "50% 100%" });
    if (things.length) tl.to(things, { scale: 1, duration: .45, ease: "back.out(3)", stagger: .018 }, .55);
    const towers = Object.values(town.towers).sort((a, b) => a.center[0] - b.center[0]);
    towers.forEach((tower, i) => {
      const body = tower.node.querySelector(".body"), at = .75 + i * .16, [x, y] = tower.foot;
      const windows = Array.from(tower.node.querySelectorAll(".lit")).filter((pane) => pane.getAttribute("fill") !== "#171026");
      hidden([body], { scaleY: 0, scaleX: 1.35, transformOrigin: "50% 100%" });
      hidden([tower.sign], { opacity: 0, y: -90 });
      hidden(windows, { opacity: 0 });
      tl.to(body, { scaleY: 1.12, scaleX: .93, duration: .3, ease: "power3.out" }, at)
        .to(body, { scaleY: .95, scaleX: 1.04, duration: .12, ease: "power1.inOut" }, at + .3)
        .to(body, { scaleY: 1, scaleX: 1, duration: .5, ease: "elastic.out(1, .4)" }, at + .42);
      for (let p = 0; p < 12; p++) {
        const size = 10 + (p % 3) * 6, side = p % 2 ? 1 : -1;
        const puff = el("rect", { x: x - size / 2 + side * 20, y: y - size, width: size, height: size, fill: "#fbf1dc", opacity: 0, "shape-rendering": "crispEdges", "pointer-events": "none" }, town.group);
        tl.fromTo(puff, { x: 0, y: 0, opacity: .95 }, { x: side * (30 + (p % 6) * 16), y: -(p % 4) * 12, opacity: 0, duration: .55, ease: "power2.out" }, at + .06);
      }
      if (windows.length) tl.to(windows, { opacity: 1, duration: .06, ease: "none", stagger: { each: .6 / windows.length, from: "end" } }, at + .45);
      tl.to(tower.sign, { opacity: 1, y: 0, duration: .55, ease: "bounce.out" }, at + .4);
    });
    const links = q(".bridge");
    hidden(links, { opacity: 0 });
    if (links.length) tl.to(links, { opacity: 1, duration: .4, stagger: .1 }, .9 + towers.length * .16);
    return tl;
  }
  function beam(tower) {
    return line().fromTo(tower.beam, { opacity: 0, scaleX: .2, transformOrigin: "50% 100%" }, { opacity: .4, scaleX: 1, duration: .4 }, 0).to(tower.beam, { opacity: 0, duration: .8 }, 1.8);
  }

  /* ---------- o prédio se abre ---------- */
  // montanhas, morros, nuvens e bichos do céu: só existem na vista da cidade
  const scenery = (town) => Array.from(town.heavens.querySelectorAll(".range, .cloud, .plane, .sprite-bird"));
  const zoomTown = (town, tower) => {
    const [x, y] = tower.center;
    return { x, y, svgOrigin: `${x} ${y}` };
  };
  // Cidade → andares: a câmera avança, o prédio estica e os andares se separam no ar.
  function open(ui, town, tower, built) {
    const tl = line(), origin = zoomTown(town, tower).svgOrigin;
    const [x, y] = tower.center;
    tl.set(ui.rooms, { display: "block", opacity: 1 }, 0)
      .set(built.map((room) => room.frame), { opacity: 0 }, 0)
      .fromTo([town.group, town.heavens], { scale: 1, svgOrigin: origin }, { scale: 1.9, duration: .75, ease: "power2.in", svgOrigin: origin }, 0)
      .to(town.group, { opacity: 0, duration: .45 }, .7)
      .to(scenery(town), { opacity: 0, duration: .45 }, .7)
      .to(tower.node, { opacity: 0, duration: .2 }, .7);
    built.forEach((room, i) => {
      const from = { x: 800 + (x - 800) * .35, y: 590 - i * 44, s: .17 };
      tl.set(room.cam, from, 0)
        .to(room.frame, { opacity: 1, duration: .2 }, .66 + i * .04)
        .to(room.cam, { ...slot(i), duration: .85, ease: "expo.out" }, .74 + i * .05);
    });
    tl.set(ui.shelf, { display: "block" }, 1.2)
      .fromTo(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 0, x: (i, node) => (node.classList.contains("l") ? 40 : -40) }, { opacity: 1, x: 0, duration: .4, stagger: .05 }, 1.25)
      .fromTo(ui.shaft, { opacity: 0, scaleY: 0, transformOrigin: "50% 100%" }, { opacity: 1, scaleY: 1, duration: .6 }, 1.1)
      .set(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 1, x: 0 }, ">");
    return tl;
  }
  // Andares → cidade.
  function close(ui, town, tower, built) {
    const tl = line(), [x] = tower.center, origin = zoomTown(town, tower).svgOrigin;
    tl.set(ui.town, { display: "block" }, 0).to(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 0, duration: .2 }, 0).set(ui.shelf, { display: "none" }, .22).to(ui.shaft, { opacity: 0, duration: .2 }, 0);
    built.forEach((room, i) => tl.to(room.cam, { x: 800 + (x - 800) * .35, y: 590 - i * 44, s: .17, duration: .55, ease: "power3.in" }, (5 - i) * .03).to(room.frame, { opacity: 0, duration: .2 }, .55));
    tl.set(ui.rooms, { display: "none" }, .8)
      .to([tower.node, town.group], { opacity: 1, duration: .3 }, .55)
      .to(scenery(town), { opacity: 1, duration: .4 }, .55)
      .fromTo([town.group, town.heavens], { scale: 1.9, svgOrigin: origin }, { scale: 1, duration: 1.1, ease: "expo.out", svgOrigin: origin }, .55);
    return tl;
  }
  // O prédio se monta sem cidade: os andares saem de baixo e se separam no ar.
  function tower(ui, built) {
    const tl = line();
    built.forEach((room, i) => {
      tl.fromTo(room.cam, { x: 800, y: 980 - i * 20, s: .17 }, { ...slot(i), duration: .9, ease: "back.out(1.2)", immediateRender: true }, i * .08)
        .fromTo(room.frame, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: true }, i * .08);
    });
    tl.set(ui.shelf, { display: "block" }, .5)
      .fromTo(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 0, x: (i, node) => (node.classList.contains("l") ? 60 : -60) }, { opacity: 1, x: 0, duration: .4, ease: "back.out(1.8)", stagger: .07, immediateRender: true }, .6)
      .fromTo(ui.shaft, { opacity: 0, scaleY: 0, transformOrigin: "50% 100%" }, { opacity: 1, scaleY: 1, duration: .7 }, .3);
    return tl;
  }
  // Escolher um andar: ele voa para a frente e os outros saem de cena.
  function dive(ui, built, index, crew = [], live) {
    const tl = line();
    tl.add(float(built[index], 1.7, 1, crew, live).paused(false), 0);
    tl.arrive = .95;
    tl.to(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 0, duration: .18 }, 0).set(ui.shelf, { display: "none" }, .2).to(ui.shaft, { opacity: 0, duration: .2 }, 0);
    built.forEach((room, i) => {
      if (i === index) tl.to(room.cam, { ...FULL, duration: .95, ease: "expo.inOut" }, 0);
      // y e s entram na conta mesmo parados: o voo entre andares mexe neles, e voltar a linha do tempo precisa devolvê-los à vaga
      else tl.to(room.cam, { ...slot(i), x: slot(i).x + (slot(i).x < 800 ? -900 : 900), duration: .6, ease: "power3.in" }, Math.abs(i - index) * .03).to(room.frame, { opacity: 0, duration: .25 }, .4);
    });
    settle(tl, built[index], .95);
    return tl;
  }
  // Voltar de uma sala para o prédio aberto.
  function rise(ui, built, index, crew = [], live) {
    const tl = line();
    tl.add(float(built[index], 1.25, -1, crew, live).paused(false), 0);
    tl.arrive = .9;
    built.forEach((room, i) => {
      if (i === index) tl.to(room.cam, { ...slot(i), duration: .9, ease: "expo.inOut" }, 0);
      // os outros só entram quando o seu andar já encolheu, para nenhum passar por cima dele
      else tl.set(room.frame, { opacity: 0 }, 0).set(room.cam, { x: slot(i).x + (slot(i).x < 800 ? -520 : 520), y: slot(i).y, s: slot(i).s }, 0).to(room.frame, { opacity: 1, duration: .35 }, .55 + Math.abs(i - index) * .05).to(room.cam, { x: slot(i).x, duration: .6, ease: "back.out(1.2)" }, .55 + Math.abs(i - index) * .05);
    });
    tl.set(ui.shelf, { display: "block" }, .95).fromTo(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 0, x: (i, node) => (node.classList.contains("l") ? 40 : -40) }, { opacity: 1, x: 0, duration: .35, ease: "back.out(1.8)", stagger: .05 }, 1).to(ui.shaft, { opacity: 1, duration: .4 }, .9).set(ui.shelf.querySelectorAll(".tag-floor"), { opacity: 1, x: 0 }, 1.65);
    return tl;
  }
  // De um andar a outro: a câmera sobe (ou desce) por dentro do prédio.
  function fly(ui, built, from, to, crew = [], live) {
    const tl = line(), span = Math.abs(to - from), duration = 1.25 + span * .2;
    const low = Math.min(from, to), high = Math.max(from, to);
    const ride = { value: from, t: 0 };
    const apply = () => {
      const pull = Math.sin(Math.PI * ride.t) * .16;
      for (let k = low; k <= high; k++) Object.assign(built[k].cam, { x: FULL.x, s: FULL.s - pull, y: FULL.y + (ride.value - k) * 860 * ((FULL.s - pull) / FULL.s) });
    };
    const proxy = { set v(value) { ride.value = value; ride.t = span ? Math.abs(value - from) / span : 0; apply(); }, get v() { return ride.value; } };
    tl.set(built.slice(low, high + 1).map((room) => room.frame), { opacity: 1 }, 0)
      .fromTo(proxy, { v: from }, { v: to, duration, ease: "power2.inOut" }, 0)
      .set(built.filter((_, i) => i !== to).map((room) => room.frame), { opacity: 0 }, duration);
    for (let k = low; k <= high; k++) tl.add(float(built[k], duration + .6, to > from ? 1 : -1, crew, live).paused(false), 0);
    tl.arrive = duration;
    settle(tl, built[to], duration + .3);
    return tl;
  }

  /* ---------- gravidade zero ---------- */
  // o que está encostado voa junto, como uma peça só: a mesa não se desmonta no ar.
  // Quem está sentado ou usando alguma coisa vai na mesma peça, sem largar o que faz.
  function bundles(room, riders, loose) {
    const fixed = new Set(room.items.filter((item) => item.w < .2 && item.x === 0).map((item) => item.node));
    const known = new Map(room.items.map((item) => [item.node, item]));
    const props = Array.from(room.node.querySelectorAll(".prop")).filter((prop) => !fixed.has(prop));
    const parent = props.map((_, i) => i), find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const join = (a, b) => { parent[find(a)] = find(b); };
    const near = (a, b, gap = .08) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.d + gap && b.y < a.y + a.d + gap;
    props.forEach((prop, i) => {
      for (let j = 0; j < i; j++) {
        const a = known.get(prop), b = known.get(props[j]);
        if (a && b && near(a, b)) join(i, j);
      }
    });
    // o que cada um está segurando no lugar: o assento dele e o que está ao alcance da mão
    const held = riders.map((actor) => {
      if (loose.has(actor)) return [];
      const reach = { x: actor.gx - 1, y: actor.gy - 1, w: 2, d: 2 };
      const found = props.flatMap((node, i) => ((actor.sit && actor.chair?.nodes.includes(node)) || (known.get(node) && near(known.get(node), reach, 0)) ? [i] : []));
      for (const i of found) join(i, found[0]);
      return found;
    });
    const groups = new Map();
    props.forEach((prop, i) => { const key = find(i); (groups.get(key) ?? groups.set(key, { nodes: [], riders: [] }).get(key)).nodes.push(prop); });
    held.forEach((found, i) => { if (found.length) groups.get(find(found[0])).riders.push(riders[i]); });
    const alone = riders.filter((_, i) => !held[i].length);
    return { alone, groups: [...groups.values()].map(({ nodes, riders }) => {
      const items = nodes.map((node) => known.get(node)).filter(Boolean);
      if (!items.length) return { nodes, riders, items, size: 1, origin: { transformOrigin: "50% 100%" } };
      const left = Math.min(...items.map((item) => item.x)), right = Math.max(...items.map((item) => item.x + item.w));
      const top = Math.min(...items.map((item) => item.y)), bottom = Math.max(...items.map((item) => item.y + item.d));
      const [x, y] = window.AtolWorld.iso((left + right) / 2, (top + bottom) / 2, 0);
      return { nodes, riders, items, box: { x0: left, y0: top, x1: right, y1: bottom }, size: (right - left) * (bottom - top), origin: { svgOrigin: `${x} ${y}` } };
    }) };
  }
  // quem se agarra no móvel mais perto; os outros voam soltos
  const GRABS = new Set(["mesa", "sofa", "pingpong", "fliperama", "planta", "lanche"]);
  // Tudo se solta, fica boiando e pousa quicando. "way" é 1 subindo e -1 descendo.
  // "crew" é quem pode estar na sala. Cada um atua conforme o que estava fazendo (voo.js);
  // com "live" quem chama toca a atuação à parte, para ela terminar depois da viagem.
  function float(room, duration, way = 1, crew = [], live) {
    const tl = line(), rise = Math.min(.45, duration * .4), land = Math.max(rise + .15, duration - .1);
    const voo = window.AtolVoo;
    const aboard = crew.filter((actor) => actor.floor === room && !actor.hold);
    const doing = new Map(aboard.map((actor) => [actor, actor.pet ? "bicho" : live?.doing?.(actor) ?? voo?.doing(actor) ?? "solto"]));
    const { groups, alone } = bundles(room, aboard, new Set(aboard.filter((actor) => !actor.pet && !GRABS.has(doing.get(actor)) && !actor.sit)));
    // a mesma subida, queda e quique para o móvel e para quem vai nele
    function toss(targets, key, high, lean, stretch, at, fall, mass) {
      const pose = (y, sx, sy, rotation) => ({ [key]: y, ...(stretch ? { scaleX: sx, scaleY: sy } : {}), ...(rotation === undefined ? {} : { rotation }) });
      const turns = key === "y";
      tl.fromTo(targets, { ...pose(0, 1, 1, turns ? 0 : undefined), ...(stretch?.origin ?? {}) }, { ...pose(-high, .97, 1.05, turns ? lean : undefined), duration: rise, ease: "back.out(1.5)" }, at)
        .to(targets, { ...pose(-high - 14 * way, 1, 1, turns ? -lean * .7 : undefined), duration: Math.max(.1, land - rise - at), ease: "sine.inOut" }, at + rise)
        .to(targets, { ...pose(0, 1, 1, turns ? 0 : undefined), duration: .28 + mass * .03, ease: "power2.in" }, fall)
        .to(targets, { ...pose(0, 1.08, .86), duration: .08 }, ">")
        .to(targets, { ...pose(-high * .16, .98, 1.03), duration: .14, ease: "power2.out" }, ">")
        .to(targets, { ...pose(0, .98, 1.03), duration: .13, ease: "power2.in" }, ">")
        .to(targets, { ...pose(0, 1, 1), duration: .2, ease: "elastic.out(1, .4)" }, ">");
    }
    // o relógio de cada um que voa, para a atuação acompanhar
    const flights = [];
    groups.forEach(({ nodes, riders, items, size, origin }, i) => {
      const mass = Math.min(5, Math.max(.3, size)), carries = riders.length > 0;
      // com gente em cima, sobe reto e sem esticar, para ninguém desencaixar do lugar
      const high = carries ? 34 + ((i * 37) % 22) : (52 + ((i * 37) % 46)) / Math.pow(mass, .45);
      const lean = carries || size > 4 ? 0 : (((i * 53) % 31) - 15) / Math.sqrt(mass);
      const at = (i % 9) * .02 + mass * .025, fall = land + (i % 7) * .02, touch = fall + .28 + mass * .03;
      toss(nodes, "y", high, lean, carries ? null : { origin }, at, fall, mass);
      for (const actor of riders) { toss(actor, "ride", high, 0, null, at, fall, mass); flights.push({ actor, high, fall, touch }); }
      // a sombra do móvel encolhe enquanto ele está no alto
      const shades = items.map((item) => item.shadow).filter(Boolean);
      if (shades.length) tl.fromTo(shades, { scale: 1, opacity: .26, transformOrigin: "50% 50%" }, { scale: .62, opacity: .12, duration: rise, ease: "power2.out" }, at)
        .to(shades, { scale: 1, opacity: .26, duration: .28, ease: "power2.in" }, touch - .28);
    });
    // quem está longe de tudo vai sozinho
    alone.forEach((actor, i) => {
      const high = 40 + (i % 3) * 14, at = i * .04, fall = land + i * .03;
      toss(actor, "ride", high, 0, null, at, fall, .5);
      flights.push({ actor, high, fall, touch: fall + .295 });
    });
    flights.forEach(({ actor, high, fall, touch }, i) => {
      const timing = { rise, fall, touch, high, act: actor.pet ? undefined : doing.get(actor), variant: (live?.turn ?? 0) + i };
      if (live) return live.play(actor, timing);
      const part = voo?.act(actor, timing);
      if (part) tl.add(part.timeline.paused(false), 0);
    });
    return tl;
  }

  // chegou: o andar inteiro quica de leve
  function settle(tl, room, at) {
    tl.to(room.cam, { y: FULL.y + 14, duration: .13, ease: "power2.out" }, at).to(room.cam, { y: FULL.y, duration: .45, ease: "back.out(3)" }, at + .13);
  }

  // A sala se monta: piso em onda, paredes sobem, móveis caem no lugar.
  function build(room) {
    const tl = line(), q = (selector) => Array.from(room.node.querySelectorAll(selector));
    tl.fromTo(q(".tile"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .4, ease: "back.out(2)", stagger: { each: .003 } }, 0)
      .fromTo(room.node.querySelector(".walls"), { y: 50 }, { y: 0, duration: .6, ease: "back.out(1.4)" }, 0)
      .fromTo(q(".prop"), { y: -90 }, { y: 0, duration: .55, ease: "bounce.out", stagger: .02 }, .1);
    return tl;
  }

  /* ---------- luz, hora e clima ---------- */
  function time(ui, town, built, mode, duration = .9) {
    const tl = line();
    const day = mode === "day", dusk = mode === "dusk";
    const nights = built.map((room) => room.night), glows = built.flatMap((room) => Array.from(room.node.querySelectorAll(".glow")));
    tl.to(ui.day, { opacity: day ? 1 : 0, duration }, 0).to(ui.dusk, { opacity: dusk ? 1 : 0, duration }, 0)
      .to(town.heavens.querySelectorAll(".star"), { attr: { r: day || dusk ? 0 : 1.4 }, duration }, 0)
      .to(town.heavens.querySelector(".moon"), { opacity: day || dusk ? 0 : 1, duration }, 0)
      .to(town.heavens.querySelector(".sun"), { opacity: day || dusk ? 1 : 0, y: dusk ? 180 : 0, duration }, 0);
    // sem prédio aberto não há salas para iluminar
    if (built.length) tl.to(glows, { attr: { opacity: day ? .08 : dusk ? .2 : .3 }, duration }, 0)
      .to(nights, { attr: { opacity: 0 }, duration }, 0);
    return tl;
  }
  // luzes apagadas: só sobram os monitores
  function dark(room, on) {
    return line().to(room.night, { attr: { opacity: on ? .82 : 0 }, duration: .3 }, 0).to(room.node.querySelectorAll(".halo"), { attr: { opacity: on ? .85 : 0 }, duration: .4 }, .1);
  }
  function weather(svg) {
    const g = el("g", { class: "rain", opacity: 0, "pointer-events": "none" }, svg);
    const drops = el("g", { class: "drops" }, g);
    for (let i = 0; i < 220; i++) {
      const x = (i * 277) % 1760 - 60, y = (i * 131) % 900;
      for (const shift of [0, -900]) el("path", { d: `M${x} ${y + shift}l-7 24`, stroke: "#b9d4ff", "stroke-width": 1.6, opacity: .25 + (i % 5) * .08 }, drops);
    }
    el("rect", { class: "bolt", width: 1600, height: 900, fill: "#dfe8ff", opacity: 0 }, g);
    return g;
  }
  function rain(layer, seconds = 18) {
    const tl = line();
    tl.fromTo(layer.querySelector(".drops"), { y: 0, x: 0 }, { y: 900, x: -262, duration: .9, ease: "none", repeat: Math.floor(seconds / .9) }, 0);
    for (let at = 2.2; at < seconds; at += 6.4) tl.fromTo(layer.querySelector(".bolt"), { opacity: 0 }, { opacity: .5, duration: .06, yoyo: true, repeat: 3 }, at);
    return tl;
  }

  /* ---------- elenco ---------- */
  function show(actor, on) {
    actor.node.style.display = on ? "" : "none";
    actor.above.style.display = on ? "" : "none";
    actor.node.setAttribute("opacity", on ? 1 : 0);
    actor.above.setAttribute("opacity", on ? 1 : 0);
  }

  /* ---------- acontecimentos ---------- */
  // Aprovação: escurece, desce um facho, a pessoa levanta a mão (a câmera é à parte).
  function approval(room, actor) {
    const tl = line(), [x, y] = iso(actor.gx, actor.gy, 0);
    const beamShape = el("path", { class: "mark", d: `M${x - 22} ${y - 330}h44l56 330h-156z`, fill: "#ffd36e", opacity: 0, "pointer-events": "none" }, room.air);
    const ring = el("ellipse", { class: "mark", cx: x, cy: y, rx: 40, ry: 20, fill: "none", stroke: "#ffd36e", "stroke-width": 4, opacity: 0 }, room.air);
    tl.to(room.night, { attr: { opacity: .62 }, duration: .4 }, 0).to(beamShape, { opacity: .26, duration: .3 }, .2)
      .fromTo(ring, { opacity: 1, scale: .4, transformOrigin: "50% 50%" }, { opacity: 0, scale: 2.4, duration: .8, repeat: 3 }, .3)
      .set(actor, { back: 0, sit: 0, moving: 0, mood: 2 }, 0).to(actor, { armR: -170, duration: .25 }, .2).to(actor, { armR: -130, duration: .2, yoyo: true, repeat: 17 }, .45);
    life.say(tl, actor, "alert", .3, 3);
    tl.set({}, {}, 4.2);
    return tl;
  }
  function calm(room) {
    const tl = line().to(room.night, { attr: { opacity: 0 }, duration: .5 }, 0), marks = room.air.querySelectorAll(".mark");
    if (marks.length) tl.to(marks, { opacity: 0, duration: .3 }, 0);
    return tl;
  }

  // Foguete: contagem, tremor, a câmera acompanha a subida e volta.
  function launch(room) {
    const tl = line();
    const rocket = room.node.querySelector(".rocket"), flame = room.node.querySelector(".flame");
    const [x, y] = iso(9, 3, 8);
    tl.to(room.cam, { ...closeUp([9, 3], 1.75, [800, 560]), duration: .8, ease: "power2.inOut" }, 0);
    ["3", "2", "1"].forEach((digit, i) => {
      const number = el("text", { x, y: y - 190, "text-anchor": "middle", "font-size": 76, "font-weight": 900, fill: "#ffd36e", opacity: 0, "data-layout-ignore": "" }, room.air);
      number.textContent = digit;
      tl.fromTo(number, { opacity: 1, scale: 2, transformOrigin: "50% 50%" }, { opacity: 0, scale: .6, duration: .6, ease: "power2.in" }, i * .6);
    });
    tl.set(rocket, { opacity: 1, y: 0 }, 0)
      .fromTo(flame, { opacity: 0, scaleY: .3, transformOrigin: "50% 0%" }, { opacity: 1, scaleY: 1.3, duration: .09, yoyo: true, repeat: 25 }, 1)
      .to(rocket, { x: 3, duration: .04, yoyo: true, repeat: 21 }, 1.1)
      .to(room.node, { x: 7, y: 4, duration: .05, yoyo: true, repeat: 15 }, 1.8)
      .set(flame, { opacity: 1 }, 1.9)
      .to(rocket, { y: -900, x: 0, duration: 1.8, ease: "power3.in" }, 1.9)
      .to(room.cam, { y: "+=420", duration: 1.5, ease: "power2.in" }, 2.1)
      .to(room.cam, { ...FULL, duration: 1, ease: "power2.inOut" }, 3.8);
    for (let i = 0; i < 40; i++) {
      const size = 12 + (i % 4) * 6;
      const puff = el("rect", { x: x - size / 2, y: y + 4 - size / 2, width: size, height: size, fill: i % 4 ? "#e8e2f0" : "#ffcf9a", opacity: 0, "shape-rendering": "crispEdges" }, room.air);
      tl.fromTo(puff, { x: 0, y: 0, opacity: .85, scale: .5, transformOrigin: "50% 50%" }, { x: ((i * 53) % 300) - 150, y: ((i * 17) % 70) - 24, scale: 2, opacity: 0, duration: 1.4, ease: "power2.out" }, 1.8 + i * .032);
    }
    tl.set(rocket, { opacity: 0 }, 3.8).set(rocket, { y: 0 }, 3.9).set(flame, { opacity: 0 }, 3.9).to(rocket, { opacity: 1, duration: .6 }, 4.8);
    return tl;
  }

  function confetti(parent, [x, y]) {
    const tl = line(), colors = ["#ffb27a", "#8ff0c4", "#86c8ff", "#ff8fa3", "#ffd36e", "#b7a6ff"];
    for (let i = 0; i < 70; i++) {
      const angle = i * 2.399963, reach = 50 + (i * 41) % 200;
      const bit = el("rect", { x: -4, y: -4, width: 6 + (i % 3) * 3, height: 6 + (i % 3) * 3, fill: colors[i % colors.length], opacity: 0, "pointer-events": "none" }, parent);
      tl.fromTo(bit, { x, y, opacity: 1 }, { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach * .6 - 60, rotation: 300, duration: .6, ease: "expo.out" }, (i % 8) * .012)
        .to(bit, { y: `+=${120 + (i % 5) * 22}`, rotation: 600, opacity: 0, duration: 1, ease: "power2.in" }, .65);
    }
    return tl;
  }

  // Trabalho passando de um andar a outro, no prédio aberto.
  function traffic(layer, from, to, color) {
    const a = slot(from), b = slot(to);
    return life.packet(layer, [a.x, a.y - 20], [b.x, b.y - 20], color, { lift: 50, glyph: "note" });
  }

  return { looks, gears, FULL, slot, closeUp, frame, cityLife, raise, intro, beam, open, tower, close, dive, rise, fly, float, build, time, dark, weather, rain, show, approval, calm, launch, confetti, traffic };
})();

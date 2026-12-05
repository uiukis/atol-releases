// As cenas do site: a abertura e as salas ao vivo, com o desenho do próprio Atol. Tudo
// timeline pausada, sem relógio nem sorteio, para a página e a composição HyperFrames
// tocarem a mesma coisa.
window.AtolPalco = (() => {
  const { AtolWorld: world, AtolActors: actors, AtolLife: life, AtolShow: show, AtolVida: vida, AtolWebMotion: motion } = window;
  const { el, iso } = world;
  const gsap = () => window.gsap;
  const line = (options) => gsap().timeline({ paused: true, defaults: { ease: "power2.out", immediateRender: false }, ...options });
  const div = (className, host) => host.appendChild(Object.assign(document.createElement("div"), { className }));
  // uma cor de casaco para cada ferramenta, como os telhados do mundo
  const TOOLS = { claude: ["#ffb27a", "Claude Code"], codex: ["#8ff0c4", "Codex"], cursor: ["#86c8ff", "Cursor"], sub: ["#b7a6ff", "Claude Code"] };

  /* ---------- o céu ---------- */
  const noise = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
  // estrelas em pixel, sempre nos mesmos lugares
  function ceu(host, count = 110) {
    return Array.from({ length: count }, (_, i) => {
      const star = div("star", host), size = i % 11 === 0 ? 4 : i % 3 === 0 ? 3 : 2;
      Object.assign(star.style, { left: `${(noise(i, 1) * 100).toFixed(2)}%`, top: `${(noise(i, 2) * 100).toFixed(2)}%`, width: `${size}px`, height: `${size}px`, background: ["#fff4ea", "#ffd36e", "#86c8ff", "#ff8fa3", "#fff4ea"][i % 5] });
      return star;
    });
  }

  /* ---------- peças de cenário ---------- */
  const spec = (id) => world.rooms.find((entry) => entry.id === id);
  const room = (svg, id) => world.room(svg, spec(id));
  // a câmera da sala num ponto do chão
  function shot(floor, gx, gy, zoom, z = 50) {
    const [px, py] = iso(gx, gy, z);
    Object.assign(floor.cam, { s: zoom, x: 800 - zoom * (px - 790), y: 470 - zoom * (py - 435) });
  }
  const person = (floor, id, name, tool, at, extra = {}) => {
    const actor = actors.create(floor, { id, name, coat: TOOLS[tool][0], tool: TOOLS[tool][1], skin: "#f0bd96", hair: "#3b2418", gear: "none", ...extra }, at);
    // a camada do nome e do balão, que o elevador e as falas usam
    actor.above = actor.tag.parentNode;
    return actor;
  };
  const item = (floor, name) => floor.items.find((entry) => entry.name === name);
  const forever = (child) => child.repeat(-1).paused(false);
  const ambient = (tl, floor) => tl.add(forever(life.ambient(floor, 20)), 0).add(vida.ambient(floor, { film: true }).paused(false), 0);

  /* ---------- o prédio com agentes ---------- */
  const FLOORS = ["lobby", "code", "tests", "review", "lounge", "roof"];
  const CREW = [
    ["lobby", "Claude", "claude", 0, "long"], ["lobby", "Cursor", "cursor", 4, "cap"], ["code", "Codex", "codex", 0, "spiky"], ["code", "Claude", "claude", 4, "bun"],
    ["code", "Plan", "sub", 2, "beanie"], ["tests", "testes", "sub", 0, "bun"], ["tests", "Codex", "codex", 3, "cap"], ["review", "Explore", "sub", 0, "long"],
    ["review", "Cursor", "cursor", 1, "spiky"], ["lounge", "Codex", "codex", 2, "long"], ["lounge", "Claude", "claude", 4, "cap"], ["roof", "Claude", "claude", 0, "beanie"],
  ];
  function predio(svg, prefix = "p") {
    const floors = FLOORS.map((id) => room(svg, id));
    const shelf = document.createElement("div");
    for (let i = 0; i < floors.length; i++) shelf.appendChild(document.createElement("i")).className = "tag-floor " + (i % 2 ? "r" : "l");
    const ui = { shelf, shaft: el("rect"), streaks: el("rect") };
    const live = line();
    floors.forEach((floor) => ambient(live, floor));
    const crew = CREW.map(([id, name, tool, index, style], i) => {
      const floor = floors[FLOORS.indexOf(id)], spot = floor.spec.spots[index];
      const actor = person(floor, prefix + i, name, tool, spot.at, { style });
      // no voo, cada um reage conforme o que se faz neste lugar
      Object.assign(actor, { act: spot.act, spot });
      live.add(forever(life.perform(actor, spot)), (i % 4) * .3);
      return { actor, floor };
    });
    const aboard = crew.map((member) => member.actor);
    // uma volta pelos andares; quem toca monta outra quando esta acaba
    function visita() {
      // os enfeites da volta anterior saem antes de montar os desta
      for (const floor of floors) window.AtolVoo.clear(floor);
      const tour = line();
      tour.flights = [];
      // durante cada viagem a vida dos andares para: quem manda no boneco é a atuação
      const chain = (child, hold) => {
        const from = tour.duration() + hold, to = from + child.duration();
        tour.add(child.paused(false), from);
        tour.flights.push([from, to]);
      };
      chain(show.dive(ui, floors, 1, aboard), 1.8);
      chain(show.fly(ui, floors, 1, 2, aboard), 2.8);
      chain(show.fly(ui, floors, 2, 0, aboard), 2.8);
      chain(show.fly(ui, floors, 0, 5, aboard), 2.8);
      chain(show.rise(ui, floors, 5, aboard), 2.8);
      tour.to({}, { duration: .6 });
      return tour;
    }
    return { floors, crew, aboard, live, ui, visita, intro: () => show.tower(ui, floors) };
  }

  /* ---------- a abertura ---------- */
  // O lobby se monta no escuro, os agentes chegam, a câmera recua, os outros andares voam
  // para formar o prédio e a marca cai em cima. No fim o próprio prédio vai para o lugar
  // dele na página: não há corte entre a abertura e o site.
  // "stage" é a caixa do prédio; "from" a leva ao centro da tela e "to" leva a marca ao topo.
  function abertura(host, { building, stage, name, from, to }) {
    const sky = div("ab-sky", host), stars = ceu(sky, 130);
    const flash = div("ab-flash", host), center = div("ab-center", host), ring = div("ab-ring", center), ring2 = div("ab-ring", center);
    const logo = div("ab-logo", center), tag = div("ab-tag", center);
    logo.innerHTML = name;
    const words = "o mundo dos seus agentes".split(" ").map((text) => tag.appendChild(Object.assign(document.createElement("span"), { textContent: text })));
    const sparks = Array.from({ length: 46 }, (_, i) => {
      const spark = div("ab-spark", center), size = 6 + (i % 4) * 4;
      Object.assign(spark.style, { width: `${size}px`, height: `${size}px`, margin: `${-size / 2}px`, background: ["#ffb27a", "#8ff0c4", "#86c8ff", "#ffd36e", "#ff8fa3", "#fff4ea"][i % 6] });
      return spark;
    });
    const [lobby, ...others] = building.floors;
    const crew = building.crew.filter((member) => member.floor === lobby).map((member) => member.actor);
    const skins = crew.flatMap((actor) => [actor.node, actor.tag.parentNode]);
    const close = { x: 800, y: 465, s: 1.42 };
    gsap().set(stage, { ...from, transformOrigin: "50% 50%" });
    gsap().set(building.floors.map((floor) => floor.frame), { opacity: 0 });
    gsap().set(skins, { opacity: 0 });
    Object.assign(lobby.cam, close);

    const tl = line();
    tl.fromTo(stars, { opacity: 0, scale: 0 }, { opacity: (i) => .35 + noise(i, 3) * .65, scale: 1, duration: .5, stagger: { each: .006, from: "random" } }, 0)
      .to(lobby.frame, { opacity: 1, duration: .2 }, .15)
      .add(show.build(lobby).paused(false), .15)
      .fromTo(lobby.cam, { s: 1.18 }, { s: close.s, duration: 2, ease: "power1.out", immediateRender: false }, .15);
    crew.forEach((actor, i) => {
      const at = 1.15 + i * .22;
      tl.set([actor.node, actor.tag.parentNode], { opacity: 1 }, at).add(vida.arrive(actor, { film: true }).paused(false), at)
        .add(motion.gesture(actor, i ? "party" : "wave").paused(false), at + .45);
    });
    // a câmera recua e o prédio se forma
    tl.to(lobby.cam, { ...show.slot(0), duration: 1, ease: "expo.inOut" }, 2.35);
    others.forEach((floor, k) => {
      const i = k + 1, home = show.slot(i), side = i % 2 ? 1 : -1, at = 2.6 + k * .12;
      tl.set(floor.frame, { opacity: 1 }, at).fromTo(floor.cam, { x: home.x + side * 1500, y: home.y - 240, s: .8 }, { ...home, duration: .85, ease: "back.out(1.25)", immediateRender: false }, at);
    });
    // a marca cai em cima, com impacto
    tl.to(stage, { opacity: .22, duration: .35 }, 3.75)
      .fromTo(logo, { scale: 4.2, opacity: 0, rotation: -7 }, { scale: 1, opacity: 1, rotation: 0, duration: .38, ease: "power4.in", immediateRender: true }, 3.75)
      .fromTo(flash, { opacity: .75 }, { opacity: 0, duration: .55 }, 4.13)
      .fromTo(center, { y: 0 }, { keyframes: [{ y: 16, duration: .05 }, { y: -11, duration: .06 }, { y: 7, duration: .06 }, { y: -3, duration: .06 }, { y: 0, duration: .06 }] }, 4.13)
      .to(logo, { keyframes: [{ scaleX: 1.12, scaleY: .86, duration: .08 }, { scaleX: 1, scaleY: 1, duration: .5, ease: "elastic.out(1, .35)" }] }, 4.13)
      .fromTo(ring, { scale: .1, opacity: 1 }, { scale: 3.4, opacity: 0, duration: .75 }, 4.13)
      .fromTo(ring2, { scale: .1, opacity: .8 }, { scale: 2.4, opacity: 0, duration: .8 }, 4.25);
    sparks.forEach((spark, i) => {
      const angle = (i / sparks.length) * Math.PI * 2 + noise(i, 4) * .3, far = 220 + noise(i, 5) * 420;
      tl.fromTo(spark, { x: 0, y: 0, opacity: 1, scale: 1, rotation: 0 }, { x: Math.cos(angle) * far, y: Math.sin(angle) * far * .62, opacity: 0, scale: .2, rotation: 270, duration: .85 + noise(i, 6) * .35, ease: "power3.out" }, 4.13);
    });
    tl.fromTo(words, { y: 34, opacity: 0, rotation: 8 }, { y: 0, opacity: 1, rotation: 0, duration: .4, ease: "back.out(2.6)", stagger: .07, immediateRender: true }, 4.35)
      // tudo vai para o seu lugar na página
      .to(words, { y: -18, opacity: 0, duration: .25, ease: "power2.in", stagger: .03 }, 5.55)
      .to(logo, { ...to, duration: .85, ease: "expo.inOut" }, 5.65)
      .to(stage, { x: 0, y: 0, scale: 1, opacity: 1, duration: .95, ease: "expo.inOut" }, 5.65)
      .to(sky, { opacity: 0, duration: .7, ease: "power1.inOut" }, 5.85)
      .to(logo, { opacity: 0, duration: .2 }, 6.4);
    return tl;
  }

  /* ---------- o passeio, andar por andar ---------- */
  // uma timeline só, que a rolagem leva de parada em parada; "legendas" acompanha cada andar e
  // "stops" diz os instantes em que ela pode descansar: o prédio, cada andar e o prédio de novo
  function passeio(building, captions) {
    const { floors, ui, aboard } = building, tl = line();
    for (const floor of floors) window.AtolVoo.clear(floor);
    gsap().set(captions, { opacity: 0, x: -60 });
    tl.add(show.tower(ui, floors).paused(false), 0);
    const stops = [1.65];
    let at = 1.7;
    floors.forEach((floor, i) => {
      const move = i ? show.fly(ui, floors, i - 1, i, aboard) : show.dive(ui, floors, 0, aboard);
      const length = move.duration();
      tl.add(move.paused(false), at);
      at += move.arrive;
      // a parada só vem depois que todo mundo se recompôs
      const caption = captions[i], stop = Math.max(at + .5, at - move.arrive + length + .15);
      tl.fromTo(caption, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: .35, ease: "back.out(1.8)", immediateRender: false }, at - .3)
        .fromTo(floor.cam, { s: show.FULL.s }, { s: show.FULL.s * 1.05, duration: .45, ease: "sine.out", immediateRender: false }, at + .03)
        .to(floor.cam, { s: show.FULL.s, duration: .22 }, stop + .02)
        .to(caption, { opacity: 0, x: 60, duration: .25, ease: "power2.in" }, stop + .02);
      stops.push(stop);
      at = stop + .28;
    });
    tl.add(show.rise(ui, floors, floors.length - 1, aboard).paused(false), at).to({}, { duration: .1 });
    stops.push(tl.duration());
    tl.stops = stops;
    return tl;
  }
  const flying = (tl, time) => tl.flights.some(([from, to]) => time > from && time < to);

  /* ---------- pede permissão ---------- */
  // o agente larga o balcão, a luz cai nele, o cartão chega e a resposta solta a festa
  function pede(svg, card) {
    const floor = room(svg, "lobby");
    // a câmera um pouco ao lado, para o cartão não cobrir quem pede
    shot(floor, 7.7, 7.1, 1.65);
    const agent = person(floor, "va", "Claude", "claude", [10.4, 8.6], { style: "long" });
    const other = person(floor, "vb", "Codex", "codex", [3.6, 9.4], { style: "cap" });
    Object.assign(other, { face: 1 });
    const allow = card.querySelector("[data-allow]");
    gsap().set(card, { opacity: 0 });
    const tl = line({ repeat: -1 });
    ambient(tl, floor);
    agent.plan = [10.4, 8.6];
    life.walk(tl, agent, [6.6, 8.2], .3);
    const near = tl.recent().endTime();
    // o facho e o anel são desenhados onde o agente está na hora: monta com ele já no destino
    Object.assign(agent, { gx: 6.6, gy: 8.2 });
    const alarm = show.approval(floor, agent);
    Object.assign(agent, { gx: 10.4, gy: 8.6 });
    tl.add(alarm.paused(false), near)
      .fromTo(card, { opacity: 0, y: 40, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: "back.out(2)" }, near + .7)
      .to(allow, { scale: 1.14, duration: .3, yoyo: true, repeat: 3, ease: "sine.inOut" }, near + 1.8)
      .to(allow, { keyframes: [{ scale: .86, duration: .1 }, { scale: 1, duration: .45, ease: "elastic.out(1.2, .4)" }] }, near + 3.3)
      .to(card, { opacity: 0, y: -30, scale: .9, duration: .35, ease: "power2.in" }, near + 3.75)
      .add(show.calm(floor).paused(false), near + 4)
      .add(motion.gesture(agent, "party").paused(false), near + 4.1)
      .add(vida.react(agent, "party", { film: true }).paused(false), near + 4.1)
      .add(motion.gesture(other, "heart").paused(false), near + 4.7);
    life.walk(tl, agent, [10.4, 8.6], near + 6.2);
    tl.set(agent, { face: -1, back: 0 }, ">").to({}, { duration: .6 });
    tl.floor = floor;
    return tl;
  }

  /* ---------- a mesa ---------- */
  function mesa(svg) {
    const floor = room(svg, "code"), spot = floor.spec.spots[1];
    const worker = person(floor, "vm", "Codex", "codex", spot.at, { style: "cap", hat: "#e8554d" });
    const parts = floor.items.filter((entry) => !entry.solid && entry.node.classList.contains("prop") && Math.abs(entry.x + entry.w / 2 - spot.at[0]) < .6 && Math.abs(entry.y + entry.d / 2 - spot.at[1]) < .8).sort((a, b) => a.y - b.y);
    const toward = world.facing(0, 1), height = toward ? 19 : 13;
    worker.chair = { at: spot.at, height, from: spot.at, nodes: parts.map((entry) => entry.node).reverse(), behind: toward };
    Object.assign(worker, { back: 1, face: 1, perch: 1, lift: height, sit: 1, armL: -62, armR: -62 });
    actors.sort(floor);
    shot(floor, spot.at[0], spot.at[1] - .4, 1.95);
    const tl = line({ repeat: -1 });
    ambient(tl, floor);
    tl.to(worker, { armL: -80, duration: .12, yoyo: true, repeat: 23 }, .2).to(worker, { armR: -76, duration: .1, yoyo: true, repeat: 15 }, .25)
      .to(worker, { armR: -34, duration: .3 }, 1.9).to(worker, { armR: -88, duration: .4, yoyo: true, repeat: 3 }, 2.25)
      .to(worker, { armR: -62, duration: .3 }, 3.9)
      .to(worker, { head: 5, duration: .5, yoyo: true, repeat: 1 }, 2.1)
      .fromTo(floor.node.querySelectorAll('.code-line[data-desk="' + spot.desk + '"]'), { opacity: .15 }, { opacity: 1, duration: .25, yoyo: true, repeat: 15, ease: "none", stagger: .12 }, 0)
      .add(life.say(gsap().timeline({ paused: true }), worker, "laptop", 0, .9).paused(false), 2.4)
      .add(vida.desk(worker, spot, { film: true }).paused(false), .3)
      .add(vida.desk(worker, spot, { film: true }).paused(false), 2.2)
      .to({}, { duration: .1 }, 4.3);
    tl.floor = floor;
    return tl;
  }

  /* ---------- subagentes ---------- */
  // o Chat pede ajuda, o elevador abre três vezes, cada um vai para o seu canto e depois volta
  function subagentes(svg) {
    const floor = room(svg, "code");
    shot(floor, 5.6, 8, 1.42);
    const boss = person(floor, "vs", "Claude", "claude", [6.4, 8.8], { style: "long" });
    const team = [["Explore", [3.4, 9.4], "spiky"], ["Plan", [5.2, 10.6], "bun"], ["testes", [8.8, 9], "beanie"]].map(([name, at, style], i) => ({ at, actor: person(floor, "vs" + i, name, "sub", at, { style }) }));
    const tl = line({ repeat: -1 });
    ambient(tl, floor);
    const skins = team.flatMap(({ actor }) => [actor.node, actor.above]);
    gsap().set(skins, { attr: { opacity: 0 } });
    tl.set(skins, { attr: { opacity: 0 } }, 0).add(motion.gesture(boss, "wave").paused(false), .2);
    team.forEach(({ actor, at }, i) => {
      const come = life.enter(actor, { at, face: i === 2 ? -1 : 1, act: "wait" });
      tl.add(come.paused(false), .7 + i * .9);
    });
    tl.add(motion.talk(boss, 1.6).paused(false), 5);
    team.forEach(({ actor }, i) => tl.add(motion.gesture(actor, ["heart", "party", "coffee"][i]).paused(false), 6 + i * .45));
    team.forEach(({ actor }, i) => tl.add(life.leave(actor).paused(false), 8.8 + i * .8));
    tl.to({}, { duration: .8 });
    tl.floor = floor;
    return tl;
  }

  /* ---------- o cenário responde ---------- */
  function objetos(svg) {
    const floor = room(svg, "lounge");
    const names = ["Rádio", "Fliperama", "Mesa de pingue-pongue"];
    const at = (thing) => {
      const [px, py] = iso(thing.x + thing.w / 2, thing.y + thing.d / 2, 40), zoom = 1.75;
      return { s: zoom, x: 800 - zoom * (px - 790), y: 470 - zoom * (py - 435) };
    };
    const things = names.map((name) => item(floor, name));
    Object.assign(floor.cam, at(things[0]));
    const tl = line({ repeat: -1 });
    ambient(tl, floor);
    things.forEach((thing, i) => {
      tl.to(floor.cam, { ...at(thing), duration: .7, ease: "power3.inOut" }, i * 2.4)
        .add(vida.use(floor, thing, { film: true }).paused(false), i * 2.4 + .5);
    });
    tl.to(floor.cam, { ...at(things[0]), duration: .7, ease: "power3.inOut" }, things.length * 2.4);
    tl.floor = floor;
    return tl;
  }

  /* ---------- cada um do seu jeito ---------- */
  function bonecos(svg) {
    const floor = room(svg, "roof");
    shot(floor, 6.4, 8.6, 2.05);
    const looks = [["Claude", "claude", "long", "none", "#f8d5bb", "#8a4b3a"], ["Codex", "codex", "beanie", "glasses", "#a96b45", "#1d1a24"], ["Cursor", "cursor", "bun", "phones", "#d99a6c", "#d9527c"], ["Plan", "sub", "cap", "glasses", "#7a4a2e", "#1d1a24"]];
    const crew = looks.map(([name, tool, style, extra, skin, hair], i) => person(floor, "vc" + i, name, tool, [3.8 + i * 1.75, 10.6 - i * 1.35], { style, extra, skin, hair }));
    const tl = line({ repeat: -1 });
    ambient(tl, floor);
    [["wave", 0], ["party", 1], ["heart", 2], ["coffee", 3], ["party", 0], ["wave", 2], ["heart", 1], ["party", 3]].forEach(([kind, who], i) => {
      tl.add(motion.gesture(crew[who], kind).paused(false), .4 + i * .9).add(vida.react(crew[who], kind, { film: true }).paused(false), .4 + i * .9);
    });
    tl.to({}, { duration: .5 }, 8.4);
    tl.floor = floor;
    return tl;
  }

  return { TOOLS, ceu, abertura, room, shot, person, predio, passeio, flying, pede, mesa, subagentes, objetos, bonecos };
})();

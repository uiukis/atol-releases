// O mundo, no mesmo isométrico das cidades: cada workspace é uma ilha e cada chat um
// prédio. Arraste para andar, use a roda para aproximar e clique numa ilha para entrar.
(() => {
  const { gsap, AtolStage, AtolWorld: world, AtolSprites: art, AtolWeather: weather, AtolPrefs: prefs, AtolMenu: menu, AtolIcons: icons } = window;
  const { el, pts } = world;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const map = $("map");
  const T = 22, H = 11, FLOOR = 15;
  const tools = { claude: { roof: "#ffb27a", name: "Claude Code" }, codex: { roof: "#8ff0c4", name: "Codex" }, cursor: { roof: "#86c8ff", name: "Cursor" } };
  const hash = (value) => [...value].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const short = (value, limit) => (value.length > limit ? value.slice(0, limit - 1) + "…" : value);
  const shade = (hex, amount) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * amount))).toString(16).padStart(2, "0")).join("");
  // ponto do chão do mapa -> tela. Girar roda cada ilha no próprio eixo: as ilhas não saem
  // do lugar, então nunca se sobrepõem (o arranjo é o mesmo em qualquer ângulo)
  let angle = 0, cos = 1, sin = 0, pivot = [0, 0];
  const turnTo = (value) => { angle = value; cos = Math.cos(value); sin = Math.sin(value); };
  const spin = (u, v) => [u * cos + v * sin, v * cos - u * sin];
  const turned = (u, v) => { const [a, b] = spin(u - pivot[0], v - pivot[1]); return [a + pivot[0], b + pivot[1]]; };
  const iso = (u, v, z = 0) => { const [a, b] = turned(u, v); return [(a - b) * T, (a + b) * H - z]; };
  const depth = (u, v) => { const [a, b] = turned(u, v); return a + b; };
  const poly = (parent, list, fill, extra = {}) => el("polygon", { points: pts(list), fill, ...extra }, parent);
  const text = (parent, x, y, content, size, fill, extra = {}) => { const node = el("text", { x, y, fill, "font-size": size, "font-weight": 750, "text-anchor": "middle", ...extra }, parent); node.textContent = content; return node; };

  // "islands" é o que está desenhado; "latest", o que o radar acabou de mandar
  let data = null, islands = [], latest = [], inside = null, painted = "";
  const camera = { x: 0, y: 0, zoom: 1 };
  let bounds = { x: -400, y: -300, w: 800, h: 600 };
  const buildings = new Map();

  /* ---------- onde cada coisa fica ---------- */
  function arrange() {
    const since = Number($("period").value) ? Date.now() - Number($("period").value) : 0;
    const spaces = data.workspaces.filter((space) => !prefs.get("hidden").includes(space.path)).map((space) => ({ ...space, chats: space.chats.filter((chat) => chat.updatedAt >= since && !prefs.get("off").includes(chat.source) && (!$("tool").value || chat.source === $("tool").value)) })).filter((space) => space.chats.length);
    const placed = [];
    // as maiores no centro; as outras ocupam os espaços em espiral
    for (const space of [...spaces].sort((a, b) => b.chats.length - a.chats.length || a.path.localeCompare(b.path))) {
      const columns = Math.ceil(Math.sqrt(space.chats.length));
      const side = Math.max(5, columns * 2.1 + 1.6);
      const free = (u, v) => placed.every((other) => Math.abs(other.u - u) > (other.side + side) / 2 + 6.4 || Math.abs(other.v - v) > (other.side + side) / 2 + 6.4);
      let u = 0, v = 0;
      for (let step = 0; !free(u, v); step++) {
        const angle = step * .5, reach = step * .32;
        // um pouco mais largo na diagonal que vira a horizontal da tela
        u = Math.cos(angle) * reach + Math.sin(angle) * reach * .5;
        v = Math.sin(angle) * reach - Math.cos(angle) * reach * .5;
      }
      const rows = Math.ceil(space.chats.length / columns);
      const chats = [...space.chats].sort((a, b) => a.id.localeCompare(b.id)).map((chat, i) => ({
        chat,
        u: u + ((i % columns) - (columns - 1) / 2) * 2.1,
        v: v + (Math.floor(i / columns) - (rows - 1) / 2) * 2.1,
        floors: Math.round(Math.min(7, 2 + Math.log2(1 + (chat.bytes || 0) / 400_000))),
        seed: hash(chat.id),
      }));
      placed.push({ space, u, v, side, chats });
    }
    return placed;
  }
  // só o que aparece no mapa: o resto mudar não obriga a redesenhar
  const signature = (list) => JSON.stringify(list.map((island) => [island.space.path, island.chats.map(({ chat, floors }) => [chat.source, chat.id, chat.state, chat.asking, floors, chat.title, chat.parent?.id, chat.subagents.filter((agent) => agent.state === "working").length])]));

  /* ---------- desenho ---------- */
  const div = (parent, name) => { const node = document.createElement("div"); node.className = name; parent.append(node); return node; };
  const layer = (parent, name) => { const node = el("svg", { class: name }); parent.append(node); return node; };
  // Bloco 3D: desenha os lados virados para a câmera, com luz conforme a direção.
  function block(parent, u, v, wide, z, tall, color, extra, top = color) {
    const g = el("g", extra, parent);
    const half = wide / 2;
    const corners = [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];
    const faces = [];
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([nu, nv], i) => {
      const [a, b] = spin(nu, nv);
      if (a + b <= .001) return;
      const face = [corners[i], corners[(i + 1) % 4]];
      // da esquerda para a direita na tela
      if (iso(...face[0])[0] > iso(...face[1])[0]) face.reverse();
      const light = .72 - (a - b) * .12;
      poly(g, [iso(...face[0], z + tall), iso(...face[1], z + tall), iso(...face[1], z), iso(...face[0], z)], shade(color, light));
      faces.push(face);
    });
    poly(g, corners.map((c) => iso(...c, z + tall)), top);
    return { g, faces };
  }

  let still = false;
  function tower(parent, entry) {
    const { chat, u, v, floors, seed } = entry;
    const accent = tools[chat.source].roof;
    const group = el("g", { class: "mini " + chat.state + (chat.asking ? " asking" : "") }, parent);
    const title = el("title", {}, group);
    title.textContent = `${chat.title} · ${tools[chat.source].name}`;
    const tall = floors * FLOOR;
    const shell = el("g", {}, group);
    const { faces } = block(shell, u, v, 1.25, 0, tall, chat.state === "idle" ? "#3d3366" : "#4a3d7a");
    // janelas em dois traçados só: acesas e apagadas
    let lit = "", off = "";
    faces.forEach(([a, b], f) => {
      for (let row = 0; row < floors; row++) for (let column = 0; column < 3; column++) {
        const at = (s, z) => iso(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, z);
        const s = .12 + column * .29, z = row * FLOOR + 4;
        const d = `M${at(s, z + 8)} L${at(s + .18, z + 8)} L${at(s + .18, z)} L${at(s, z)}Z`;
        const key = (seed >> ((row * 3 + column + f * 5) % 24)) & 7;
        if (chat.state === "working" ? key < 6 : chat.state === "waiting" ? key < 3 : key < 1) lit += d; else off += d;
      }
    });
    // o corpo e o telhado viram pixel art (menos durante o giro, para não engasgar)
    if (!still) window.AtolPixel.apply(shell, { px: 3 });
    el("path", { d: off, fill: "#181030" }, group);
    el("path", { class: "lights", d: lit, fill: chat.state === "waiting" ? "#ffd36e" : "#ffe3a8" }, group);
    const hat = el("g", {}, group);
    block(hat, u, v, 1.42, tall, 5, accent);
    block(hat, u, v, .6, tall + 5, 6, "#3a2f60");
    if (!still) window.AtolPixel.apply(hat, { px: 3 });
    const [x, y] = iso(u, v, tall + 10);
    el("path", { d: `M${x} ${y}v-14`, stroke: "#8d93ac", "stroke-width": 1.6 }, group);
    el("circle", { class: "beacon", cx: x, cy: y - 16, r: 3.6, fill: chat.asking ? "#ff5f7a" : chat.state === "working" ? "#8ff0c4" : chat.state === "waiting" ? "#ffd36e" : "#6b5f8a" }, group);
    if (chat.state === "working" || chat.asking) el("ellipse", { class: "ring", cx: x, cy: y - 16, rx: 14, ry: 7, fill: "none", stroke: chat.asking ? "#ff5f7a" : "#8ff0c4", "stroke-width": 2 }, group);
    // subagentes trabalhando: cubinhos em volta
    chat.subagents.filter((agent) => agent.state === "working").slice(0, 5).forEach((agent, i) => {
      const [cx, cy] = iso(u + Math.cos(i * 1.7) * 1.15, v + Math.sin(i * 1.7) * 1.15, tall * .7 + i * 4);
      poly(group, [[cx, cy - 5], [cx + 7, cy - 1.500], [cx, cy + 2], [cx - 7, cy - 1.500]], "#8ff0c4", { class: "helper" });
      poly(group, [[cx - 7, cy - 1.500], [cx, cy + 2], [cx, cy + 8], [cx - 7, cy + 4.500]], "#5fbf99", { class: "helper" });
      poly(group, [[cx + 7, cy - 1.500], [cx, cy + 2], [cx, cy + 8], [cx + 7, cy + 4.500]], "#46997a", { class: "helper" });
    });
    return { node: group, top: [x, y - 16], accent };
  }

  function islandShape(parent, island, signs) {
    const { u, v, side } = island;
    pivot = [u, v];
    const g = el("g", { class: "island", tabindex: 0, role: "button", "aria-label": `${island.space.name}: ${plural(island.chats.length, "chat", "chats")}` }, parent);
    const body = el("g", { class: "float" }, g);
    const at = (a, b, z = 0) => iso(u + a, v + b, z);
    const square = (grow, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * (side / 2 + grow), b * (side / 2 + grow), z));
    // espuma na água, pedra, terra, areia e grama
    const foam = el("g", { class: "foam" }, body);
    const ring = square(.55, -40);
    el("polyline", { class: "land", points: pts([...ring, ring[0]]), fill: "none", stroke: "#dff4ff", "stroke-width": 6, opacity: .75 }, foam);
    if (!still) window.AtolPixel.apply(foam, { px: 3, outline: false });
    block(body, u, v, side * .86, -40, 16, "#8a7a96", { class: "land" });
    block(body, u, v, side, -24, 16, "#a2714d", { class: "land" });
    block(body, u, v, side + .45, -8, 4, "#e8d19a", { class: "land" });
    block(body, u, v, side, -4, 4, "#5fb866", { class: "land" }, "#79c96a");
    if (!still) { const base = el("g", {}, body); base.append(...Array.from(body.querySelectorAll(":scope > g.land"))); window.AtolPixel.apply(base, { px: 3 }); }
    const ground = el("g", { class: "land" }, body);
    const reach = side / 2 - .5;
    // caminhos de areia entre os prédios
    for (let line = -reach + 1.05; line < reach; line += 2.1) {
      el("path", { d: `M${at(-reach, line)} L${at(reach, line)}`, stroke: "#e8d19a", "stroke-width": 7, fill: "none", opacity: .85 }, ground);
      el("path", { d: `M${at(line, -reach)} L${at(line, reach)}`, stroke: "#e8d19a", "stroke-width": 7, fill: "none", opacity: .85 }, ground);
    }
    // manchas de grama escura, sempre nos mesmos lugares
    const seed = hash(island.space.path);
    for (let i = 0; i < Math.min(26, side * 3); i++) {
      const [x, y] = at((((seed >>> (i % 13)) + i * 53) % 100) / 100 * side - side / 2, (((seed >>> (i % 7)) + i * 31) % 100) / 100 * side - side / 2);
      art.put(ground, i % 5 === 4 ? "flowers" : "tuft", x, y, 1.1);
    }
    // o que fica em pé: árvores na beirada e prédios no meio, pintados de trás para a frente
    const things = island.chats.map((entry) => ({ u: entry.u, v: entry.v, draw: () => {
      const made = tower(body, entry);
      buildings.set(entry.chat.source + ":" + entry.chat.id, { ...made, island, entry });
    } }));
    const edge = side / 2 - .42, count = Math.max(4, Math.round(side * 1.15));
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count * 4, w = Math.floor(t), s = (t - w) * 2 - 1;
      const [a, b] = [[s, -1], [1, s], [-s, 1], [-1, -s]][w % 4].map((n) => n * edge);
      const kind = ["tree", "pine", "tree", "bush", "rock", "pine"][(seed + i * 7) % 6];
      things.push({ u: u + a, v: v + b, draw: () => {
        const [x, y] = at(a, b);
        art.shadow(body, x, y, kind === "bush" || kind === "rock" ? 9 : 12).classList.add("land");
        art.put(body, kind, x, y + 1, kind === "tree" || kind === "pine" ? 1.7 : 1.3, { class: "land" + (kind === "tree" || kind === "pine" ? " sway" : "") });
      } });
    }
    for (const [a, b] of [[-1, -1], [1, 1]]) things.push({ u: u + a * (edge - .5), v: v + b * edge, draw: () => { const [x, y] = at(a * (edge - .5), b * edge); art.put(body, "lamp", x, y, 1.5, { class: "lamp" }); } });
    things.sort((a, b) => depth(a.u, a.v) - depth(b.u, b.v)).forEach((thing) => thing.draw());
    // placa na frente da ilha
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at((a * side) / 2, (b * side) / 2));
    const low = corners.reduce((best, c) => (c[1] > best[1] ? c : best));
    const working = island.chats.filter((b) => b.chat.state === "working").length, waiting = island.chats.filter((b) => b.chat.state === "waiting").length;
    const meta = [plural(island.chats.length, "chat", "chats"), working && `${working} trabalhando`, waiting && `${waiting} esperando`].filter(Boolean).join(" · ");
    const name = short(island.space.name, 24), wide = Math.max(name.length * 10.5, meta.length * 6.6) + 30;
    const sign = el("g", { class: "sign" }, signs);
    island.sign = sign;
    el("rect", { x: low[0] - wide / 2, y: low[1] + 14, width: wide, height: 48, rx: 14, fill: "#1b1330", stroke: tools[island.chats[0].chat.source].roof, "stroke-width": 1.6 }, sign);
    text(sign, low[0], low[1] + 35, name, 17, "#fff4ea");
    text(sign, low[0], low[1] + 52, meta, 11.500, "#bfaec4", { "font-weight": 550 });
    island.node = g;
    island.body = body;
    return g;
  }

  function draw(arriving, moving) {
    still = Boolean(moving);
    if (!moving) painted = signature(islands);
    buildings.clear();
    map.replaceChildren();
    const sea = layer(map, "sea"), world_ = div(map, "world"), signs = div(map, "signs");
    // de trás para a frente, como estão no lugar
    const order = [...islands].sort((a, b) => a.u + a.v - (b.u + b.v));
    for (const island of order) {
      const holder = div(world_, "isle");
      const art_ = layer(holder, "art"), name = layer(signs, "plate");
      islandShape(art_, island, name);
      Object.assign(island, { holder, svg: art_, plate: name });
      // pontes pontilhadas entre um chat e o que saiu dele (só dentro da ilha)
      for (const { entry, top, accent, island: home } of buildings.values()) {
        const parent = entry.chat.parent;
        const from = home === island && parent && ["fork", "launch"].includes(parent.via) && buildings.get(entry.chat.source + ":" + parent.id);
        if (!from || from.island !== island) continue;
        const high = Math.min(from.top[1], top[1]) - 46;
        el("path", { class: "link", d: `M${from.top}Q${(from.top[0] + top[0]) / 2} ${high} ${top}`, fill: "none", stroke: accent, "stroke-width": 2.5, "stroke-dasharray": "3 9", "shape-rendering": "crispEdges" }, island.node);
      }
    }
    // cada camada tem o tamanho exato do que desenha
    const measure = (target, root, grow) => {
      const box = root.getBBox();
      target.box = { x: box.x - grow, y: box.y - grow, w: box.width + grow * 2, h: box.height + grow * 2 };
      target.setAttribute("viewBox", `${target.box.x} ${target.box.y} ${target.box.w} ${target.box.h}`);
    };
    for (const island of islands) { measure(island.svg, island.node, 14); measure(island.plate, island.sign, 6); }
    const all = islands.map((island) => island.svg.box);
    const left = Math.min(...all.map((b) => b.x)), top = Math.min(...all.map((b) => b.y));
    bounds = { x: left, y: top, w: Math.max(...all.map((b) => b.x + b.w)) - left || 800, h: Math.max(...all.map((b) => b.y + b.h)) - top + 40 || 600 };
    // o mar: ondas em duas camadas que se revezam, sem repintar
    for (const side of [0, 1]) {
      const waves = el("g", { class: "waves w" + side }, sea);
      for (let i = side; i < 150; i += 2) {
        const x = ((i * 613) % 2600) - 1300, y = ((i * 337) % 1600) - 800;
        el("path", { d: `M${x} ${y}h10v-3h12v3h10`, stroke: "#d6f1ff", "stroke-width": 3, fill: "none", opacity: .6, "shape-rendering": "crispEdges" }, waves);
      }
    }
    for (const [x, y] of [[-700, -330], [-120, 520], [620, 180], [-900, 80]]) art.put(sea, "rock", x, y, 3, { class: "land" });
    for (const node of map.querySelectorAll(".land")) art.tint(node, weather.state.rain ? "rain" : weather.state.time);
    pulses();
    aim();
    if (!moving) animate(arriving);
  }

  // as ilhas boiam (CSS, cada uma na sua camada) e a vida de dentro dá passos curtos,
  // uma ilha por vez: só aquela camada pequena é repintada
  function animate(arriving) {
    if (reduced || !arriving) return;
    islands.forEach((island, i) => {
      gsap.fromTo(island.holder, { y: -620, opacity: 0 }, { y: 0, opacity: 1, duration: .9, delay: i * .07, ease: "bounce.out" });
      gsap.fromTo(island.plate, { opacity: 0 }, { opacity: 1, duration: .3, delay: .8 + i * .07 });
      gsap.fromTo(island.body.querySelectorAll(".mini"), { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: .5, delay: .6 + i * .07, stagger: .035, ease: "back.out(2.4)" });
    });
  }
  let tick = 0;
  setInterval(() => {
    if (reduced || inside || document.hidden || !islands.length) return;
    const island = islands[tick % islands.length];
    const frame = Math.floor(tick / islands.length) % 2;
    tick++;
    if (!island.body?.isConnected) return;
    // árvores balançam, janelas acendem e apagam, ajudantes sobem e descem
    for (const tree of island.body.querySelectorAll(".sway")) tree.setAttribute("transform", frame ? "skewX(4)" : "");
    const panes = island.body.querySelectorAll(".lights");
    for (let i = 0; i < panes.length; i++) panes[i].setAttribute("opacity", (i + Math.floor(tick / islands.length)) % 3 ? 1 : .55);
    for (const helper of island.body.querySelectorAll(".helper")) helper.setAttribute("transform", frame ? "translate(0 -7)" : "");
  }, 110);

  /* ---------- o que se mexe, fora do SVG ---------- */
  // nuvens, pássaros e barcos: cada um é uma camada pequena que o navegador só desloca
  function floaters() {
    const layer = $("ambient");
    const add = (name, px, style, swap) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const wide = Math.max(...art.ART[name].map((row) => row.length)) * px, tall = art.ART[name].length * px;
      node.setAttribute("width", wide);
      node.setAttribute("height", tall);
      node.setAttribute("viewBox", `${-wide / 2} ${-tall} ${wide} ${tall}`);
      node.setAttribute("class", "floater " + name);
      Object.assign(node.style, style);
      art.put(node, name, 0, 0, px, {}, swap);
      if (name !== "cloud") art.tint(node, document.body.dataset.time);
      layer.append(node);
    };
    [["7%", 5, 0], ["10%", 4, -40], ["5%", 6, -75], ["12%", 4, -20]].forEach(([top, px, delay]) => add("cloud", px, { top, animationDelay: delay + "s", animationDuration: 90 + px * 8 + "s" }, { w: "#ffffff", s: "#d9e8fb" }));
    [[0, 0], [26, 20], [58, -4]].forEach(([x, y]) => add("bird", 2.5, { top: `calc(24% + ${y}px)`, marginLeft: x + "px" }));
    [["6%", "70%", 0], ["88%", "28%", -2], ["91%", "78%", -4]].forEach(([left, top, delay]) => add("boat", 3, { left, top, animationDelay: delay + "s" }));
  }
  // os anéis de quem está trabalhando são caixas por cima do mapa
  let rings = [];
  function pulses() {
    const layer = $("pulses");
    rings = [...buildings.values()].filter(({ entry }) => entry.chat.state === "working" || entry.chat.asking).map(({ top, entry }) => {
      const node = document.createElement("i");
      node.className = entry.chat.asking ? "asking" : "";
      return { node, top };
    });
    layer.replaceChildren(...rings.map((ring) => ring.node));
    place();
  }
  let screen = { zoom: 1, cx: 0, cy: 0 };
  function place() {
    for (const { node, top } of rings) {
      const x = innerWidth / 2 + camera.x + screen.zoom * (top[0] - screen.cx), y = innerHeight / 2 + camera.y + screen.zoom * (top[1] - screen.cy);
      node.style.translate = `${x}px ${y}px`;
    }
  }

  /* ---------- câmera ---------- */
  const fitZoom = () => Math.min((innerWidth - 40) / bounds.w, (innerHeight - 170) / bounds.h, 1.5);
  let scaled = 0;
  function aim() {
    const world_ = map.querySelector(".world");
    if (!world_) return;
    const zoom = fitZoom() * camera.zoom;
    const cx = bounds.x + bounds.w / 2, cy = bounds.y + bounds.h / 2;
    screen = { zoom, cx, cy };
    // mudar o zoom redimensiona as camadas; arrastar só as desloca
    if (scaled !== zoom || !world_.dataset.sized) {
      scaled = zoom;
      world_.dataset.sized = "1";
      for (const island of islands) for (const part of [island.svg, island.plate]) {
        Object.assign(part.style, { left: (part.box.x - cx) * zoom + "px", top: (part.box.y - cy) * zoom + "px", width: part.box.w * zoom + "px", height: part.box.h * zoom + "px" });
      }
    }
    const shift = `translate(${innerWidth / 2 + camera.x}px, ${innerHeight / 2 + camera.y}px)`;
    world_.style.transform = shift;
    map.querySelector(".signs").style.transform = shift;
    map.querySelector(".sea").setAttribute("viewBox", `${-innerWidth / 2 - camera.x * .4} ${-innerHeight / 2 - camera.y * .4} ${innerWidth} ${innerHeight}`);
    place();
  }
  const reset = () => { Object.assign(camera, { x: 0, y: 0, zoom: 1 }); aim(); };

  /* ---------- entrar e sair ---------- */
  const palco = AtolStage.create($("inside"), { exit: () => leaveCity() });
  function enterCity(island) {
    const open = () => { document.body.dataset.inside = ""; palco.open(island.space); };
    if (reduced) return open();
    wipe(() => { if (inside === island.space.path) open(); });
  }
  const tiles = $("wipe");
  tiles.replaceChildren(...Array.from({ length: 16 * 9 }, () => document.createElement("i")));
  function wipe(middle) {
    const pieces = Array.from(tiles.children), order = (i) => ((i % 16) + Math.floor(i / 16)) * .014;
    tiles.hidden = false;
    gsap.timeline({ onComplete: () => { tiles.hidden = true; } })
      .fromTo(pieces, { scale: 0 }, { scale: 1.06, duration: .2, ease: "power2.in", stagger: order })
      .add(middle)
      .to(pieces, { scale: 0, duration: .24, ease: "power2.out", stagger: order }, "+=.08");
  }
  // voa até a ilha, os prédios levitam e o interior assume
  function openIsland(island) {
    if (inside) return;
    inside = island.space.path;
    const box = island.svg.box;
    const close = Math.min(innerWidth / box.w, innerHeight / box.h) * .95 / fitZoom();
    const zoom = fitZoom() * close;
    const goal = { zoom: close, x: -(box.x + box.w / 2 - (bounds.x + bounds.w / 2)) * zoom, y: -(box.y + box.h / 2 - (bounds.y + bounds.h / 2)) * zoom };
    if (reduced) { Object.assign(camera, goal); aim(); return enterCity(island); }
    const minis = island.body.querySelectorAll(".mini");
    gsap.to(minis, { y: (i) => -26 - (hash(String(i)) % 30), rotation: (i) => ((i * 37) % 11) - 5, transformOrigin: "50% 100%", duration: .55, stagger: .025, ease: "back.out(2)" });
    gsap.to(camera, { ...goal, duration: .95, ease: "power3.inOut", onUpdate: aim, onComplete: () => { gsap.set(minis, { y: 0, rotation: 0 }); enterCity(island); } });
  }
  function leaveCity() {
    if (!inside) return;
    palco.close();
    const path = inside;
    inside = null;
    delete document.body.dataset.inside;
    // o que mudou enquanto você estava lá dentro é desenhado agora, uma vez
    if (signature(latest) !== painted) { islands = latest; draw(false); }
    const island = islands.find((entry) => entry.space.path === path);
    if (reduced) return reset();
    gsap.to(camera, { x: 0, y: 0, zoom: 1, duration: .9, ease: "power3.inOut", onUpdate: aim });
    if (island) gsap.fromTo(island.body.querySelectorAll(".mini"), { y: -60 }, { y: 0, duration: .8, stagger: .03, delay: .2, ease: "bounce.out" });
  }
  function go(target) {
    if (target.level === "city") openIsland(target.city); else if (inside) leaveCity(); else reset();
  }
  let spinning = null;
  function rotate(way) {
    if (inside || spinning?.isActive()) return;
    const goal = (Math.round(angle / (Math.PI / 2)) + way) * (Math.PI / 2);
    const apply = (value) => { turnTo(value); draw(false, true); };
    // com o mundo muito cheio, redesenhar a cada quadro engasga: gira de uma vez
    const heavy = islands.reduce((sum, island) => sum + island.chats.length, 0) > 120;
    if (reduced || heavy) { turnTo(goal); return draw(false); }
    const state = { value: angle };
    spinning = gsap.to(state, { value: goal, duration: .9, ease: "power2.inOut", onUpdate: () => apply(state.value), onComplete: () => { turnTo(goal); draw(false); } });
  }

  /* ---------- mouse, toque e teclado ---------- */
  const islandOf = (target) => { const node = target.closest?.(".island, .sign"); return node && islands.find((entry) => entry.node === node || entry.sign === node); };
  let drag = null, queued = 0;
  map.addEventListener("pointerdown", (event) => { if (event.button !== 0) return; drag = { x: event.clientX, y: event.clientY, moved: 0, island: islandOf(event.target) }; map.setPointerCapture(event.pointerId); });
  map.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    camera.x += dx;
    camera.y += dy;
    Object.assign(drag, { x: event.clientX, y: event.clientY });
    queued ||= requestAnimationFrame(() => { queued = 0; aim(); });
  });
  map.addEventListener("pointerup", () => { const clicked = drag && drag.moved < 6 && drag.island; if (clicked) openIsland(drag.island); drag = null; });
  map.addEventListener("pointercancel", () => { drag = null; });
  // aproxima em volta de um ponto da tela
  function zoomAt(amount, x = innerWidth / 2, y = innerHeight / 2) {
    const next = Math.max(.5, Math.min(6, camera.zoom * amount));
    const factor = next / camera.zoom, px = x - innerWidth / 2, py = y - innerHeight / 2;
    camera.x = px - (px - camera.x) * factor;
    camera.y = py - (py - camera.y) * factor;
    camera.zoom = next;
    aim();
  }
  map.addEventListener("wheel", (event) => {
    event.preventDefault();
    zoomAt(Math.exp(-event.deltaY * .0015), event.clientX, event.clientY);
  }, { passive: false });

  /* ---------- botão direito e configurações ---------- */
  function redraw() {
    if (!data) return;
    latest = arrange();
    $("empty").hidden = latest.length > 0;
    if (inside) return;
    islands = latest;
    reset();
    draw(false);
  }
  map.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    const island = islandOf(event.target);
    const config = { icon: "gear", label: "Configurações…", hint: "C", run: () => prefs.open() };
    if (island) return menu.open(event, island.space.name, [
      { icon: "tower", label: "Entrar", run: () => openIsland(island) },
      { icon: "note", label: "Copiar a pasta", run: () => navigator.clipboard?.writeText(island.space.path) },
      { icon: "close", label: "Esconder esta ilha", run: () => prefs.set("hidden", [...prefs.get("hidden"), island.space.path]) },
      "-", config,
    ]);
    const hidden = prefs.get("hidden").length;
    menu.open(event, "Mundo", [
      { icon: "pin", label: "Centralizar", hint: "Esc", run: reset },
      { icon: "search", label: "Aproximar aqui", run: () => zoomAt(1.6, event.clientX, event.clientY) },
      { icon: "search", label: "Afastar", run: () => zoomAt(1 / 1.6) },
      "-",
      { icon: "dice", label: `Clima: ${weather.label}`, run: () => weather.nextMode() },
      { icon: "rain", label: weather.state.rain ? "Parar a chuva" : "Fazer chover", run: () => weather.setRain(!weather.state.rain) },
      hidden > 0 && { icon: "eye", label: "Mostrar as ilhas escondidas", hint: String(hidden), run: () => prefs.set("hidden", []) },
      "-", { icon: "handshake", label: "Conexões…", run: () => window.AtolConnections.open() }, config,
    ]);
  });
  prefs.watch((key) => { if (key === "hidden" || key === "off") redraw(); });
  $("config").addEventListener("click", () => prefs.open());
  addEventListener("keydown", (event) => {
    if (prefs.isOpen || window.AtolConnections.isOpen || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "c") return prefs.open();
    if (event.key === "m") return prefs.set("sound", !prefs.get("sound"));
    if (inside) {
      if (event.key === "Escape" && !palco.back()) leaveCity();
      else if (/^[0-5]$/.test(event.key)) palco.key(Number(event.key));
      else if (event.key === "q") palco.rotate(-1);
      else if (event.key === "e") palco.rotate(1);
      return;
    }
    const focused = islandOf(event.target);
    if ((event.key === "Enter" || event.key === " ") && focused) { event.preventDefault(); return openIsland(focused); }
    if (event.key === "Escape") reset();
    if (event.key === "q") rotate(-1);
    if (event.key === "e") rotate(1);
  });
  addEventListener("resize", aim);
  $("center").addEventListener("click", reset);
  for (const id of ["period", "tool"]) $(id).addEventListener("change", () => { if (!data) return; islands = latest = arrange(); reset(); draw(true); });

  /* ---------- céu ---------- */
  weather.watch(({ time, rain }) => {
    document.body.dataset.time = time;
    document.body.toggleAttribute("data-rain", rain);
    icons.label($("weather"), weather.icon, `${weather.label} ·`);
    $("weather").append(icons.svg(rain ? "rain" : { day: "sun", dusk: "dusk", night: "moon" }[time]));
    for (const node of document.querySelectorAll("#map .land, #ambient .sprite-boat, #ambient .sprite-bird")) art.tint(node, rain ? "rain" : time);
  });
  $("weather").addEventListener("click", () => weather.nextMode());

  /* ---------- dados e avisos ---------- */
  const flashed = new WeakMap();
  function flash(found) {
    // agentes avisam o tempo todo: um anel por prédio a cada dois segundos basta
    if (performance.now() - (flashed.get(found) ?? 0) < 2000) return;
    flashed.set(found, performance.now());
    const ring = document.createElement("i");
    ring.className = "once";
    ring.style.borderColor = found.accent;
    ring.style.translate = `${innerWidth / 2 + camera.x + screen.zoom * (found.top[0] - screen.cx)}px ${innerHeight / 2 + camera.y + screen.zoom * (found.top[1] - screen.cy)}px`;
    ring.addEventListener("animationend", () => ring.remove());
    $("pulses").append(ring);
  }
  let drawn = "", timer = null, soon = null;
  async function refresh() {
    try {
      const response = await fetch("/radar/chats");
      if (!response.ok) throw new Error((await response.json()).error);
      data = await response.json();
      const next = JSON.stringify(data.workspaces, (key, value) => (key === "updatedAt" || key === "bytes" ? undefined : value));
      if (next !== drawn) {
        const first = !drawn;
        drawn = next;
        latest = arrange();
        if (inside) palco.update(latest.find((island) => island.space.path === inside)?.space);
        else if (first || signature(latest) !== painted) { islands = latest; draw(first); }
      }
      const all = latest.flatMap((island) => island.chats);
      $("summary").textContent = `${plural(latest.length, "ilha", "ilhas")} · ${plural(all.length, "chat", "chats")} · ${all.filter((b) => b.chat.state === "working").length} trabalhando agora${data.warnings?.length ? ` · ${data.warnings.join(" ")}` : ""}`;
      $("empty").hidden = latest.length > 0;
      // quem está pedindo permissão aparece mesmo com a aba em segundo plano
      const asking = data.workspaces.flatMap((space) => space.chats.map((chat) => ({ chat, space }))).filter((entry) => entry.chat.asking);
      document.title = asking.length ? `(${asking.length}) Permissão · Atol` : "Atol · Mundo";
      const banner = $("asking");
      banner.hidden = !asking.length;
      if (asking.length) {
        const [first] = asking;
        icons.label(banner, "alert", asking.length === 1 ? `${first.chat.title} pede permissão${first.chat.tool ? ` (${first.chat.tool})` : ""} · ${first.space.name}` : `${asking.length} chats pedem permissão · ${first.space.name} e outros`);
        banner.dataset.path = first.space.path;
      }
    } catch (error) {
      drawn = "";
      $("summary").textContent = error.message || "Sem resposta do Atol.";
    }
    clearTimeout(timer);
    timer = setTimeout(refresh, document.hidden ? 30000 : 10000);
  }
  // o servidor avisa quando algo muda; a releitura periódica é só garantia
  new EventSource("/radar/events").onmessage = (event) => {
    const notice = JSON.parse(event.data);
    if (notice.type === "notice") {
      const found = buildings.get(notice.source + ":" + notice.id);
      if (inside) palco.notice(notice);
      else if (found && !reduced) { flash(found); if (!gsap.isTweening(found.node)) gsap.fromTo(found.node, { y: 0 }, { y: -12, duration: .18, yoyo: true, repeat: 1, ease: "power2.out" }); }
    }
    soon ??= setTimeout(() => { soon = null; refresh(); }, 1500);
  };
  for (const button of document.querySelectorAll("body > footer [data-icon]")) icons.label(button, button.dataset.icon);
  for (const [selector, name, detail, color] of [
    ["#center", "Centralizar", "tecla Esc", "#8ff0c4"],
    ["#weather", "Hora e clima", "troca o modo do tempo", "#ffd36e"],
    ["#config", "Configurações", "tecla C", "#cfc9dc"],
    ['body > footer a[href="/radar"]', "Lista", "todos os chats em texto", "#b7a6ff"],
  ]) {
    // a demonstração do site não tem a Lista
    const button = document.querySelector(selector);
    if (!button) continue;
    button.style.setProperty("--c", color);
    window.AtolTip?.hint(button, name, detail, "top", color);
  }
  floaters();
  $("asking").addEventListener("click", () => {
    // quem pede permissão numa ilha escondida traz a ilha de volta
    const hidden = prefs.get("hidden");
    if (hidden.includes($("asking").dataset.path)) {
      if (inside) leaveCity();
      prefs.set("hidden", hidden.filter((path) => path !== $("asking").dataset.path));
    }
    const island = islands.find((entry) => entry.space.path === $("asking").dataset.path);
    if (inside) leaveCity();
    if (island) openIsland(island);
  });
  weather.start();
  refresh();
  window.mundo = { go, islands: () => islands, palco, view: () => ({ level: inside ? "city" : "world" }) };
})();

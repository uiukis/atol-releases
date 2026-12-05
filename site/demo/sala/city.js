// A cidade em isométrico, no mesmo ângulo das salas: quarteirões, ruas, prédios com
// volume, passarelas entre chat e fork, carros e luzes. Só desenha; show.js anima.
window.AtolCity = (() => {
  const { el, pts } = window.AtolWorld;
  const T = 36, H = 18;
  const at = (cx, cy, dx, dy, z = 0) => [cx + (dx - dy) * T, cy + (dx + dy) * H - z];
  const poly = (parent, list, fill, extra = {}) => el("polygon", { points: pts(list), fill, ...extra }, parent);
  const shade = (hex, amount) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * amount))).toString(16).padStart(2, "0")).join("");
  const text = (parent, x, y, content, size, fill, extra = {}) => { const node = el("text", { x, y, fill, "font-size": size, "font-weight": 700, "text-anchor": "middle", ...extra }, parent); node.textContent = content; return node; };
  // paralelogramo numa face: esquerda corre em x (dy = d), direita corre em y (dx = w)
  const left = (g, c, w, d, u, wide, z, tall, fill, extra) => poly(g, [at(c[0], c[1], -w / 2 + u, d / 2, z + tall), at(c[0], c[1], -w / 2 + u + wide, d / 2, z + tall), at(c[0], c[1], -w / 2 + u + wide, d / 2, z), at(c[0], c[1], -w / 2 + u, d / 2, z)], fill, extra);
  const right = (g, c, w, d, u, wide, z, tall, fill, extra) => poly(g, [at(c[0], c[1], w / 2, -d / 2 + u, z + tall), at(c[0], c[1], w / 2, -d / 2 + u + wide, z + tall), at(c[0], c[1], w / 2, -d / 2 + u + wide, z), at(c[0], c[1], w / 2, -d / 2 + u, z)], fill, extra);
  function block(g, c, w, d, z, tall, color) {
    left(g, c, w, d, 0, w, z, tall, shade(color, .82));
    right(g, c, w, d, 0, d, z, tall, shade(color, .6));
    poly(g, [at(c[0], c[1], -w / 2, -d / 2, z + tall), at(c[0], c[1], w / 2, -d / 2, z + tall), at(c[0], c[1], w / 2, d / 2, z + tall), at(c[0], c[1], -w / 2, d / 2, z + tall)], color);
  }

  // posição, tamanho e altura de andar de cada prédio, conforme quantos cabem na tela
  const lots = {};
  function place(chats) {
    for (const key of Object.keys(lots)) delete lots[key];
    const gap = Math.min(300, 1260 / Math.max(1, chats.length - 1));
    chats.forEach((chat, i) => {
      const big = chat.size > 1;
      lots[chat.id] = { c: [800 + (i - (chats.length - 1) / 2) * gap, (i % 2 ? 520 : 660)], w: big ? 2.6 : 2, d: big ? 2.6 : 2, story: big ? 44 : 36 };
    });
  }

  function ground(svg) {
    const art = window.AtolSprites;
    const g = el("g", { class: "ground" }, svg);
    const land = el("g", { class: "land" }, g);
    el("rect", { x: -600, y: 430, width: 2800, height: 900, fill: "#79c96a" }, land);
    el("rect", { x: -600, y: 430, width: 2800, height: 8, fill: "#9be08a" }, land);
    // xadrez de grama, como nos mapas de pixel
    for (let row = 0; row < 14; row++) for (let col = -2; col < 28; col++) if ((row + col) % 2 === 0) {
      const x = col * 72 + (row % 2) * 36, y = 446 + row * 36;
      poly(land, [[x, y], [x + 36, y + 18], [x, y + 36], [x - 36, y + 18]], "#6fbf63");
    }
    // uma avenida na frente e um caminho de areia até a porta de cada prédio
    el("rect", { x: -600, y: 818, width: 2800, height: 82, fill: "#e8d19a" }, land);
    el("rect", { x: -600, y: 828, width: 2800, height: 62, fill: "#8e88a6" }, land);
    for (let x = -580; x < 2200; x += 70) el("rect", { x, y: 856, width: 36, height: 6, fill: "#fbf7f0" }, land);
    for (const lot of Object.values(lots)) {
      const [x, y] = at(lot.c[0], lot.c[1], 0, lot.d / 2);
      for (let row = y; row < 818; row += 18) el("rect", { x: x - 18 + ((row - y) % 36 ? 4 : -4), y: row, width: 36, height: 18, fill: "#e8d19a" }, land);
    }
    // um lago no canto
    const pond = el("g", {}, land);
    poly(pond, [[-20, 742], [90, 690], [200, 742], [90, 800]], "#e8d19a");
    poly(pond, [[2, 742], [90, 702], [178, 742], [90, 788]], "#4fa3d9");
    window.AtolPixel.apply(pond, { px: 4, outline: false });
    for (const [x, y] of [[60, 738], [104, 760], [90, 722]]) el("path", { class: "ripple", d: `M${x} ${y}h8v-3h10v3h8`, stroke: "#d6f1ff", "stroke-width": 3, fill: "none", "shape-rendering": "crispEdges" }, land);
    for (let i = 0; i < 90; i++) {
      const x = (i * 263) % 1640 - 20, y = 452 + (i * 149) % 356;
      art.put(land, i % 6 === 5 ? "flowers" : "tuft", x, y, 2);
    }
    // árvores, arbustos, bancos, lâmpadas e a fonte, de trás para a frente
    // a vegetação fica nos vãos entre os prédios e nas bordas, nunca na frente das placas
    const roots = Object.values(lots).map((lot) => lot.c[0]).sort((a, b) => a - b);
    const gaps = roots.slice(1).map((x, i) => (x + roots[i]) / 2);
    const things = [[36, 520, "pine"], [104, 536, "tree"], [1500, 520, "tree"], [1566, 540, "pine"], [46, 640, "tree"], [1552, 650, "pine"], [1500, 790, "tree"], [1568, 760, "bush"], [250, 806, "bush"], [1350, 806, "rock"]];
    gaps.forEach((x, i) => things.push([x - 34, 498, i % 2 ? "pine" : "tree"], [x + 26, 512, i % 2 ? "tree" : "bush"], [x, 700, ["fountain", "tree", "pine", "fountain"][i % 4]], [x, 800, i % 2 ? "bench" : "lamp"]));
    for (const [x, y, name] of things.sort((a, b) => a[1] - b[1])) {
      if (name !== "lamp") art.shadow(land, x, y, name === "bench" || name === "fountain" ? 30 : 24);
      art.put(name === "lamp" ? g : land, name, x, y, name === "lamp" ? 3.4 : name === "bench" || name === "bush" || name === "rock" ? 2.8 : 3.8, { class: name === "tree" || name === "pine" ? "sway" : name === "lamp" ? "lamp" : "thing" });
      if (name === "lamp") el("ellipse", { cx: x, cy: y, rx: 34, ry: 11, fill: "#ffd08a", opacity: .14, class: "lamp-glow" }, g);
    }
    return g;
  }

  function sky(svg) {
    const g = el("g", { class: "heavens" }, svg);
    for (let i = 0; i < 90; i++) el("circle", { class: "star", cx: (i * 197) % 1600, cy: (i * 83) % 300 + 10, r: i % 7 ? 1.3 : 2.4, fill: "#fff4ea", opacity: .5 + (i % 5) * .1 }, g);
    el("circle", { class: "moon", cx: 1420, cy: 110, r: 34, fill: "#f3e4d4" }, g);
    const sun = el("g", { class: "sun", opacity: 0 }, g);
    el("circle", { cx: 1420, cy: 110, r: 78, fill: "#ffe27a", opacity: .25 }, sun);
    el("circle", { cx: 1420, cy: 110, r: 40, fill: "#ffe27a" }, sun);
    for (const [x, y, px] of [[190, 175, 6], [610, 110, 5], [1080, 195, 7], [1370, 290, 4]]) {
      const cloud = el("g", { class: "cloud", opacity: .85 }, g);
      window.AtolSprites.put(cloud, "cloud", x, y, px, {}, { w: "#ffffff", s: "#cfdcf5" });
    }
    // sol e lua também em degraus
    const moon = g.querySelector(".moon"), disc = el("g", {}, g);
    g.insertBefore(disc, moon);
    disc.append(moon);
    for (const part of [disc, sun]) window.AtolPixel.apply(part, { px: 6, outline: false });
    const plane = el("g", { class: "plane" }, g);
    for (const [x, y, w, h] of [[-40, 90, 66, 10], [-8, 78, 12, 12], [-4, 74, 8, 6], [22, 82, 8, 8], [-30, 100, 20, 5]]) el("rect", { x, y, width: w, height: h, fill: "#fbf7f0", "shape-rendering": "crispEdges" }, plane);
    el("circle", { class: "blink", cx: 22, cy: 91, r: 3, fill: "#ff6b6b" }, plane);
    el("path", { class: "shooting", d: "M1180 70l-90 46", stroke: "#fff4ea", "stroke-width": 2.5, "stroke-linecap": "round", opacity: 0 }, g);
    for (const [x, y] of [[420, 230], [446, 248], [476, 224]]) window.AtolSprites.put(g, "bird", x, y, 3, { class: "bird" });
    // montanhas em degraus, com neve no pico, e morros na frente
    const range = el("g", { class: "land range" }, g);
    const peak = (cx, base, half, tall, color, snow) => {
      const steps = Math.round(tall / 14), stair = (side) => Array.from({ length: steps + 1 }, (_, i) => [cx + side * (half - (half - 18) * (i / steps)), base - i * (tall / steps)]);
      const edge = (list) => list.flatMap((point, i) => (i ? [[point[0], list[i - 1][1]], point] : [point]));
      poly(range, [...edge(stair(-1)), ...edge(stair(1)).reverse()], color);
      if (snow) poly(range, [[cx - 18, base - tall], [cx + 18, base - tall], [cx + 40, base - tall + 34], [cx + 20, base - tall + 24], [cx, base - tall + 38], [cx - 22, base - tall + 24], [cx - 40, base - tall + 34]], "#fbf7f0");
    };
    for (const [cx, half, tall] of [[180, 300, 190], [560, 240, 140], [920, 330, 220], [1360, 280, 170], [1640, 220, 130]]) peak(cx, 440, half, tall, "#8d86c4", tall > 160);
    for (const [cx, half, tall] of [[0, 260, 84], [380, 300, 66], [760, 240, 96], [1140, 320, 72], [1560, 260, 92]]) peak(cx, 440, half, tall, "#5f9f78", false);
    for (let i = 0; i < 40; i++) window.AtolSprites.put(range, i % 3 ? "pine" : "tree", (i * 211) % 1600, 438 + (i % 3) * 4, 2);
    return g;
  }

  // casinhas de bloco ao fundo, com telhado colorido
  function filler(svg) {
    const g = el("g", { class: "filler land" }, svg);
    const roots = Object.values(lots).map((lot) => lot.c[0]).sort((a, b) => a - b);
    const between = roots.slice(1).map((x, i) => (x + roots[i]) / 2);
    // sem vãos largos não há onde pôr casa sem ela ser cortada
    const spots = (between.length && roots[1] - roots[0] >= 270 ? between : []).map((x, i) => [x, 472, 1.1, 1.1, 36, ["#e8554d", "#4f7fd6", "#e59a2c", "#8a5bd1", "#2fa46f"][i % 5]]);
    if (roots[0] > 250) spots.push([110, 470, 1.4, 1.4, 42, "#2fa46f"], [1490, 470, 1.4, 1.4, 42, "#e8554d"]);
    spots.forEach(([x, y, w, d, tall, roof]) => {
      const house = el("g", {}, g);
      block(house, [x, y], w, d, 0, tall, "#f1e3c8");
      block(house, [x, y], w + .3, d + .3, tall, 12, roof);
      block(house, [x, y], w - .5, d - .5, tall + 12, 12, shade(roof, 1.12));
      left(house, [x, y], w, d, w / 2 - .2, .4, 0, 24, "#8a6040");
      right(house, [x, y], w, d, d / 2 - .25, .5, 16, 18, "#86c8ff");
      window.AtolPixel.apply(house);
    });
    return g;
  }

  function bridge(svg, from, to, accent) {
    const g = el("g", { class: "bridge" }, svg);
    const roof = (lot) => at(lot.c[0], lot.c[1], 0, 0, lot.story * 6 + 40);
    const [p, q] = [roof(lots[from]), roof(lots[to])].sort((one, two) => one[0] - two[0]);
    const high = Math.min(p[1], q[1]) - 90;
    const d = `M${p[0]} ${p[1]}Q${(p[0] + q[0]) / 2} ${high} ${q[0]} ${q[1]}`;
    el("path", { class: "link", d, fill: "none", stroke: accent, "stroke-width": 5, "stroke-dasharray": "5 15", "shape-rendering": "crispEdges" }, g);
    return g;
  }

  function tower(svg, chat) {
    const lot = lots[chat.id], { c, w, d, story } = lot, levels = 6;
    const group = el("g", { class: "tower", "data-act": "building", "data-id": chat.id, tabindex: 0, role: "button", "aria-label": chat.title }, svg);
    const body = el("g", { class: "body" }, group);
    poly(body, [at(c[0], c[1], -w / 2 - .5, -d / 2 - .5), at(c[0], c[1], w / 2 + .5, -d / 2 - .5), at(c[0], c[1], w / 2 + .5, d / 2 + .5), at(c[0], c[1], -w / 2 - .5, d / 2 + .5)], "#2f2650");
    const slices = Array.from({ length: levels }, (_, level) => {
      const slice = el("g", { class: "slice", "data-level": level }, body);
      const z = level * story;
      block(slice, c, w, d, z, story - 6, level % 2 ? "#3a2f60" : "#42366c");
      block(slice, c, w + .16, d + .16, z + story - 6, 6, "#5b4d86");
      for (let u = .22; u < w - .5; u += .68) left(slice, c, w, d, u, .44, z + 12, story - 30, "#171026", { class: "lit", "data-level": level });
      for (let u = .22; u < d - .5; u += .68) right(slice, c, w, d, u, .44, z + 12, story - 30, "#110c20", { class: "lit side", "data-level": level });
      return slice;
    });
    const top = levels * story;
    const cap = el("g", { class: "cap" }, body);
    block(cap, c, w + .3, d + .3, top, 10, chat.accent);
    block(cap, c, w - .8, d - .8, top + 10, 14, "#3a2f60");
    const [ax, ay] = at(c[0], c[1], 0, 0, top + 24);
    el("path", { d: `M${ax} ${ay}v-34`, stroke: "#8d93ac", "stroke-width": 3 }, cap);
    el("rect", { class: "beacon raw", x: ax - 6, y: ay - 44, width: 12, height: 12, fill: chat.accent, stroke: "#1c1426", "stroke-width": 3, "shape-rendering": "crispEdges" }, cap);
    for (let i = 0; i < 3; i++) el("ellipse", { class: "pulse", cx: ax, cy: ay - 38, rx: 26, ry: 13, fill: "none", stroke: chat.accent, "stroke-width": 3, opacity: 0 }, cap);
    const beam = el("path", { class: "beam", d: `M${ax - 8} ${ay - 38}L${ax - 54} -60h108L${ax + 8} ${ay - 38}z`, fill: chat.accent, opacity: 0, "pointer-events": "none" }, cap);
    const door = el("g", { class: "door" }, body);
    left(door, c, w, d, w / 2 - .4, .8, 0, 38, "#ffdca8");
    left(door, c, w, d, w / 2 - .4, .4, 0, 38, "#2a2140", { class: "leaf-a" });
    left(door, c, w, d, w / 2, .4, 0, 38, "#241c38", { class: "leaf-b" });
    const sign = el("g", { class: "sign" }, group);
    const base = at(c[0], c[1], w / 2, d / 2)[1] + 16, wide = Math.max(150, chat.short.length * 9.5 + 40, chat.meta.length * 6.6 + 28);
    const sx = at(c[0], c[1], w / 2, d / 2)[0];
    el("rect", { x: sx - wide / 2, y: base, width: wide, height: 54, rx: 14, fill: "#1b1330", stroke: chat.accent, "stroke-width": 1.5 }, sign);
    text(sign, sx, base + 23, chat.short, 17, "#fff4ea");
    text(sign, sx, base + 43, chat.meta, 12, "#bfaec4", { "font-weight": 500, class: "meta" });
    // luzes acesas conforme o movimento de cada andar
    group.querySelectorAll(".lit").forEach((win, i) => {
      const level = Number(win.getAttribute("data-level"));
      const busy = chat.agents.filter(([, room]) => window.AtolWorld.rooms[level].id === room).length;
      if ((i * 7) % 10 < 2 + busy * 3) win.setAttribute("fill", win.classList.contains("side") ? "#d9a964" : "#ffd08a");
    });
    for (const part of [...slices, cap]) window.AtolPixel.apply(part, { skip: ".pulse,.beam,.beacon" });
    window.AtolPixel.apply(door, { outline: false });
    return { node: group, slices, cap, sign, beam, door, spec: chat, center: at(c[0], c[1], 0, 0, top / 2), foot: at(c[0], c[1], 0, d / 2, 20) };
  }

  function build(svg, chats) {
    place(chats);
    const heavens = sky(svg);
    const group = el("g", { class: "city" }, svg);
    ground(group);
    filler(group);
    const traffic = el("g", { class: "traffic" }, group);
    [["#ffb27a", -120, 850, 1], ["#86c8ff", 1720, 888, -1], ["#8ff0c4", -520, 850, 1], ["#ff8fa3", 2100, 888, -1], ["#ffd36e", -940, 850, 1]].forEach(([color, x, y, way], i) => {
      const car = el("g", { class: "car", "data-way": way, "data-lane": i }, traffic);
      const spot = el("g", { transform: `translate(${x} ${y}) scale(${way} 1)` }, car);
      window.AtolSprites.put(spot, "car", 0, 4, 3.2, {}, { c: color, C: shade(color, .72) });
    });
    const bridges = {};
    for (const chat of chats) if (chat.parent && lots[chat.parent]) bridges[chat.id] = bridge(group, chat.parent, chat.id, chat.accent);
    const towers = {};
    // de trás para a frente, para um prédio cobrir o outro do jeito certo
    for (const chat of [...chats].sort((a, b) => lots[a.id].c[1] - lots[b.id].c[1])) towers[chat.id] = tower(group, chat);
    for (const chat of chats) if (bridges[chat.id]) group.insertBefore(bridges[chat.id], towers[chat.parent].node.nextSibling);
    return { heavens, group, towers, bridges, star: heavens.querySelector(".shooting") };
  }

  return { build, lots };
})();

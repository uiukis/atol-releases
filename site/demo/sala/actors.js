// Bonecos em pixel art, no estilo dos treinadores de Pokémon: cabeça grande, contorno
// escuro, boné e passos em quadros. Cada pose é um número num objeto; o setter só troca
// quais pedaços aparecem, então o GSAP (e a busca de quadros do HyperFrames) move tudo.
window.AtolActors = (() => {
  const world = window.AtolWorld;
  const { el, iso } = world;

  // breath: respiração; squash: agacha (tomar impulso e pousar); stride: em que quadro do passo está
  // lift: altura do assento; perch: está em cima dele (muda a ordem de pintura)
  const defaults = { inside: 0, umbrella: 0, lift: 0, perch: 0, raise: 0, hold: "", swing: 0, stride: 0, gx: 0, gy: 0, sit: 0, armL: 0, armR: 0, head: 0, nod: 0, hop: 0, eyes: 1, face: 1, back: 0, moving: 0, lie: 0, mood: 0, blink: 0, breath: 0, squash: 0, reach: 0, rx: 15, ry: -18, reachL: 0, lx: -15, ly: -18, ride: 0, tip: 0, px: 0, py: -22 };
  const SIZE = 1.36;
  // por onde dá para pegar: a altura do ponto no desenho do boneco
  const GRIPS = { head: -62, belly: -18, feet: -4 };
  const PX = 3, WIDE = 18, TALL = 24;
  const INK = "#1c1426";
  const hash = (value) => [...value].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 11);
  const shade = (hex, amount) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * amount))).toString(16).padStart(2, "0")).join("");

  /* ---------- os desenhos ----------
     o contorno · s/S pele · L brilho da careca · h/H cabelo · c/C chapéu · w branco · j/J casaco
     p/P calça · b/B tênis · e olho · m boca · r bochecha */
  const sprite = (top, rows, left = 0) => ({ top, left, rows });
  const ART = {
    head: sprite(2, [
      "....oooooooooo....",
      "...osssssssssso...",
      "..osssssssssssso..",
      "..osssssssssssso..",
      "..osssssssssssso..",
      "..osssssssssssso..",
      "..osssssssssssso..",
      "..osssssssssssso..",
      "..osssssssssssso..",
      "..oSsssssssssSSo..",
      "...oSSssssssSSo...",
      "....oooooooooo....",
    ]),
    // cabelos e chapéus vistos de frente
    // careca: o cocuruto à mostra, só com o brilho
    bald: sprite(3, [
      ".....LLL..........",
      "....LL............",
      "....L.............",
    ]),
    spiky: sprite(0, [
      ".....o...o........",
      "....oho.oho..o....",
      "...ohhhohhhooho...",
      "..ohhhhhhhhhhhhoo.",
      ".ohhhhhhhhhhhhhho.",
      ".ohhhhhhhhhhhhhHo.",
      ".ohhHhhhHhhhhHhHo.",
      ".ohHoHhHoHhHHoHHo.",
      ".ohHo.........oHo.",
      "..oo...........o..",
    ]),
    cap: sprite(0, [
      "......oooooo......",
      "....oocccccCoo....",
      "...occcwwwwcCCo...",
      "..occcwwccwwcCCo..",
      "..occcwwwwwwcCCo..",
      "..occccwwwwccCCo..",
      ".ooCCCCCCCCCCCCoo.",
      ".ohoooooooooooooo.",
      ".ohHo.......oCCCCo",
      "..oo.........ooooo",
    ]),
    beanie: sprite(0, [
      ".......owwo.......",
      "......owwwwo......",
      "....oocccccCoo....",
      "...occcccccCCCo...",
      "..occcccccccCCCo..",
      "..occcccccccccCo..",
      "..owwwwwwwwwwwwo..",
      "..oooooooooooooo..",
      ".ohHo........oHo..",
      "..oo..........o...",
    ]),
    long: sprite(1, [
      "....oooooooooo....",
      "..oohhhhhhhhhhoo..",
      ".ohhhhhhhhhhhhhho.",
      ".ohhhhhhhhhhhhhHo.",
      ".ohhhhhhhhhhhhhHo.",
      ".ohhhHhhhhhhHhhHo.",
      ".ohoHohhHHhhoHoHo.",
      ".oho..........oHo.",
      ".oho..........oHo.",
      ".oho..........oHo.",
      ".oho..........oHo.",
      ".ohHo........oHHo.",
      "..ooo........ooo..",
    ]),
    bun: sprite(0, [
      "......oooooo......",
      ".....ohhhhhho.....",
      "...ooohhhhhhooo...",
      "..ohhhoooooohhho..",
      ".ohhhhhhhhhhhhhho.",
      ".ohhhhhhhhhhhhhHo.",
      ".ohhhhhhhhhhhhHHo.",
      ".ohHoHhHoooHhHoHo.",
      ".ohHo........oHHo.",
      "..oo..........oo..",
    ]),
    // e de costas
    backBald: sprite(3, [
      ".....LLL..........",
      "....LL............",
      "....L.............",
      "..................",
      "..................",
      "..................",
      "..................",
      "......SSSSSS......",
    ]),
    backHair: sprite(3, [
      "..ohhhhhhhhhhhho..",
      "..ohhhhhhhhhhhHo..",
      "..ohhhhhhhhhhhHo..",
      "..ohhhhhhhhhhHHo..",
      "..ohhhhhhhhhhHHo..",
      "..ohhhhhhhhhHHHo..",
      "..ohHhhHhhHhHHHo..",
      "..oHHHHHHHHHHHHo..",
      "...oHoHHoHHoHHo...",
      "....o.oo.oo.oo....",
    ]),
    backLong: sprite(11, [
      "..ohhhhhhhhhhHHo..",
      "..ohhhhhhhhhhHHo..",
      "..ohHhhhhhhhHHHo..",
      "..oHHHHHHHHHHHHo..",
      "...oooooooooooo...",
    ]),
    phones: sprite(1, [
      "......wwwwww......",
      "....ww......ww....",
      "...w..........w...",
      "..w............w..",
      "..w............w..",
      "..w............w..",
      ".oo............oo.",
      "occo..........occo",
      "ocCo..........oCco",
      "ocCo..........oCco",
      ".oo............oo.",
    ]),
    glasses: sprite(8, [
      "....g..gggg..g....",
      "....g..g..g..g....",
      "....g..g..g..g....",
      "....gggg..gggg....",
    ]),
    // rosto
    open: sprite(8, [".....we....we.....", ".....ee....ee.....", ".....ee....ee....."]),
    shut: sprite(9, [".....oo....oo....."]),
    wide: sprite(7, [".....ee....ee.....", ".....we....we.....", ".....ee....ee.....", ".....ee....ee....."]),
    focus: sprite(7, ["....ooo....ooo....", "......o....o......", ".....ee....ee.....", ".....ee....ee....."]),
    cheeks: sprite(11, ["....rr......rr...."]),
    neutral: sprite(12, ["........mm........"]),
    happy: sprite(11, [".......mmmm.......", "........mm........"]),
    surprised: sprite(11, ["........mm........", "........mm........"]),
    serious: sprite(12, [".......mmm........"]),
    sleepy: sprite(12, ["........m........."]),
    // corpo
    torso: sprite(14, [
      ".....ooooooo......",
      "....ojjwwwjjo.....",
      "....ojjjwjjJo.....",
      "....ojjjjjjJo.....",
      "....ojjjjjjJo.....",
      "....oPPPPPPPo.....",
    ], 1),
    torsoBack: sprite(14, [
      ".....ooooooo......",
      "....ojjjjjjjo.....",
      "....ojwwwwwjo.....",
      "....ojwCCCwjo.....",
      "....ojwwwwwjo.....",
      "....oPPPPPPPo.....",
    ], 1),
    badge: sprite(16, ["..........tt......", "..........tt......"]),
    // braços: o da esquerda; o da direita é o espelho
    armDown: sprite(14, [
      "...oo.............",
      "..ojjo............",
      "..ojJo............",
      "..ojJo............",
      "..osso............",
      "...oo.............",
    ]),
    armOut: sprite(14, [
      "...ooo............",
      "..ojjjo...........",
      ".ossjJo...........",
      ".ossooo...........",
      "..oo..............",
    ]),
    armUp: sprite(9, [
      ".oo...............",
      "osso..............",
      "osso..............",
      "ojJo..............",
      ".ojJo.............",
      "..ojjo............",
      "...ojo............",
    ]),
    stand: sprite(20, [
      ".....opppPppo.....",
      ".....oppo.oPo.....",
      ".....obbo.oBo.....",
      "....obbbo.obbbo...",
    ]),
    // o ciclo do passo: pernas abertas, um pé no ar, pernas abertas, o outro pé no ar
    contactA: sprite(20, [
      ".....opppPppo.....",
      "....oppo...oPPo...",
      "...obbo.....oBBo..",
      "..obbbo.....obbbo.",
    ]),
    passA: sprite(20, [
      ".....opppPppo.....",
      ".....oppo.oPo.....",
      "....obbbo.oPo.....",
      "..........obbbo...",
    ]),
    contactB: sprite(20, [
      ".....opppPppo.....",
      "....oPPo...oppo...",
      "...oBBo.....obbo..",
      "..oBBBo.....obbbo.",
    ]),
    passB: sprite(20, [
      ".....opppPppo.....",
      ".....oppo.oPo.....",
      ".....oppo.obbbo...",
      "....obbbo.........",
    ]),
    // no ar, de joelhos recolhidos; e agachado
    tuck: sprite(20, [
      "....opppppppPo....",
      "...oppooooooPPo...",
      "...obbo....obbo...",
      "....oo......oo....",
    ]),
    crouch: sprite(20, [
      "...oppppppppPPo...",
      "..oppoooooooooPPo.",
      "..oppo......oPPo..",
      ".obbbo......obbbo.",
    ]),
    // sentado, visto de frente: as coxas vêm para a câmera e os joelhos dobram para baixo
    seatedFront: sprite(22, [
      "....oppppPpppo....",
      "...opppppPppppo...",
      "....oppo..oPPo....",
      "...obbbo..obbbo...",
    ]),
    // digitando, visto de frente: o braço desce e a mão vem para o meio do corpo
    armType: sprite(15, [
      "...oo.............",
      "..ojjo............",
      "..ojJo............",
      "..ojjjo...........",
      "...osssoo.........",
      "....ooo...........",
    ]),
    seated: sprite(19, [
      "....opppppppPo....",
      "...oppooooooPPo...",
      "...obbo....obbo...",
      "..obbbo....obbbo..",
    ]),
  };

  // Um desenho vira um traçado por cor, com os pixels vizinhos já juntos.
  function paint(parent, art, palette, mirror = false) {
    const group = el("g", {}, parent), paths = {};
    art.rows.forEach((row, y) => {
      const line = mirror ? [...row].reverse().join("") : row;
      const shift = mirror ? -art.left : art.left;
      for (let x = 0; x < line.length; ) {
        const key = line[x];
        let end = x + 1;
        while (line[end] === key) end++;
        if (palette[key]) paths[key] = (paths[key] ?? "") + `M${(x + shift - WIDE / 2) * PX} ${(art.top + y - TALL) * PX}h${(end - x) * PX}v${PX}h${-(end - x) * PX}z`;
        x = end;
      }
    });
    for (const [key, d] of Object.entries(paths)) el("path", { d, fill: palette[key] }, group);
    return group;
  }

  function create(floor, spec, start) {
    const seed = hash(spec.id);
    const node = el("g", { class: "actor", "data-act": "agent", "data-agent": spec.id }, floor.layer);
    const shadow = el("ellipse", { cx: 0, cy: 1, rx: 17, ry: 6, fill: "#0b0616", opacity: .38 }, node);
    const flip = el("g", {}, node);
    const body = el("g", { "shape-rendering": "crispEdges" }, flip);

    const gear = spec.extra ?? spec.gear ?? "none";
    // o penteado ou o chapéu de cada um
    const style = spec.style ?? (gear === "cap" || gear === "beanie" || gear === "bun" ? gear : ["spiky", "cap", "long", "spiky"][seed % 4]);
    const hat = spec.hat ?? (style === "cap" ? ["#e8554d", "#3f7ad6", "#2fa46f", "#e59a2c", "#8a5bd1"][(seed >>> 4) % 5] : style === "beanie" ? "#e8608a" : "#e8554d");
    const pants = spec.pants ?? ["#3b4a86", "#4c3a63", "#2f5563", "#5a463c"][(seed >>> 2) % 4];
    const shoe = ["#f4f0ea", "#e8554d", "#f2c14e"][(seed >>> 6) % 3];
    const tool = spec.tool === "Claude Code" ? "#e8804f" : spec.tool === "Cursor" ? "#4f6fe0" : "#22a083";
    const palette = {
      o: INK, s: spec.skin, S: shade(spec.skin, .82), L: shade(spec.skin, 1.16), h: spec.hair, H: shade(spec.hair, .7), c: gear === "phones" && style !== "cap" ? "#e8554d" : hat, C: shade(hat, .72),
      w: "#fbf7f0", j: spec.coat, J: shade(spec.coat, .72), p: pants, P: shade(pants, .75), b: shoe, B: shade(shoe, .75), e: INK, m: "#8c2f45", r: "#f08a8a", t: tool,
    };

    const legs = el("g", {}, body);
    const legFrames = ["stand", "contactA", "passA", "contactB", "passB", "seated", "tuck", "crouch", "seatedFront"].map((name) => paint(legs, ART[name], palette));
    // tapa a dobra da cintura quando ele pende pela barriga
    const waist = el("rect", { x: -10, y: -25, width: 20, height: 14, fill: spec.coat, stroke: INK, "stroke-width": 3, display: "none" }, body);
    const upper = el("g", {}, body);
    const arms = (mirror) => {
      const group = el("g", {}, upper);
      const frames = ["armDown", "armOut", "armUp", "armType"].map((name) => paint(group, ART[name], palette, mirror));
      return { group, frames };
    };
    const armBack = arms(false);
    const torso = paint(upper, ART.torso, palette);
    const torsoBack = paint(upper, ART.torsoBack, palette);
    const badge = paint(upper, ART.badge, palette);
    const armFront = arms(true);

    // o braço que estica até as coisas: contorno, manga e mão, em quadradinhos como o resto
    const limb = () => {
      const group = el("g", { class: "limb", display: "none" }, upper);
      return { group, paths: [INK, spec.coat, spec.skin].map((fill) => el("path", { fill }, group)) };
    };
    const limbs = [limb(), limb()];
    function stretch(arm, on, shoulder, tx, ty) {
      arm.group.setAttribute("display", on ? "" : "none");
      if (!on) return;
      const dx = tx - shoulder[0], dy = ty - shoulder[1], count = Math.max(2, Math.ceil(Math.hypot(dx, dy) / 3));
      const d = ["", "", ""];
      const square = (layer, cx, cy, size) => { d[layer] += `M${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}h${size}v${size}h${-size}z`; };
      for (let i = 0; i <= count; i++) {
        const t = i / count, cx = Math.round((shoulder[0] + dx * t) / 1.5) * 1.5, cy = Math.round((shoulder[1] + dy * t) / 1.5) * 1.5, hand = i === count;
        square(0, cx, cy, hand ? 13.5 : 12);
        square(hand || t > .68 ? 2 : 1, cx, cy, hand ? 7.5 : 6);
      }
      arm.paths.forEach((path, i) => path.setAttribute("d", d[i]));
    }

    const head = el("g", {}, upper);
    paint(head, ART.head, palette);
    const face = el("g", {}, head);
    paint(face, ART.cheeks, palette);
    const eyes = ["open", "shut", "wide", "focus"].map((name) => paint(face, ART[name], palette));
    const mouths = ["neutral", "happy", "surprised", "serious", "sleepy"].map((name) => paint(face, ART[name], palette));
    const frontHair = paint(head, ART[style], palette);
    const back = el("g", {}, head);
    paint(back, ART[style === "bald" ? "backBald" : "backHair"], palette);
    if (style === "long") paint(back, ART.backLong, palette);
    if (style === "cap" || style === "beanie") paint(back, ART[style], { ...palette, h: undefined, H: undefined, w: style === "cap" ? palette.C : palette.w });
    if (style === "bun") paint(back, ART.bun, palette);
    if (gear === "phones") paint(head, ART.phones, { o: INK, w: "#c3cae8", c: "#e8554d", C: "#a83a38" });
    if (gear === "glasses") paint(face, ART.glasses, { g: "#6f86c9" });

    // guarda-chuva para o terraço em dia de chuva
    const parasol = el("g", { display: "none" }, upper);
    for (const [x, y, width, height, fill] of [[16, -84, 4, 58, INK], [-30, -84, 66, 6, INK], [-24, -90, 54, 6, "#e8554d"], [-18, -96, 42, 6, "#e8554d"], [-6, -102, 18, 6, "#e8554d"], [-27, -87, 60, 6, "#e8554d"], [-12, -93, 9, 9, "#fbf7f0"], [9, -93, 9, 9, "#fbf7f0"]]) el("rect", { x, y, width, height, fill }, parasol);

    const hand = el("g", { transform: "translate(18 -18)" }, upper);

    // objetos que podem estar na mão
    const holding = {};
    const make = (name, parts) => {
      const group = el("g", { class: "held held-" + name, opacity: 0 }, hand);
      for (const [x, y, width, height, fill] of parts) el("rect", { x, y, width, height, fill }, group);
      holding[name] = group;
    };
    make("cup", [[-3, -9, 12, 12, INK], [0, -6, 6, 6, "#fbf7f0"], [9, -6, 3, 6, INK]]);
    make("can", [[-6, -6, 15, 12, INK], [-3, -3, 9, 6, "#86c8ff"], [9, -9, 6, 3, "#86c8ff"]]);
    make("book", [[-9, -9, 21, 15, INK], [-6, -6, 6, 9, "#e8554d"], [3, -6, 6, 9, "#e8554d"]]);
    make("paddle", [[0, -12, 12, 12, INK], [3, -9, 6, 6, "#e8554d"], [3, 0, 6, 9, "#b98d5e"]]);
    make("pen", [[0, -12, 6, 18, INK], [3, -9, 3, 12, "#4f6fe0"]]);
    make("phone", [[-3, -12, 9, 15, INK], [-1, -10, 5, 11, "#86c8ff"], [0, -8, 3, 3, "#fbf7f0"]]);
    make("paper", [[-3, -12, 18, 21, INK], [0, -9, 12, 15, "#fbf7f0"], [3, -6, 6, 3, "#8d7484"], [3, 0, 6, 3, "#8d7484"]]);

    // Nome e balão no estilo das caixas de diálogo, numa camada acima dos móveis.
    const above = el("g", { class: "over", "data-act": "agent", "data-agent": spec.id }, floor.air);
    const tag = el("g", { class: "tag" }, above);
    const width = spec.name.length * 7 + 30;
    el("rect", { x: -width / 2, y: -108, width, height: 20, rx: 3, fill: "#fbf7f0", stroke: INK, "stroke-width": 2.5 }, tag);
    const dot = el("rect", { x: -width / 2 + 7, y: -102, width: 8, height: 8, fill: tool, stroke: INK, "stroke-width": 1.5 }, tag);
    el("text", { x: 7, y: -94, "text-anchor": "middle", fill: INK, "font-size": 11.5, "font-weight": 800, "font-family": "ui-monospace, monospace" }, tag).textContent = spec.name;

    const bubble = el("g", { class: "bubble-icon", opacity: 0 }, above);
    el("path", { d: "M-24 -150h48v34h-17l-7 8-7-8h-17z", fill: "#fbf7f0", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "miter" }, bubble);
    // o desenho do balão: "glyph" é o nome de um ícone (um número, para o GSAP, não serve)
    const holder = el("g", { transform: "translate(0 -133)" }, bubble);
    let drawn = "";
    const icon = {
      get glyph() { return drawn; },
      set glyph(name) {
        if (name === drawn) return;
        drawn = name;
        holder.replaceChildren();
        if (name) window.AtolIcons.draw(holder, name, { size: 22, color: INK });
      },
    };

    const state = { ...defaults, gx: start[0], gy: start[1] };
    const actor = { id: spec.id, spec, node, above, floor, state, bubble, icon, holding, tag, dot, hand,
      item: { node, x: 0, y: 0, w: .6, d: .6, solid: false } };

    const only = (frames, index) => frames.forEach((frame, i) => frame.setAttribute("display", i === index ? "" : "none"));
    const show = (element, on) => element.setAttribute("display", on ? "" : "none");
    // o ângulo do braço escolhe o quadro: caído, para a frente ou para o alto
    const armFrame = (angle) => (Math.abs(angle) > 120 ? 2 : Math.abs(angle) > 40 ? 1 : 0);
    // dentro do elevador: recorta no vão da porta, para nada ficar de fora
    let hole = null;
    function porthole(on, x, y) {
      const at = actor.floor;
      if (!on || !at.doorway) return node.removeAttribute("clip-path");
      const name = "door-" + at.spec.id + "-" + spec.id.replace(/[^\w-]/g, "");
      if (!hole || hole.parentNode?.parentNode !== at.defs) {
        const clip = el("clipPath", { id: name, clipPathUnits: "userSpaceOnUse" }, at.defs);
        hole = el("polygon", {}, clip);
      }
      // o recorte vale nas medidas do próprio boneco, que está deslocado e ampliado
      hole.setAttribute("points", at.doorway().map(([px, py]) => `${((px - x) / SIZE).toFixed(1)},${((py - y) / SIZE).toFixed(1)}`).join(" "));
      node.setAttribute("clip-path", `url(#${name})`);
    }
    function render() {
      const { gx, gy, sit, armL, armR, head: tilt, nod, hop, eyes: open, face: side, back: turned, moving, lie, mood, blink, breath, squash, stride, hold, swing, raise, lift, perch, umbrella, inside, ride, tip, px, py } = state;
      parasol.setAttribute("display", umbrella > .5 ? "" : "none");
      actor.item.seat = perch > .5 ? actor.chair : null;
      // "ride" é o quanto o andar inteiro o carrega no ar, em pixels da sala (negativo sobe)
      const [x, floorY] = iso(gx, gy), y = floorY - lift + ride;
      porthole(inside > .5, x, y);
      node.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${SIZE})`);
      // "face" e "back" descrevem a direção no chão da sala; com a sala girada, gira junto
      let faceNow = side, backNow = turned > .5;
      if (world.angle) {
        const away = turned > .5 ? -1 : 1;
        const [a, b] = world.spin((away + side) / 2, (away - side) / 2);
        faceNow = a - b >= 0 ? 1 : -1;
        backNow = a + b < -.2;
      }
      const grip = GRIPS[hold];
      // o nome fica logo acima do ponto mais alto: a mão, quando está pendurado
      const overhead = grip === undefined ? y + sit * 8 - hop * SIZE - 16 : y + (grip - hop) * SIZE + 74;
      // "raise" sobe o nome para não cobrir o de quem está ao lado
      above.setAttribute("transform", `translate(${x.toFixed(2)} ${(overhead - raise - (umbrella > .5 ? 28 : 0)).toFixed(2)})`);
      flip.setAttribute("transform", `scale(${faceNow < 0 ? -1 : 1} 1)`);
      // Cada situação tem o seu desenho; nada estica nem gira os pixels.
      // O quadro do passo vem de "stride", que anda junto com a distância.
      const airborne = hop > 4, crouched = !airborne && squash > .25, seated = sit > .5;
      const walking = moving > .5 && !airborne && !crouched && !seated;
      const step = walking ? ((Math.floor(stride) % 4) + 4) % 4 : -1;
      // pendurado, gira em torno de onde está sendo segurado; "swing" é o balanço na tela
      const turn = swing * (faceNow < 0 ? -1 : 1);
      const belly = hold === "belly", dangling = grip !== undefined;
      // agarrado em alguma coisa, o corpo gira em volta da mão (px, py) e as pernas voam
      const flung = tip ? `rotate(${tip.toFixed(2)} ${px} ${py}) ` : "";
      body.setAttribute("transform", dangling
        ? `translate(0 ${(-hop).toFixed(2)}) rotate(${(turn + (hold === "feet" ? 180 : 0)).toFixed(2)} 0 ${grip})`
        : hold === "air" ? `translate(0 ${(-hop).toFixed(2)}) rotate(${turn.toFixed(2)} 0 -34)`
        : `${flung}translate(0 ${(-hop - lie * 4).toFixed(2)}) rotate(${(lie * -70).toFixed(2)} 0 -14)`);
      // as pernas pendentes se mexem, uma de cada vez
      // de costas, sentado, as pernas ficam à frente dele: não aparecem
      legs.setAttribute("display", seated && backNow && !dangling ? "none" : "");
      only(legFrames, dangling ? (Math.floor(stride) % 2 ? 4 : 2) : airborne ? 6 : crouched ? 7 : seated ? (backNow ? 5 : 8) : walking ? step + 1 : 0);
      // pela barriga ele dobra ao meio: a cintura no alto, cabeça e braços caindo de um lado,
      // as pernas do outro
      legs.setAttribute("transform", belly ? "translate(-13 -6) rotate(24 0 -14) translate(0 -14) scale(1 1.6) translate(0 14)" : "");
      waist.setAttribute("display", belly ? "" : "none");
      // o tronco só desce (sentado ou agachado): se subisse, abriria uma fresta na cintura
      upper.setAttribute("transform", belly ? "translate(3 -4) rotate(148 0 -14)" : `translate(0 ${!dangling && (seated || crouched) ? PX * (seated && !backNow ? 3 : 2) : 0})`);
      // no ar os braços abrem sozinhos
      // sentado e de frente, os braços que digitam descem para o meio do corpo
      const typing = seated && !backNow && !dangling;
      const arm = (angle) => (typing && Math.abs(angle) > 40 && Math.abs(angle) <= 120 ? 3 : airborne && !dangling && Math.abs(angle) <= 40 ? 1 : armFrame(angle));
      only(armBack.frames, arm(armL));
      only(armFront.frames, arm(armR));
      const { reach, rx, ry, reachL, lx, ly } = state;
      // de costas, o braço esticado passa por trás do tronco
      const spotFor = backNow ? armBack.group : head;
      if (limbs[1].group.nextSibling !== spotFor) for (const arm of limbs) upper.insertBefore(arm.group, spotFor);
      show(armFront.group, reach < .5);
      show(armBack.group, reachL < .5);
      stretch(limbs[0], reach > .5, [10.5, -27], rx, ry);
      stretch(limbs[1], reachL > .5, [-10.5, -27], lx, ly);
      // andando, os braços balançam ao contrário das pernas
      armBack.group.setAttribute("transform", `translate(${step === 2 ? PX : 0} ${step === 0 ? -PX : 0})`);
      armFront.group.setAttribute("transform", `translate(${step === 0 ? -PX : 0} ${step === 2 ? -PX : 0})`);
      hand.setAttribute("transform", ["translate(15 -18)", "translate(21 -24)", "translate(18 -45)"][armFrame(armR)]);
      head.setAttribute("transform", `translate(${Math.max(-1, Math.min(1, Math.round(tilt / 8))) * PX} ${Math.max(0, Math.round(nod / 4) * PX) + (breath > .5 && !walking ? PX : 0)})`);
      const rear = backNow;
      show(face, !rear);
      show(frontHair, !rear);
      show(back, rear);
      show(torso, !rear);
      show(badge, !rear);
      show(torsoBack, rear);
      const shut = open <= .5 || blink > .5, feeling = Math.round(mood);
      only(eyes, shut ? 1 : feeling === 2 ? 2 : feeling === 3 ? 3 : 0);
      only(mouths, feeling);
      // a sombra fica no chão e encolhe quando o andar o carrega para o alto
      const up = Math.max(hop, -ride);
      shadow.setAttribute("cy", (1 - ride / SIZE).toFixed(2));
      shadow.setAttribute("rx", Math.max(8, 17 - up * .16));
      shadow.setAttribute("opacity", Math.max(.12, .38 - up * .004));
      const [vx, vy] = world.view(gx, gy);
      Object.assign(actor.item, { x: vx - .3, y: vy - .3 });
    }

    for (const key of Object.keys(defaults)) {
      Object.defineProperty(actor, key, {
        enumerable: true,
        get: () => state[key],
        // reordenar a sala custa caro: só quando alguém muda de lugar
        set: (value) => {
          const same = state[key] === value;
          // o GSAP repete o mesmo número a cada quadro: sem mudança, não há o que redesenhar.
          // "gx" e "gy" iguais ainda redesenham, que é como se pede isso depois de girar a sala
          if (same && key !== "gx" && key !== "gy") return;
          state[key] = value;
          render();
          if (!same && (key === "gx" || key === "gy" || key === "perch")) sort(floor);
        },
      });
    }
    // levanta do assento na hora, voltando para a frente dele
    actor.stand = () => {
      if (state.perch > .5) {
        const from = actor.chair?.from;
        actor.perch = 0;
        actor.lift = 0;
        if (from) { actor.gx = from[0]; actor.gy = from[1]; }
      }
      if (state.sit > .5) actor.sit = 0;
    };
    floor.items.push(actor.item);
    render();
    sort(floor);
    return actor;
  }

  // Ordem de pintura isométrica: quem está atrás num dos eixos é pintado antes.
  function behind(a, b) {
    const ax = a.x + a.w <= b.x + .02, ay = a.y + a.d <= b.y + .02, bx = b.x + b.w <= a.x + .02, by = b.y + b.d <= a.y + .02;
    if ((ax || ay) && !(bx || by)) return true;
    if ((bx || by) && !(ax || ay)) return false;
    // lado a lado ou um em cima do outro: vale quem está mais perto da câmera
    // e, no empate (sentado num sofá), o boneco aparece
    const lean = (item) => item.x + item.y + (item.w + item.d) / 2 + (item.node.classList?.contains("actor") ? .35 : 0);
    return lean(a) <= lean(b);
  }
  function sort(floor) {
    if (floor.sorting) return;
    // os móveis são medidos no chão da sala; para ordenar, vale como a câmera os vê
    // sempre na mesma medida dos bonecos (a partir do centro), mesmo sem giro
    const seen = floor.items.map((item) => (item.node.classList.contains("prop") ? { node: item.node, ...world.footprint(item.x, item.y, item.w, item.d) } : item));
    const layers = [...seen].sort((a, b) => (a.x + a.y + a.w / 2 + a.d / 2) - (b.x + b.y + b.w / 2 + b.d / 2));
    const before = layers.map(() => []);
    for (let i = 0; i < layers.length; i++) {
      const a = layers[i];
      for (let j = i + 1; j < layers.length; j++) {
        const b = layers[j];
        if (a.x + a.w - a.y <= b.x - (b.y + b.d) || b.x + b.w - b.y <= a.x - (a.y + a.d)) continue;
        if (behind(a, b)) before[j].push(i); else before[i].push(j);
      }
    }
    const order = [], done = new Set();
    const visit = (index) => {
      if (done.has(index)) return;
      done.add(index);
      before[index].forEach(visit);
      order.push(layers[index].node);
    };
    layers.forEach((_, index) => visit(index));
    // quem está sentado fica entre as peças do assento: atrás do encosto quando ele está
    // virado para a câmera, na frente de tudo quando não está
    for (const item of floor.items) {
      if (!item.seat) continue;
      const [back, base] = item.seat.nodes, parts = [back, base].filter((node) => node && order.includes(node));
      const mine = order.indexOf(item.node);
      if (mine < 0 || !parts.length) continue;
      // de costas, ele aparece inteiro na frente do encosto (que sobra dos lados e acima); de frente, atrás dele
      const wanted = item.seat.behind ? [base, item.node, back] : [back, base, item.node];
      const start = Math.max(...parts.map((node) => order.indexOf(node)));
      const before = order.slice(0, start + 1).filter((node) => node !== item.node && !parts.includes(node));
      const after = order.slice(start + 1).filter((node) => node !== item.node && !parts.includes(node));
      order.splice(0, order.length, ...before, ...wanted.filter((node) => node === item.node || parts.includes(node)), ...after);
    }
    // quem está na mão passa na frente de tudo
    const lifted = new Set(floor.items.filter((item) => item.lifted).map((item) => item.node));
    if (lifted.size) order.sort((a, b) => lifted.has(a) - lifted.has(b));
    // Só mexe no DOM quando a ordem muda de verdade.
    let cursor = floor.layer.firstChild;
    for (const node of order) {
      if (node === cursor) cursor = cursor.nextSibling;
      else floor.layer.insertBefore(node, cursor);
    }
  }

  return { create, sort, behind, defaults, paint, ART, GRIPS, SIZE };
})();

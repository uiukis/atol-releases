// Ícones em pixel art, no mesmo traço dos bonecos: nada de emoji. Cada um é uma grade
// de 9 colunas; "#" usa a cor de quem desenha, as letras têm cor própria.
window.AtolIcons = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const COLORS = { k: "#1c1426", r: "#e8554d", y: "#f2b632", g: "#3f9e58", b: "#4f7fe0", c: "#6fbdf5", w: "#fbf7f0", p: "#f0608a", n: "#a2714d", a: "#8d93ac", o: "#f08a3c", s: "#efbd98" };
  const ART = {
    laptop: [".........", ".kkkkkkk.", ".kccccck.", ".kcwccck.", ".kccccck.", ".kkkkkkk.", "kaaaaaaak", "kkkkkkkkk", "........."],
    check: [".........", "........g", ".......gg", "......gg.", "g....gg..", "gg..gg...", ".gggg....", "..gg.....", "........."],
    flask: ["..kkkkk..", "...k.k...", "...k.k...", "..k...k..", "..kgggk..", ".kggwggk.", ".kgggggk.", ".kkkkkkk.", "........."],
    burst: ["....r....", ".r..r..r.", "..r.y.r..", "...yyy...", "rryywyyrr", "...yyy...", "..r.y.r..", ".r..r..r.", "....r...."],
    spark: ["....#....", "....#....", "...###...", ".#######.", "...###...", "....#....", "....#....", ".........", "........."],
    search: ["..kkk....", ".kcwck...", "kcwccck..", "kcccccck.", "kccccck..", ".kccck...", "..kkkkk..", "......kk.", ".......kk"],
    note: [".kkkkkk..", ".kwwwwkk.", ".kwaaawk.", ".kwwwwwk.", ".kwaaawk.", ".kwwwwwk.", ".kwaawwk.", ".kkkkkkk.", "........."],
    wrench: [".....aa..", "....aa..a", "....aaaaa", "....aaaa.", "...aaa...", "..aaa....", ".aaa.....", "aaa......", "aa......."],
    bulb: ["..kkkkk..", ".kyywyyk.", ".kywyyyk.", ".kyyyyyk.", "..kyyyk..", "...kyk...", "...aaa...", "...aaa...", "....a...."],
    question: ["..bbbbb..", ".bb...bb.", "......bb.", ".....bb..", "....bb...", "....bb...", ".........", "....bb...", "....bb..."],
    alert: ["...rrr...", "...rrr...", "...rrr...", "...rrr...", "....r....", ".........", "...rrr...", "...rrr...", "........."],
    coffee: ["..a..a...", "..a..a...", "...a..a..", "kkkkkkk..", "kwwwwwkkk", "kwnnnwk.k", "kwwwwwkkk", ".kwwwk...", "..kkk...."],
    star: ["....y....", "...yyy...", "...ywy...", "yyyywyyyy", ".yyyyyyy.", "..yyyyy..", "..yyyyy..", ".yy...yy.", ".y.....y."],
    trophy: [".kkkkkkk.", "kkyywyykk", "k.kywyk.k", "kkkyyykkk", "...kyk...", "....y....", "...kyk...", "..kyyyk..", "..kkkkk.."],
    music: ["...######", "...######", "...#....#", "...#....#", "...#....#", ".###..###", "####.####", "###..###.", "........."],
    party: ["g...y...p", "..p...c..", "....o...y", ".c.oo.g..", "...ooo...", "..ooo....", ".ooo..p..", "ooo......", "oo......."],
    angry: ["r.......r", ".r.....r.", "..r...r..", ".........", ".kk...kk.", ".kk...kk.", ".........", "..rrrrr..", ".r.....r."],
    smile: [".........", ".kk...kk.", ".kk...kk.", ".........", "k.......k", "k.......k", ".kk...kk.", "...kkk...", "........."],
    surprised: [".........", ".kk...kk.", ".kk...kk.", ".........", "...kkk...", "..k...k..", "..k...k..", "...kkk...", "........."],
    blush: [".........", ".kk...kk.", ".........", "pp.....pp", "pp.....pp", ".........", "...kkk...", ".........", "........."],
    dizzy: ["..bbbbb..", ".b.....b.", "b..bbb..b", "b.b...b.b", "b.b.b.b.b", "b.b.bb..b", "b..b....b", ".b..bbbb.", "..bb....."],
    wave: ["...s.s...", ".s.s.s...", ".s.s.s.s.", ".s.s.s.s.", ".sssssss.", "sssssssss", "ssssssss.", ".ssssss..", "..ssss..."],
    mail: [".........", "kkkkkkkkk", "kkwwwwwkk", "kwkwwwkwk", "kwwkwkwwk", "kwwwkwwwk", "kwwwwwwwk", "kkkkkkkkk", "........."],
    eyes: [".........", ".kk...kk.", "kwwk.kwwk", "kwkk.kwkk", "kwkk.kwkk", "kwwk.kwwk", ".kk...kk.", ".........", "........."],
    bug: ["..k...k..", "...k.k...", "..rrrrr..", "krrkrkrrk", ".rrrkrrr.", "krkrkrkrk", ".rrrkrrr.", "k.rrkrr.k", "...rrr..."],
    thumb: ["....ss...", "....ss...", "...sss...", "..ssss...", "bbsssssss", "bbssssss.", "bbsssssss", "bbssssss.", ".bsssss.."],
    rocket: ["....r....", "...rrr...", "...www...", "...wcw...", "...www...", "..rwwwr..", ".rr.w.rr.", "...yoy...", "....y...."],
    send: [".........", "bbbbbbbbb", ".bbbbbbbb", "..bbbbbb.", "....bbb..", "bbbbbb...", "....bb...", "....b....", "........."],
    handshake: [".........", "b.......g", "bb.....gg", "bbss.ssgg", "bbsssssgg", "bbsssssgg", "..sssss..", "...s.s...", "........."],
    map: [".........", "kkk...kkk", "kggkkkyyk", "kgggkyyyk", "kggrkyyyk", "kgggkyryk", "kggkkkyyk", "kkk...kkk", "........."],
    heart: [".........", ".##...##.", "####.####", "#w#######", "#########", ".#######.", "..#####..", "...###...", "....#...."],
    snow: [".........", "...ccc...", ".c.cwc.c.", "..ccccc..", "ccwcccwcc", "..ccccc..", ".c.cwc.c.", "...ccc...", "........."],
    bone: [".........", ".ww......", "wwww.....", ".wwww....", "...www...", "....wwww.", ".....wwww", "......ww.", "........."],
    bowl: [".........", ".........", "...nnn...", "..nnnnn..", ".kkkkkkk.", "rrrrrrrrr", "rrwwwwwrr", ".rrrrrrr.", "........."],
    ball: ["..kkkkk..", ".kpppppk.", "kpwwppppk", "kpwpppppk", "kpppppppk", "kpppppppk", "kpppppppk", ".kpppppk.", "..kkkkk.."],
    bolt: [".....yy..", "....yy...", "...yy....", "..yyyyyy.", ".....yy..", "....yy...", "...yy....", "...y.....", "........."],
    drop: ["....c....", "....c....", "...ccc...", "..ccccc..", ".ccwcccc.", ".cwccccc.", ".ccccccc.", "..ccccc..", "........."],
    leaf: [".......gg", "....ggggg", "..ggggwgg", ".gggwwgg.", ".ggwggg..", ".gwgggg..", ".wggg....", "w........", "........."],
    lock: ["...kkk...", "..k...k..", "..k...k..", ".kkkkkkk.", ".kyyyyyk.", ".kyykyyk.", ".kyykyyk.", ".kyyyyyk.", ".kkkkkkk."],
    signal: ["..ccccc..", ".c.....c.", "c..ccc..c", "..c...c..", "....c....", "...ccc...", "....a....", "...aaa...", "..aaaaa.."],
    // os da interface usam a cor do texto
    gear: ["...###...", ".#.###.#.", "#########", ".###.###.", "###...###", ".###.###.", "#########", ".#.###.#.", "...###..."],
    left: ["...#.....", "..##.....", ".#######.", "..##...##", "...#....#", "........#", ".......##", "..######.", "........."],
    right: [".....#...", ".....##..", ".#######.", "##...##..", "#....#...", "#........", "##.......", ".######..", "........."],
    shake: [".........", "#..###..#", ".#.###.#.", "#..###..#", ".#.###.#.", "#..###..#", ".#.###.#.", "#..###..#", "........."],
    broom: [".......##", "......##.", ".....##..", "....##...", "..####...", ".######..", "#######..", "#.#.##...", "#.#......"],
    eye: [".........", ".........", "..#####..", ".#..#..#.", "#..###..#", ".#..#..#.", "..#####..", ".........", "........."],
    info: ["...###...", "...###...", ".........", "..####...", "...###...", "...###...", "...###...", "..#####..", "........."],
    dice: [".........", ".#######.", ".#.#####.", ".#######.", ".###.###.", ".#######.", ".#####.#.", ".#######.", "........."],
    pin: ["...###...", "..#####..", ".##...##.", ".##...##.", ".###.###.", "..#####..", "...###...", "....#....", "........."],
    pencil: ["......##.", ".....####", "....###.#", "...###.#.", "..###.#..", ".###.#...", ".##.#....", ".###.....", "##......."],
    sun: ["....y....", ".y..y..y.", "..yyyyy..", "..yywyy..", "yyywyyyyy", "..yyyyy..", "..yyyyy..", ".y..y..y.", "....y...."],
    dusk: [".........", "....o....", ".o..o..o.", "..oyyyo..", "..yyyyy..", ".yyyyyyy.", "#########", ".........", ".#######."],
    moon: ["...yyy...", "..yyy....", ".yyy.....", ".yyy.....", ".yyy.....", ".yyyy...y", "..yyyyyy.", "...yyyy..", "........."],
    rain: ["...aaa...", ".aaaaaaa.", "aaaaaaaaa", "aaaaaaaaa", ".........", ".c..c..c.", "c..c..c..", ".........", ".c..c..c."],
    clear: ["..y......", "y.y.y....", ".yyy.....", "yyyaaa...", ".yaaaaaa.", ".aaaaaaaa", ".aaaaaaaa", "..aaaaaa.", "........."],
    sound: [".........", "...##..#.", "..###...#", "#####.#.#", "#####.#.#", "#####.#.#", "..###...#", "...##..#.", "........."],
    mute: [".........", "...##....", "..###....", "#####.#.#", "#####..#.", "#####.#.#", "..###....", "...##....", "........."],
    pad: [".........", ".........", ".#######.", "##.######", "#...##.#.", "##.####.#", "#########", ".##...##.", "........."],
    sleep: ["....#####", ".......#.", "......#..", ".....#...", "####.####", "..#......", ".#.......", "####.....", "........."],
  };
  const has = (name) => Object.hasOwn(ART, name);

  // um traçado por cor, com os pixels vizinhos juntos
  function paths(name, size) {
    const unit = size / 9, found = {};
    ART[name].forEach((row, y) => {
      for (let x = 0; x < row.length; ) {
        const key = row[x];
        let end = x + 1;
        while (row[end] === key) end++;
        if (key !== ".") found[key] = (found[key] ?? "") + `M${+(x * unit - size / 2).toFixed(2)} ${+(y * unit - size / 2).toFixed(2)}h${+((end - x) * unit).toFixed(2)}v${+unit.toFixed(2)}h${-((end - x) * unit).toFixed(2)}z`;
        x = end;
      }
    });
    return Object.entries(found);
  }
  const node = (tag, attrs, parent) => {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    parent?.append(element);
    return element;
  };
  // dentro de uma cena: desenha centrado em (x, y); o que não é ícone vira texto
  function draw(parent, name, { x = 0, y = 0, size = 18, color = "#1c1426" } = {}) {
    const group = node("g", { "shape-rendering": "crispEdges", "pointer-events": "none" }, parent);
    const inner = node("g", x || y ? { transform: `translate(${x} ${y})` } : {}, group);
    if (has(name)) for (const [key, d] of paths(name, size)) node("path", { d, fill: key === "#" ? color : COLORS[key] }, inner);
    else node("text", { y: size * .35, "text-anchor": "middle", "font-size": size, "font-weight": 800, "font-family": "ui-monospace, monospace", fill: color }, inner).textContent = name;
    return group;
  }
  // na interface: um <svg> do tamanho do texto
  function svg(name, size = 16) {
    // na interface vale o desenho da biblioteca (glifos.js), numa cor só; sem ele, o nosso colorido
    const glyph = window.AtolGlyphs?.[name];
    if (glyph) {
      const element = node("svg", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", class: "ico" });
      node("path", { d: glyph, fill: "currentColor" }, element);
      return element;
    }
    const element = node("svg", { viewBox: "-9 -9 18 18", width: size, height: size, "aria-hidden": "true", class: "ico", "shape-rendering": "crispEdges" });
    for (const [key, d] of paths(name, 18)) node("path", { d, fill: key === "#" ? "currentColor" : COLORS[key] }, element);
    return element;
  }
  // botão com ícone e, se houver, texto
  function label(target, name, text = "") {
    const parts = [svg(name)];
    if (text) parts.push(Object.assign(document.createElement("span"), { textContent: text }));
    target.replaceChildren(...parts);
  }
  return { has, draw, svg, label };
})();

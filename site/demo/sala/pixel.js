// Transforma desenho liso em pixel art: cada forma vira degraus numa grade comum e o
// objeto inteiro ganha o contorno escuro dos sprites. Classes, cores e animações ficam
// nos mesmos elementos; só a geometria muda. É síncrono e sem sorteio.
window.AtolPixel = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#1c1426";
  // partes que se mexem sozinhas ganham contorno próprio, que anda junto com elas
  const MOVING = ".arm,.crate,.holo,.wheel,.rocket,.dish";
  const number = (node, name) => Number(node.getAttribute(name) || 0);

  // linhas da grade (pelo centro do pixel) que um polígono cobre
  function polygon(points, px, add) {
    const ys = points.map((p) => p[1]);
    for (let row = Math.floor(Math.min(...ys) / px); row <= Math.floor(Math.max(...ys) / px); row++) {
      const y = (row + .5) * px, cuts = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i], [bx, by] = points[(i + 1) % points.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) add(row, Math.round(cuts[i] / px), Math.round(cuts[i + 1] / px));
    }
  }
  function ellipse(cx, cy, rx, ry, px, add) {
    for (let row = Math.floor((cy - ry) / px); row <= Math.floor((cy + ry) / px); row++) {
      const t = ((row + .5) * px - cy) / ry;
      if (Math.abs(t) > 1) continue;
      const half = rx * Math.sqrt(1 - t * t);
      add(row, Math.round((cx - half) / px), Math.round((cx + half) / px));
    }
  }
  // um traço grosso é uma fileira de quadrilongos
  function stroke(points, width, px, add) {
    const half = Math.max(px, width) / 2;
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1], length = Math.hypot(bx - ax, by - ay) || 1;
      const nx = (-(by - ay) / length) * half, ny = ((bx - ax) / length) * half;
      polygon([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]], px, add);
    }
  }

  function trace(node, px, add) {
    const tag = node.tagName;
    const list = () => node.getAttribute("points").trim().split(/\s+/).map((pair) => pair.split(",").map(Number));
    if (tag === "polygon") polygon(list(), px, add);
    else if (tag === "polyline") stroke(list(), number(node, "stroke-width"), px, add);
    else if (tag === "rect") {
      const x = number(node, "x"), y = number(node, "y"), w = number(node, "width"), h = number(node, "height");
      polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], px, add);
    } else if (tag === "ellipse") ellipse(number(node, "cx"), number(node, "cy"), number(node, "rx"), number(node, "ry"), px, add);
    else if (tag === "circle") ellipse(number(node, "cx"), number(node, "cy"), number(node, "r"), number(node, "r"), px, add);
    else return false;
    return true;
  }

  /* apply(grupo): converte tudo o que houver dentro, menos sprites (que já são pixel),
     o que estiver deslocado por transform, e o que for marcado em "skip". */
  function apply(root, { px = 4, outline = true, skip = "" } = {}) {
    const filled = new Set();
    const nodes = Array.from(root.querySelectorAll("polygon,polyline,rect,ellipse,circle")).filter((node) => {
      for (let at = node; at && at !== root; at = at.parentNode) {
        if (at.hasAttribute("transform") || at.classList.contains("sprite") || (skip && at.matches(skip)) || at.matches(MOVING)) return false;
      }
      return !node.classList.contains("chalk") && !node.classList.contains("raw");
    });
    for (const node of nodes) {
      const runs = [];
      const solid = Number(node.getAttribute("opacity") ?? 1) > .5 && (node.getAttribute("fill") ?? "#000").length !== 9;
      const line = node.tagName === "polyline";
      const known = trace(node, px, (row, from, to) => {
        if (to <= from) return;
        runs.push(`M${from * px} ${row * px}h${(to - from) * px}v${px}h${(from - to) * px}z`);
        if (solid) for (let column = from; column < to; column++) filled.add(row * 8192 + column);
      });
      if (!known) continue;
      const path = document.createElementNS(NS, "path");
      for (const { name, value } of Array.from(node.attributes)) {
        if (!["points", "x", "y", "width", "height", "cx", "cy", "rx", "ry", "r", "stroke", "stroke-width"].includes(name)) path.setAttribute(name, value);
      }
      path.setAttribute("d", runs.join("") || "M0 0");
      if (line) path.setAttribute("fill", node.getAttribute("stroke") ?? "#000");
      path.setAttribute("shape-rendering", "crispEdges");
      node.replaceWith(path);
    }
    for (const part of Array.from(root.querySelectorAll(MOVING))) {
      if (!part.parentElement.closest(MOVING) || !root.contains(part.parentElement.closest(MOVING))) apply(part, { px, outline, skip });
    }
    if (!outline || !filled.size) return;
    // o contorno: todo pixel vazio encostado num cheio
    const edge = new Set();
    for (const key of filled) for (const next of [key - 1, key + 1, key - 8192, key + 8192]) if (!filled.has(next)) edge.add(next);
    let d = "";
    for (const key of edge) {
      const row = Math.round(key / 8192), column = key - row * 8192;
      d += `M${column * px} ${row * px}h${px}v${px}h${-px}z`;
    }
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", "outline");
    path.setAttribute("d", d);
    path.setAttribute("fill", INK);
    path.setAttribute("shape-rendering", "crispEdges");
    path.setAttribute("pointer-events", "none");
    root.insertBefore(path, root.firstChild);
  }
  return { apply };
})();

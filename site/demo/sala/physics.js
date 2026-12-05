// Física das salas: gravidade, quique, atrito e paredes. Dá para agarrar, arremessar e
// cutucar bonecos e objetos. É interação ao vivo (usa o relógio), por isso fica fora
// dos filmes, que só usam timelines.
window.AtolPhysics = (() => {
  const { gsap, AtolWorld: world, AtolActors } = window;
  const { iso, el, W, D, CENTER } = world;
  const around = (x, y) => world.spin(x, y);
  const U = 36, H = 18;
  const pull = () => ({ lua: 420, pesada: 2800 })[window.AtolPrefs?.get("gravity")] ?? 1500;

  // ponto da tela -> ponto do chão da sala
  function toFloor(room, event) {
    const matrix = room.node.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { ...unproject(p.x, p.y), x: p.x, y: p.y };
  }
  // desfaz a projeção e depois o giro
  function unproject(x, y) {
    const rx = (x - CENTER[0]) / U, ry = (y - CENTER[1]) / H;
    const u = (rx + ry) / 2, v = (ry - rx) / 2, angle = world.angle, cos = Math.cos(angle), sin = Math.sin(angle);
    return { gx: u * cos + v * sin + W / 2, gy: v * cos - u * sin + D / 2 };
  }
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // Cada móvel ganha um miolo próprio: a física mexe nele sem brigar com as animações.
  function bodyOf(room, node) {
    room.bodies ??= new Map();
    let body = room.bodies.get(node);
    if (body) return body;
    const item = room.items.find((entry) => entry.node === node);
    if (!item) return null;
    const inner = el("g", {});
    inner.append(...node.childNodes);
    node.append(inner);
    const weight = clamp(item.w * item.d, .3, 5);
    body = { item, inner, weight, home: [item.x, item.y], dx: 0, dy: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, turn: 0 };
    room.bodies.set(node, body);
    return body;
  }
  function draw(room, body) {
    const { item, home, dx, dy, z, turn } = body;
    const [x0, y0] = iso(home[0] + item.w / 2, home[1] + item.d / 2);
    const [x1, y1] = iso(home[0] + item.w / 2 + dx, home[1] + item.d / 2 + dy);
    body.inner.setAttribute("transform", `translate(${(x1 - x0).toFixed(1)} ${(y1 - y0 - z).toFixed(1)}) rotate(${turn.toFixed(1)} ${x0.toFixed(1)} ${y0.toFixed(1)})`);
    item.x = home[0] + dx;
    item.y = home[1] + dy;
    item.shadow?.setAttribute("transform", `translate(${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)})`);
  }

  function dust(room, gx, gy, power = 1) {
    const [x, y] = iso(gx, gy);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const size = 5 + (i % 3) * 3;
      const puff = el("rect", { x: x - size / 2, y: y - size / 2, width: size, height: size, fill: "#e9ddf2", opacity: .7, "pointer-events": "none", "shape-rendering": "crispEdges" }, room.air);
      gsap.to(puff, { x: Math.cos(angle) * 34 * power, y: Math.sin(angle) * 17 * power - 8, scale: 1.8, opacity: 0, duration: .5 + (i % 3) * .08, ease: "power2.out", onComplete: () => puff.remove() });
    }
  }

  // Um passo da simulação de um corpo; devolve false quando ele sossega.
  // teto: nada passa daqui, por mais que se sacuda
  const CEILING = 240;
  function step(state, dt, onHit) {
    state.vz -= pull() * dt;
    state.z += state.vz * dt;
    if (state.z > CEILING) { state.z = CEILING; state.vz = Math.min(state.vz, 0); }
    state.px += state.vx * dt;
    state.py += state.vy * dt;
    for (const [axis, speed, limit] of [["px", "vx", W], ["py", "vy", D]]) {
      if (state[axis] < .35 || state[axis] > limit - .35) { state[axis] = clamp(state[axis], .35, limit - .35); state[speed] *= -.6; state.spin *= -.7; }
    }
    if (state.z > 0) return true;
    state.z = 0;
    const impact = -state.vz;
    if (impact > 90) { onHit?.(impact); state.vz = impact * state.bounce; } else state.vz = 0;
    state.vx *= .72;
    state.vy *= .72;
    state.spin *= .6;
    return state.vz > 0 || Math.hypot(state.vx, state.vy) > .15;
  }

  function create({ onSettle, onPick, onHit, sound } = {}) {
    const moving = new Map();
    let drag = null, swallow = false;

    function run(key, state, apply, done) {
      moving.get(key)?.stop();
      let last = null;
      const tick = (time) => {
        const dt = Math.min(.033, last === null ? .016 : time - last);
        last = time;
        const alive = step(state, dt, (impact) => state.hit(impact));
        apply(state);
        if (!alive) { entry.stop(); done?.(); }
      };
      const entry = { stop: () => { gsap.ticker.remove(tick); moving.delete(key); } };
      moving.set(key, entry);
      gsap.ticker.add(tick);
    }

    function launchProp(room, node, { vx = 0, vy = 0, vz = 340 } = {}) {
      const body = bodyOf(room, node);
      if (!body) return;
      const { item, home, weight } = body;
      const half = [item.w / 2, item.d / 2];
      const state = { px: home[0] + body.dx + half[0], py: home[1] + body.dy + half[1], z: body.z, vx: vx / Math.sqrt(weight), vy: vy / Math.sqrt(weight), vz: vz / Math.pow(weight, .3), spin: (vx - vy) * 26 / weight || 60 / weight, bounce: clamp(.52 - weight * .06, .18, .46),
        hit: (impact) => { if (impact > 260) { dust(room, state.px, state.py, Math.min(1.6, weight / 2 + .5)); sound?.("thud"); gsap.fromTo(node, { scaleY: .86, transformOrigin: "50% 100%" }, { scaleY: 1, duration: .3, ease: "elastic.out(1, .4)" }); } } };
      const struck = new Set();
      run(node, state, () => {
        collide(room, state, node, struck);
        body.dx = state.px - half[0] - home[0];
        body.dy = state.py - half[1] - home[1];
        body.z = state.z;
        // no ar gira; no chão volta a ficar de pé
        body.turn = state.z > 1 ? body.turn + state.spin * .016 : body.turn * .8;
        draw(room, body);
        AtolActors.sort(room);
      }, () => { body.turn = 0; body.z = 0; draw(room, body); AtolActors.sort(room); });
    }

    /* ---------- pendurado na mão ---------- */
    // altura de cada ponto e quanto o boneco sobe quando é pego por ali
    const lifts = { head: 26, belly: 48, feet: 80 };
    // em que parte do boneco o ponteiro está
    function partAt(actor, point) {
      const height = (point.y - iso(actor.gx, actor.gy)[1]) / AtolActors.SIZE + actor.hop;
      return height < -34 ? "head" : height < -13 ? "belly" : "feet";
    }
    // a parte pega fica exatamente embaixo do ponteiro
    function place({ actor, part, point }) {
      const grip = AtolActors.GRIPS[part], size = AtolActors.SIZE;
      const wanted = unproject(point.x, point.y - (grip - lifts[part]) * size);
      actor.gx = clamp(wanted.gx, .4, W - .4);
      actor.gy = clamp(wanted.gy, .4, D - .4);
      actor.hop = Math.max(0, (iso(actor.gx, actor.gy)[1] - point.y) / size + grip);
    }
    function dangle(held) {
      const { actor, room, part } = held;
      actor.item.lifted = true;
      Object.assign(actor, { sit: 0, lie: 0, moving: 0, back: 0, squash: 0, nod: 0, head: 0, eyes: 1, mood: 2, stride: 0, swing: 0, hold: part });
      place(held);
      AtolActors.sort(room);
      actor.icon.glyph = { head: "surprised", belly: "blush", feet: "smile" }[part];
      gsap.set(actor.bubble, { opacity: 1, scale: 1 });
      document.body.style.cursor = "grabbing";
      // "sway" é o balanço; "flip", quanto falta para virar de ponta-cabeça quem foi pego pelo pé
      let spin = 0, clock = 0, sway = 0, flip = part === "feet" ? 180 : 0;
      actor.swing = -flip;
      held.tick = (time, delta) => {
        const dt = Math.min(.033, delta / 1000);
        clock += dt;
        // parado, o balanço morre devagar; mexendo, o corpo fica para trás
        held.speed *= Math.exp(-6 * dt);
        const target = clamp(held.speed * .045, -55, 55) + Math.sin(clock * 2.4) * 4;
        spin += (target - sway) * 70 * dt;
        spin *= Math.exp(-2.4 * dt);
        sway += spin * dt;
        // puxado pelo pé: o corpo tomba de uma vez, passa um pouco do ponto e assenta
        if (flip) {
          const done = Math.min(1, clock / .45), eased = 1 + 2.4 * (done - 1) ** 3 + 1.4 * (done - 1) ** 2;
          flip = done < 1 ? 180 * (1 - eased) || .001 : 0;
        }
        actor.swing = sway - flip;
        const busy = Math.abs(held.speed) > 60;
        actor.stride += dt * (busy ? 7 : 1.8);
        // de cabeça para baixo, os braços caem para o lado do chão
        const wave = Math.sin(clock * (busy ? 12 : 3));
        // tombando, os braços abrem; pela barriga eles ficam caídos junto da cabeça
        const hanging = part === "feet" ? (clock < .45 ? 60 : 150) : part === "belly" ? 150 : 0;
        actor.armL = hanging || (wave > .5 ? 60 : 0);
        actor.armR = -hanging || (wave < -.5 ? -60 : 0);
        actor.blink = clock % 2.6 > 2.45 ? 1 : 0;
        if (clock > 1.2) actor.mood = busy ? 2 : 0;
        if (clock > 1.4) gsap.set(actor.bubble, { opacity: 0 });
      };
      gsap.ticker.add(held.tick);
    }
    // larga: o boneco passa a girar pelo meio do corpo, sem pular de lugar, e cai
    function letGo(held) {
      const { actor, part } = held;
      gsap.ticker.remove(held.tick);
      document.body.style.cursor = "";
      gsap.set(actor.bubble, { opacity: 0 });
      const grip = AtolActors.GRIPS[part];
      let angle = actor.swing + (part === "feet" ? 180 : 0);
      angle = (((angle % 360) + 540) % 360) - 180;
      const middle = grip - actor.hop + Math.cos((angle * Math.PI) / 180) * (-34 - grip);
      const height = part === "belly" ? actor.hop : Math.max(0, -34 - middle);
      Object.assign(actor, { hold: "air", swing: part === "belly" ? actor.swing : angle, hop: height, blink: 0, mood: 2 });
      actor.item.lifted = false;
      actor.landed = part;
    }

    function launchActor(room, actor, { vx = 0, vy = 0, vz = 300 } = {}) {
      const state = { px: actor.gx, py: actor.gy, z: actor.hop, vx, vy, vz, spin: 0, bounce: .34,
        hit: (impact) => { if (impact > 200) { dust(room, state.px, state.py); sound?.("thud"); } gsap.fromTo(actor, { squash: Math.min(1, impact / 600) }, { squash: 0, duration: .35, ease: "elastic.out(1, .35)" }); } };
      const struck = new Set();
      run(actor, state, () => {
        collide(room, state, actor.node, struck);
        actor.hop = state.z;
        actor.gx = state.px;
        actor.gy = state.py;
        // quem foi solto de lado ou de ponta-cabeça se endireita na queda
        if (actor.hold === "air") {
          actor.swing *= .84;
          if (Math.abs(actor.swing) < 3) Object.assign(actor, { hold: "", swing: 0 });
        }
        if (state.z > 20) { actor.armL = 140; actor.armR = -140; actor.mood = 2; }
      }, () => {
        Object.assign(actor, { hold: "", swing: 0 });
        actor.armL = 0; actor.armR = 0; actor.mood = 1; actor.plan = [actor.gx, actor.gy];
        onSettle?.(actor);
      });
    }

    function dizzy(actor) {
      const [x, y] = iso(actor.gx, actor.gy, 96);
      for (let i = 0; i < 3; i++) {
        const star = window.AtolIcons.draw(actor.floor.air, "star", { size: 18 });
        const spin = { a: (i * Math.PI * 2) / 3 };
        gsap.to(spin, { a: spin.a + Math.PI * 4, duration: 1.6, ease: "none", onUpdate: () => star.setAttribute("transform", `translate(${(x + Math.cos(spin.a) * 24).toFixed(1)} ${(y - 6 + Math.sin(spin.a) * 9).toFixed(1)})`), onComplete: () => star.remove() });
      }
    }
    // quem está no caminho: bonecos e coisas leves
    function collide(room, state, self, struck) {
      const speed = Math.hypot(state.vx, state.vy);
      if (speed < 1 || state.z > 80) return;
      for (const item of room.items) {
        if (item.node === self || struck.has(item.node)) continue;
        const dx = state.px - (item.x + item.w / 2), dy = state.py - (item.y + item.d / 2);
        const actorNode = item.node.classList.contains("actor");
        const prop = item.node.classList.contains("prop");
        if (!actorNode && !(prop && item.solid && item.w * item.d <= 1.3)) continue;
        // bonecos são guardados como a câmera os vê (a partir do centro da sala)
        const near = actorNode
          ? Math.hypot(...world.view(state.px, state.py).map((value, i) => value - (i ? item.y + item.d / 2 : item.x + item.w / 2))) < 1.1
          : Math.abs(dx) < item.w / 2 + .45 && Math.abs(dy) < item.d / 2 + .45;
        if (!near) continue;
        struck.add(item.node);
        sound?.("thud");
        dust(room, state.px, state.py, .8);
        if (actorNode) onHit?.(item.node.dataset.agent, { vx: state.vx * .7, vy: state.vy * .7, vz: 250 });
        else launchProp(room, item.node, { vx: state.vx * .7, vy: state.vy * .7, vz: 220 });
        state.vx *= -.35;
        state.vy *= -.35;
      }
    }

    // agarrar, arrastar e soltar com a velocidade do mouse
    function down(room, event) {
      const actorNode = event.target.closest("[data-agent]"), propNode = event.target.closest(".prop");
      if (!actorNode && !propNode) return;
      const actor = actorNode && onPick?.(actorNode.dataset.agent);
      if (actorNode && !actor) return;
      if (!actorNode && (!room.items.some((item) => item.node === propNode && item.solid))) return;
      const at = toFloor(room, event);
      if (!at) return;
      drag = { room, actor, node: actor ? null : propNode, start: [event.clientX, event.clientY], point: at, time: performance.now(), v: [0, 0], speed: 0, lifted: false };
      if (!actor) return;
      // clicou no nome ou no balão: vale como cabeça
      drag.part = event.target.closest(".over") ? "head" : partAt(actor, at);
      // segurar sem mexer também levanta
      const held = drag;
      held.wait = setTimeout(() => { if (drag === held && !held.lifted) lift(); }, 260);
    }
    function lift() {
      drag.lifted = true;
      clearTimeout(drag.wait);
      moving.get(drag.actor ?? drag.node)?.stop();
      drag.actor?.release?.();
      sound?.("click");
      if (drag.actor) dangle(drag);
    }
    function move(event) {
      if (!drag) return;
      const at = toFloor(drag.room, event);
      if (!at) return;
      if (!drag.lifted) {
        if (Math.hypot(event.clientX - drag.start[0], event.clientY - drag.start[1]) < 7) return;
        lift();
      }
      const now = performance.now(), dt = Math.max(.008, (now - drag.time) / 1000);
      let gx, gy;
      if (drag.actor) {
        // velocidade do ponteiro na tela: é ela que balança o corpo
        drag.speed = drag.speed * .5 + ((at.x - drag.point.x) / dt) * .5;
        drag.point = at;
        place(drag);
        [gx, gy] = [drag.actor.gx, drag.actor.gy];
      } else {
        // a altura em que se segura: o ponteiro fica acima do ponto do chão
        const angle = world.angle, ahead = [1.6 * (Math.cos(angle) + Math.sin(angle)), 1.6 * (Math.cos(angle) - Math.sin(angle))];
        [gx, gy] = [clamp(at.gx + ahead[0], .4, W - .4), clamp(at.gy + ahead[1], .4, D - .4)];
      }
      const before = drag.held ?? [gx, gy];
      drag.v = [drag.v[0] * .4 + ((gx - before[0]) / dt) * .6, drag.v[1] * .4 + ((gy - before[1]) / dt) * .6];
      drag.held = [gx, gy];
      drag.time = now;
      if (!drag.actor) {
        const body = bodyOf(drag.room, drag.node);
        body.dx = gx - body.item.w / 2 - body.home[0];
        body.dy = gy - body.item.d / 2 - body.home[1];
        body.z = 56;
        const [va, vb] = around(drag.v[0], drag.v[1]);
        body.turn = clamp((va - vb) * 2, -22, 22);
        draw(drag.room, body);
        AtolActors.sort(drag.room);
      }
    }
    function up() {
      if (!drag) return;
      const held = drag, { room, actor, node, v, lifted } = held;
      clearTimeout(held.wait);
      drag = null;
      if (!lifted) return;
      // o clique que vem depois de um arrasto não conta
      swallow = true;
      setTimeout(() => { swallow = false; }, 60);
      // parado antes de soltar: cai reto
      const still = actor && performance.now() - held.time > 120;
      const throwing = { vx: still ? 0 : clamp(v[0], -16, 16), vy: still ? 0 : clamp(v[1], -16, 16), vz: actor ? (still ? 0 : 220) : 300 };
      if (actor) { letGo(held); launchActor(room, actor, throwing); } else launchProp(room, node, throwing);
    }

    return {
      down, move, up,
      fling: launchActor,
      dizzy,
      // um pulinho no próprio lugar, para mostrar que o clique pegou
      hop: (node) => gsap.fromTo(node, { y: -10 }, { y: 0, duration: .45, ease: "bounce.out" }),
      get swallow() { return swallow; },
      poke: (room, node) => launchProp(room, node, { vz: 300 + Math.random() * 90, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6 }),
      // um tremor: tudo que está solto pula
      quake(room, power = 1) {
        for (const item of room.items) {
          // o que ainda está no ar não leva outro empurrão
          if (!item.solid || item.node.classList.contains("actor") || item.w * item.d > 2.6 || moving.has(item.node)) continue;
          launchProp(room, item.node, { vz: (170 + Math.random() * 180) * power, vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2 });
        }
      },
      stop() {
        for (const entry of [...moving.values()]) entry.stop();
        if (drag) clearTimeout(drag.wait);
        if (drag?.lifted && drag.actor) { letGo(drag); Object.assign(drag.actor, { hold: "", swing: 0, hop: 0, armL: 0, armR: 0 }); }
        drag = null;
      },
      // devolve um móvel só
      restore(room, node) {
        const body = room.bodies?.get(node);
        if (!body) return;
        moving.get(node)?.stop();
        gsap.to(body, { dx: 0, dy: 0, z: 0, turn: 0, duration: .55, ease: "back.out(1.4)", onUpdate: () => draw(room, body), onComplete: () => AtolActors.sort(room) });
      },
      // devolve os móveis aos lugares
      tidy(room) {
        for (const [node, body] of room.bodies ?? []) {
          moving.get(node)?.stop();
          gsap.to(body, { dx: 0, dy: 0, z: 0, turn: 0, duration: .55, ease: "back.out(1.4)", onUpdate: () => draw(room, body), onComplete: () => AtolActors.sort(room) });
        }
      },
    };
  }

  return { create, toFloor, dust };
})();

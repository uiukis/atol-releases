// O fliperama de verdade: "Caça-bugs", um joguinho de nave em pixel art, com as melhores
// partidas ao lado. Só o que é desenho do jogo vai no canvas; os textos ficam em HTML, para
// saírem nítidos. As partidas ficam guardadas só neste navegador.
window.AtolJogo = (ctx) => {
  const { gsap } = window;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KEEP = "atol.cacabugs";
  const dialog = document.createElement("dialog");
  dialog.id = "jogo";
  dialog.setAttribute("aria-label", "Fliperama");
  dialog.innerHTML = `
    <div class="maquina">
      <p class="letreiro">CAÇA-BUGS</p>
      <div class="vidro">
        <canvas id="jogo-tela" width="180" height="240" tabindex="0" aria-label="Tela do jogo"></canvas>
        <div class="hud"><b id="jogo-pontos">00000</b><span id="jogo-onda"></span><span id="jogo-vidas"></span></div>
        <span id="jogo-combo"></span>
        <div id="jogo-aviso" role="status"><strong></strong><small></small></div>
        <button type="button" id="jogo-comecar">Começar</button>
      </div>
    </div>
    <section>
      <h1>Suas melhores partidas</h1>
      <p id="jogo-vazio">Nenhuma partida ainda. O primeiro lugar está vago.</p>
      <ol id="jogo-placar"></ol>
      <form method="dialog"><button>Sair do fliperama</button></form>
    </section>`;
  document.body.append(dialog);
  const $ = (id) => dialog.querySelector("#" + id), canvas = $("jogo-tela"), pen = canvas.getContext("2d");
  const hud = { score: $("jogo-pontos"), wave: $("jogo-onda"), lives: $("jogo-vidas"), combo: $("jogo-combo"), banner: $("jogo-aviso"), start: $("jogo-comecar"), list: $("jogo-placar"), empty: $("jogo-vazio") };
  const W = 180, H = 240, FLOOR = 222;

  /* ---------- os desenhos ---------- */
  const INKS = { k: "#15102a", w: "#fbf7f0", g: "#8ff0c4", y: "#ffd36e", r: "#ff6f91", p: "#b7a6ff", b: "#86c8ff", o: "#ffb27a", d: "#5b3f86", n: "#8a6040" };
  const stamp = (rows) => {
    const sheet = Object.assign(document.createElement("canvas"), { width: Math.max(...rows.map((row) => row.length)), height: rows.length });
    const ink = sheet.getContext("2d");
    rows.forEach((row, y) => [...row].forEach((key, x) => { if (INKS[key]) { ink.fillStyle = INKS[key]; ink.fillRect(x, y, 1, 1); } }));
    return sheet;
  };
  const ART = {
    ship: stamp(["......w......", ".....www.....", ".....wbw.....", "....wwbww....", "....ggggg....", ".g.ggggggg.g.", ".ggggwwwgggg.", "ggggggggggggg", "gg.ggyyygg.gg", "g...y...y...g"]),
    bug: [
      stamp(["r.......r", ".r.....r.", "..rrrrr..", ".rkrrrkr.", "rrrrrrrrr", "r.rrrrr.r", "r.r...r.r"]),
      stamp([".r.....r.", "..r...r..", "..rrrrr..", ".rkrrrkr.", "rrrrrrrrr", ".rrrrrrr.", ".r.....r."]),
    ],
    beetle: [
      stamp(["..p...p..", "...ppp...", ".pkpppkp.", "ppppwpppp", "pppdwdppp", ".ppdwdpp.", "p.p...p.p"]),
      stamp([".p.....p.", "...ppp...", ".pkpppkp.", "ppppwpppp", "pppdwdppp", ".ppdwdpp.", ".p.p.p.p."]),
    ],
    boss: [
      stamp(["...o...............o...", "....o.............o....", ".....o...ooooo...o.....", "......ooooooooooo......", "....ooooooooooooooo....", "...oowwwooooooowwwoo...", "..ooowkkooooooowkkooo..", ".oooowwwooooooowwwoooo.", "ooooooooooooooooooooooo", "oo.oooookwkwkwkoooo.oo.", "o..ooooooooooooooo..o..", "o..o.ooooooooooo.o..o..", "...o..o.......o..o....."]),
    ],
    coffee: stamp(["..w.w..", "...w...", "wwwwww.", "wnnnwww", "wwwww.w", "wwwwwww", ".www..."]),
    heart: stamp([".rr.rr.", "rwrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."]),
  };

  /* ---------- a partida ---------- */
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 71) % W, y: (i * 113) % H, far: 1 + (i % 3) }));
  let game = null, frame = 0, last = 0, clock = 0;
  const held = new Set();
  let finger = null;
  const rand = (low, high) => low + Math.random() * (high - low);
  const near = (a, b, rx, ry) => Math.abs(a.x - b.x) < rx && Math.abs(a.y - b.y) < ry;

  function fresh() {
    return { x: W / 2, shots: [], bombs: [], foes: [], bits: [], drops: [], wave: 0, score: 0, lives: 3, combo: 0, cool: 0, safe: 1, triple: 0, way: 1, dive: 2, bomb: 1.5, pause: false, over: false, rest: 0 };
  }
  function wave() {
    game.wave++;
    game.way = 1;
    game.bombs = [];
    const boss = game.wave % 4 === 0;
    if (boss) {
      const hp = 22 + game.wave * 4;
      game.foes = [{ kind: "boss", x: W / 2, y: -20, hy: 46, hp, full: hp, w: 23, h: 13, worth: 600, t: 0 }];
    } else {
      const rows = Math.min(5, 2 + Math.ceil(game.wave / 2)), cols = 6;
      game.foes = Array.from({ length: rows * cols }, (_, i) => {
        const row = Math.floor(i / cols), col = i % cols, tough = row === 0 && game.wave > 1;
        const hx = 30 + col * 24, hy = 28 + row * 16;
        return { kind: tough ? "beetle" : "bug", hx, hy, x: hx, y: hy - 90 - col * 8, hp: tough ? 2 : 1, w: 9, h: 7, worth: tough ? 30 : 10, dive: 0 };
      });
    }
    say(boss ? "DEPLOY DE SEXTA" : "ONDA " + game.wave, boss ? "Segura que lá vem o chefão" : game.wave === 1 ? "Cace os bugs antes que cheguem" : "", 1.6);
    paint();
  }

  /* ---------- textos por cima ---------- */
  let hush = null;
  function say(head, text = "", seconds = 0) {
    hush?.kill();
    hud.banner.hidden = false;
    hud.banner.firstElementChild.textContent = head;
    hud.banner.lastElementChild.textContent = text;
    if (!still) gsap.fromTo(hud.banner, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: .35, ease: "back.out(2)" });
    if (seconds) hush = gsap.delayedCall(seconds, () => { hud.banner.hidden = true; });
  }
  let shown = "";
  function paint() {
    const times = 1 + Math.min(3, Math.floor(game.combo / 8));
    const line = `${game.score}|${game.wave}|${game.lives}|${times}|${game.triple > 0}`;
    if (line === shown) return;
    shown = line;
    hud.score.textContent = String(game.score).padStart(5, "0");
    hud.wave.textContent = "Onda " + game.wave;
    hud.lives.replaceChildren(...Array.from({ length: Math.max(0, game.lives) }, () => {
      const life = document.createElement("canvas");
      Object.assign(life, { width: ART.heart.width, height: ART.heart.height });
      life.getContext("2d").drawImage(ART.heart, 0, 0);
      return life;
    }));
    hud.lives.setAttribute("aria-label", `${game.lives} vidas`);
    hud.combo.textContent = [times > 1 ? "x" + times : "", game.triple > 0 ? "CAFÉ" : ""].filter(Boolean).join(" · ");
  }
  const shake = (force) => { if (!still) gsap.fromTo(canvas, { x: force }, { x: 0, duration: .4, ease: "elastic.out(1.4, .2)" }); };

  /* ---------- o que acontece ---------- */
  const burst = (x, y, color, n = 9, speed = 60) => { for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), v = rand(.3, 1) * speed; game.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.25, .6), color, size: i % 3 ? 2 : 3 }); } };
  function hit() {
    if (game.safe > 0 || game.over) return;
    game.lives--;
    game.combo = 0;
    game.triple = 0;
    game.safe = 1.8;
    burst(game.x, FLOOR, "#8ff0c4", 22, 90);
    ctx.sound.play("thud");
    shake(9);
    if (game.lives <= 0) finish();
  }
  function kill(foe, dived) {
    game.foes.splice(game.foes.indexOf(foe), 1);
    const gain = foe.worth * (dived ? 2 : 1) * (1 + Math.min(3, Math.floor(game.combo / 8)));
    game.score += gain;
    burst(foe.x, foe.y, foe.kind === "boss" ? "#ffb27a" : foe.kind === "beetle" ? "#b7a6ff" : "#ff6f91", foe.kind === "boss" ? 70 : 11, foe.kind === "boss" ? 130 : 62);
    game.bits.push({ x: foe.x, y: foe.y, vx: 0, vy: -24, life: .7, text: gain });
    ctx.sound.play(foe.kind === "boss" ? "pop" : "zap");
    if (foe.kind === "boss") { shake(12); game.drops.push({ x: foe.x, y: foe.y, kind: "heart" }); }
    else if (Math.random() < .07) game.drops.push({ x: foe.x, y: foe.y, kind: "coffee" });
  }
  function step(dt) {
    clock += dt;
    for (const star of stars) { star.y += dt * 9 * star.far; if (star.y > H) { star.y -= H; star.x = rand(0, W); } }
    for (const bit of game.bits) { bit.life -= dt; bit.x += bit.vx * dt; bit.y += bit.vy * dt; if (!bit.text) bit.vy += 90 * dt; }
    game.bits = game.bits.filter((bit) => bit.life > 0);
    if (game.over) return;
    // a nave: teclas, ou o dedo arrastando
    const way = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    game.x += way * 118 * dt;
    if (finger) game.x += Math.max(-230 * dt, Math.min(230 * dt, finger.goal - game.x));
    game.x = Math.max(8, Math.min(W - 8, game.x));
    game.cool -= dt;
    game.safe -= dt;
    if (game.triple > 0) game.triple -= dt;
    if ((held.has("fire") || finger) && game.cool <= 0) {
      game.cool = .26;
      for (const lean of game.triple > 0 ? [-48, 0, 48] : [0]) game.shots.push({ x: game.x, y: FLOOR - 8, vx: lean, main: !lean });
      ctx.sound.play("shot");
    }
    // a formação anda junta e desce quando bate na borda
    const swarm = game.foes.filter((foe) => foe.kind !== "boss");
    const pace = 9 + game.wave * 2.2 + Math.max(0, 14 - swarm.length) * 1.6;
    let wall = false;
    for (const foe of swarm) {
      foe.hx += game.way * pace * dt;
      if (foe.hx > W - 9 && game.way > 0 || foe.hx < 9 && game.way < 0) wall = true;
    }
    if (wall) { game.way *= -1; for (const foe of swarm) foe.hy += 5; }
    game.dive -= dt;
    if (game.dive <= 0 && swarm.length) {
      game.dive = Math.max(.7, 3.2 - game.wave * .25) * rand(.7, 1.3);
      const idle = swarm.filter((foe) => !foe.dive);
      if (idle.length) { const foe = idle[Math.floor(Math.random() * idle.length)]; foe.dive = 1; foe.aim = game.x; }
    }
    for (const foe of game.foes) {
      if (foe.kind === "boss") {
        foe.t += dt;
        foe.y += (foe.hy - foe.y) * Math.min(1, dt * 2);
        foe.x = W / 2 + Math.sin(foe.t * (.8 + game.wave * .04)) * 62;
        foe.shoot = (foe.shoot ?? 1.4) - dt;
        if (foe.shoot <= 0) { foe.shoot = Math.max(.65, 1.5 - game.wave * .06); for (const lean of [-38, 0, 38]) game.bombs.push({ x: foe.x, y: foe.y + 8, vx: lean, vy: 74 + game.wave * 3 }); }
      } else if (foe.dive) {
        // mergulha para onde a nave estava e volta por cima
        foe.y += (62 + game.wave * 5) * dt;
        foe.x += Math.max(-46, Math.min(46, (foe.aim - foe.x) * 1.6)) * dt;
        if (foe.y > H + 8) { foe.y = -10; foe.dive = 0; }
      } else {
        // quem acabou de chegar (ou voltou do mergulho) desliza até o lugar
        foe.x += (foe.hx - foe.x) * Math.min(1, dt * 5);
        foe.y += Math.max(-130 * dt, Math.min(130 * dt, foe.hy - foe.y));
      }
      if (near(foe, { x: game.x, y: FLOOR }, foe.w / 2 + 5, foe.h / 2 + 4)) { if (foe.kind !== "boss") kill(foe, true); hit(); }
    }
    // chegaram embaixo: perde uma vida e a turma volta para cima
    if (swarm.some((foe) => !foe.dive && foe.hy > FLOOR - 24)) {
      for (const foe of swarm) foe.hy -= 70;
      game.safe = 0;
      hit();
      if (!game.over) say("PASSARAM!", "Eles chegaram no seu andar", 1.2);
    }
    game.bomb -= dt;
    if (game.bomb <= 0 && swarm.length) {
      game.bomb = Math.max(.35, 1.7 - game.wave * .14) * rand(.6, 1.4);
      const from = swarm[Math.floor(Math.random() * swarm.length)];
      if (from.y > 0 && from.y < FLOOR - 50) game.bombs.push({ x: from.x, y: from.y + 5, vx: 0, vy: 58 + game.wave * 5 });
    }
    for (const shot of game.shots) {
      shot.y -= 250 * dt;
      shot.x += shot.vx * dt;
      const foe = game.foes.find((entry) => entry.y > -4 && near(shot, entry, entry.w / 2 + 1.5, entry.h / 2 + 3));
      if (foe) {
        shot.gone = true;
        game.combo++;
        foe.flash = .08;
        if (--foe.hp <= 0) kill(foe, foe.dive);
        else { burst(shot.x, shot.y, "#fbf7f0", 3, 34); ctx.sound.play("click"); }
      } else if (shot.y < -6) { shot.gone = true; if (shot.main) game.combo = 0; }
    }
    game.shots = game.shots.filter((shot) => !shot.gone);
    for (const bomb of game.bombs) {
      bomb.y += bomb.vy * dt;
      bomb.x += bomb.vx * dt;
      if (near(bomb, { x: game.x, y: FLOOR }, 6, 6)) { bomb.gone = true; hit(); }
    }
    game.bombs = game.bombs.filter((bomb) => !bomb.gone && bomb.y < H + 6);
    for (const drop of game.drops) {
      drop.y += 46 * dt;
      if (!near(drop, { x: game.x, y: FLOOR }, 10, 9)) continue;
      drop.gone = true;
      if (drop.kind === "coffee") game.triple = 8;
      else game.lives = Math.min(5, game.lives + 1);
      burst(drop.x, drop.y, "#ffd36e", 14, 50);
      ctx.sound.play("catch");
    }
    game.drops = game.drops.filter((drop) => !drop.gone && drop.y < H + 8);
    for (const foe of game.foes) if (foe.flash > 0) foe.flash -= dt;
    if (!game.foes.length && !game.over) {
      game.rest += dt;
      if (game.rest > .9) { game.rest = 0; wave(); }
    }
    paint();
  }

  function draw() {
    pen.fillStyle = "#101527";
    pen.fillRect(0, 0, W, H);
    for (const star of stars) { pen.fillStyle = star.far > 2 ? "#86c8ff" : star.far > 1 ? "#5b6aa8" : "#38406b"; pen.fillRect(star.x | 0, star.y | 0, 1, 1); }
    pen.fillStyle = "#2b2150";
    pen.fillRect(0, FLOOR + 10, W, 2);
    if (!game) return;
    const put = (art, x, y) => pen.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height / 2));
    const flap = Math.floor(clock * 4) % 2;
    for (const foe of game.foes) {
      const frames = ART[foe.kind];
      if (foe.flash > 0) pen.globalAlpha = .45;
      put(frames[flap % frames.length], foe.x, foe.y);
      pen.globalAlpha = 1;
      if (foe.kind !== "boss") continue;
      pen.fillStyle = "#15102a";
      pen.fillRect(40, 8, 100, 5);
      pen.fillStyle = "#ff6f91";
      pen.fillRect(41, 9, Math.max(0, 98 * foe.hp / foe.full), 3);
    }
    for (const shot of game.shots) { pen.fillStyle = "#ffd36e"; pen.fillRect(shot.x - 1 | 0, shot.y - 3 | 0, 2, 6); }
    for (const bomb of game.bombs) { pen.fillStyle = flap ? "#ff6f91" : "#ffb27a"; pen.fillRect(bomb.x - 1.5 | 0, bomb.y - 2 | 0, 3, 5); }
    for (const drop of game.drops) put(ART[drop.kind], drop.x, drop.y);
    if (!game.over && (game.safe <= 0 || Math.floor(clock * 14) % 2)) {
      put(ART.ship, game.x, FLOOR);
      pen.fillStyle = flap ? "#ffd36e" : "#ff6f91";
      pen.fillRect(game.x - 1.5 | 0, FLOOR + 5, 3, flap ? 4 : 2);
    }
    pen.font = "bold 7px ui-monospace, monospace";
    pen.textAlign = "center";
    for (const bit of game.bits) {
      if (bit.text) { pen.fillStyle = "#ffd36e"; pen.fillText(bit.text, bit.x | 0, bit.y | 0); }
      else { pen.fillStyle = bit.color; pen.fillRect(bit.x | 0, bit.y | 0, bit.size, bit.size); }
    }
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    // o primeiro quadro pode vir marcado antes da abertura: tempo nunca anda para trás
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0));
    last = now;
    if (game?.pause) return;
    if (game) step(dt);
    else for (const star of stars) { star.y += dt * 9 * star.far; if (star.y > H) star.y -= H; }
    draw();
  }

  function start() {
    held.clear();
    finger = null;
    game = fresh();
    shown = "";
    hud.start.hidden = true;
        ctx.sound.play("ding");
    wave();
    canvas.focus();
  }
  function finish() {
    game.over = true;
    const record = keep(game.score, game.wave);
    say(record ? "NOVO RECORDE!" : "FIM DE JOGO", `${game.score} pontos · onda ${game.wave}`);
    paint();
    hud.start.textContent = "Jogar de novo";
    // um instante antes de aparecer, para o tiro apertado não recomeçar sem querer
    gsap.delayedCall(.9, () => { if (game?.over) { hud.start.hidden = false; hud.start.focus(); } });
  }
  function pause(on) {
    if (!game || game.over || game.pause === on) return;
    game.pause = on;
    held.clear();
    finger = null;
    if (on) { say("PAUSA", matchMedia("(pointer: coarse)").matches ? "Toque para voltar" : "P ou clique para voltar"); gsap.getTweensOf(hud.banner).forEach((tween) => tween.progress(1)); }
    else hud.banner.hidden = true;
  }

  /* ---------- abrir e fechar ---------- */
  let after = null;
  function open(closed) {
    if (dialog.open) return;
    after = closed;
    game = null;
    held.clear();
    finger = null;
    say("CAÇA-BUGS", matchMedia("(pointer: coarse)").matches ? "Arraste o dedo na tela: a nave segue e atira" : "Setas ou A e D movem, espaço atira, P pausa");
    hud.start.textContent = "Começar";
    hud.start.hidden = false;
    hud.score.textContent = "00000";
    hud.wave.textContent = "";
    hud.combo.textContent = "";
    hud.lives.replaceChildren();
    dialog.showModal();
    hud.start.focus();
    table();
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  }
  dialog.addEventListener("close", () => {
    cancelAnimationFrame(frame);
    hush?.kill();
    // sair no meio também vale ponto
    if (game && !game.over) keep(game.score, game.wave);
    game = null;
    after?.();
    after = null;
  });
  hud.start.addEventListener("click", start);

  const KEYS = { arrowleft: "left", a: "left", arrowright: "right", d: "right", " ": "fire", arrowup: "fire", w: "fire" };
  dialog.addEventListener("keydown", (event) => {
    // as teclas do jogo não podem mexer no mundo atrás
    event.stopPropagation();
    const key = event.key.toLowerCase();
    if (key === "p") return pause(!game?.pause);
    const act = KEYS[key];
    if (!act || !game || game.over) return;
    // o espaço não aperta o botão que estiver em foco no meio da partida
    // pausado, as teclas continuam valendo para os botões do aviso
    if (game.pause) return;
    event.preventDefault();
    held.add(act);
  });
  dialog.addEventListener("keyup", (event) => held.delete(KEYS[event.key.toLowerCase()]));
  const point = (event) => { const box = canvas.getBoundingClientRect(); return (event.clientX - box.left) / box.width * W; };
  canvas.addEventListener("pointerdown", (event) => {
    if (game?.pause) return pause(false);
    if (!game || game.over) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const x = point(event);
    // no dedo, arrasta de qualquer lugar; no mouse, a nave vai até o cursor
    finger = { id: event.pointerId, from: event.pointerType === "touch" ? x - game.x : 0, goal: event.pointerType === "touch" ? game.x : x };
  });
  canvas.addEventListener("pointermove", (event) => { if (finger?.id === event.pointerId && game) finger.goal = point(event) - finger.from; });
  for (const kind of ["pointerup", "pointercancel"]) canvas.addEventListener(kind, (event) => { if (finger?.id === event.pointerId) finger = null; });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); });
  addEventListener("blur", () => pause(true));

  /* ---------- as melhores partidas ---------- */
  const best = () => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? []; } catch { return []; } };
  function table(fresh) {
    const list = best();
    hud.empty.hidden = list.length > 0;
    hud.list.replaceChildren(...list.map((row) => {
      const item = document.createElement("li");
      item.append(Object.assign(document.createElement("span"), { textContent: `onda ${row.onda} · ${new Date(row.quando).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}` }), Object.assign(document.createElement("b"), { textContent: row.pontos }));
      if (row.quando === fresh) item.className = "eu";
      return item;
    }));
    const mine = hud.list.querySelector(".eu");
    if (mine && !still) gsap.fromTo(mine, { scale: 1.25 }, { scale: 1, duration: .6, ease: "elastic.out(1.2, .4)" });
  }
  // guarda as cinco melhores; devolve true quando é a maior de todas
  function keep(pontos, onda) {
    if (!pontos) return false;
    const before = best(), row = { pontos, onda, quando: Date.now() };
    try { localStorage.setItem(KEEP, JSON.stringify([...before, row].sort((a, b) => b.pontos - a.pontos).slice(0, 5))); } catch { /* sem onde guardar, vale só a partida */ }
    table(row.quando);
    return before.length > 0 && pontos > before[0].pontos;
  }

  return {
    open,
    // chegou um pedido de aprovação: a partida espera
    interrupt: () => { if (dialog.open) pause(true); },
    get state() { return game; },
  };
};

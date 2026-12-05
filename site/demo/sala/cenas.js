// Usar as coisas com as próprias mãos: as cenas de interacoes.js ligadas ao boneco de verdade.
// A câmera chega perto, o que fica na frente sai da vista, e no fim a rotina volta. Ser
// chamado, agarrado ou mudar de andar corta no meio; girar ou sair da sala pula para o fim.
window.AtolCenas = (ctx) => {
  const { gsap, AtolWorld: world, AtolShow: show, AtolSalto: salto } = window;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const live = new Set();
  // de perto, o que fica na frente sai da vista de quem está usando
  const HIDES = { lanche: ["Balcão da recepção"] };
  const FX = ".salto-fx, .fx";

  // a cena desse objeto para este boneco, se der para tocar agora: sala de frente e lugar vago
  function match(member, item) {
    const { floor } = member, id = salto.kind(item);
    // com a sala girada, ou para quem pediu menos movimento, vale o jeito simples
    if (!id || still || world.angle || member.actor.item.lifted) return null;
    const spot = salto.onde(id, floor, item);
    // quem fica em pé precisa caber ali: dentro da sala e fora de outro móvel
    const [x, y] = spot;
    const taken = x < .3 || y < .3 || x > world.W - .3 || y > world.D - .3 || floor.items.some((entry) => entry.solid && x > entry.x && x < entry.x + entry.w && y > entry.y && y < entry.y + entry.d);
    if (id !== "computador" && taken) return null;
    for (const other of ctx.cast.values()) {
      if (other !== member && other.floor === floor && Math.hypot(other.actor.gx - spot[0], other.actor.gy - spot[1]) < .6) return null;
    }
    return { id, item, spot };
  }

  function play(member, scene) {
    ctx.ready(member);
    const { actor, floor } = member;
    const before = new Set(floor.frame.querySelectorAll(FX));
    Object.assign(salto.frame, { x: 800, y: 455, zoom: .85 });
    actor.plan = [actor.gx, actor.gy];
    const part = salto.line();
    // os sons saem dos mesmos instantes em que as coisas acontecem; cortar a cena cala o resto
    salto.sound = (name) => ctx.sound.play(name);
    const result = salto[scene.id](part, floor, actor, 0, scene.item);
    const made = [...floor.frame.querySelectorAll(FX)].filter((node) => !before.has(node));
    // em tela estreita a sala já está de perto
    const zoom = innerWidth >= 700;
    const hidden = [
      ...floor.items.filter((item) => (HIDES[scene.id] ?? []).includes(item.name)).map((item) => item.node),
      ...[...ctx.cast.values()].filter((other) => other !== member && other.floor === floor && Math.hypot(other.actor.gx - scene.spot[0], other.actor.gy - scene.spot[1]) < 3.5)
        .flatMap((other) => [other.actor.node, other.actor.above]),
    ];
    const timeline = gsap.timeline({ paused: true });
    timeline.add(part.paused(false), 0);
    const near = Math.max(0, result.begin);
    if (hidden.length) timeline.to(hidden, { opacity: .16, duration: .45 }, near);
    timeline.to(actor.tag, { opacity: 0, duration: .3 }, near + .5);
    if (zoom) {
      gsap.killTweensOf(floor.cam);
      timeline.to(floor.cam, { ...result.focus, duration: 1, ease: "power3.inOut" }, near)
        .to(floor.cam, { ...show.FULL, duration: .8, ease: "power3.inOut" }, result.end - .2);
    }

    function clean(instant) {
      live.delete(handle);
      member.scene = null;
      for (const node of made) node.remove();
      if (hidden.length) gsap.to(hidden, { opacity: 1, duration: .3, overwrite: "auto" });
      Object.assign(actor, { reach: 0, reachL: 0, armL: 0, armR: 0, head: 0, nod: 0, squash: 0, hop: 0, eyes: 1, moving: 0, mood: 0, back: 0 });
      gsap.to(actor.tag, { opacity: 1, duration: .2 });
      if (!zoom) return;
      gsap.killTweensOf(floor.cam);
      if (instant) Object.assign(floor.cam, show.FULL); else gsap.to(floor.cam, { ...show.FULL, duration: .45, ease: "power2.out" });
    }
    // até o fim: quem sentou no computador levanta antes de voltar à rotina
    function finish(instant = false) {
      if (member.scene !== handle) return;
      part.progress(1, true);
      clean(instant);
      actor.stand();
      actor.plan = [actor.gx, actor.gy];
    }
    // no meio: os objetos voltam ao normal e o boneco fica onde estava
    function cut() {
      if (member.scene !== handle) return;
      const stood = { gx: actor.gx, gy: actor.gy };
      timeline.kill();
      part.progress(1, true);
      clean(false);
      Object.assign(actor, { sit: 0, perch: 0, lift: 0, ...stood });
    }
    const handle = { id: scene.id, member, finish, cut, timeline };
    timeline.call(() => finish(), [], timeline.duration());
    ctx.run(member, timeline);
    live.add(handle);
    member.scene = handle;
  }

  // pula para o fim e devolve cada um à rotina
  function settle() {
    for (const handle of [...live]) {
      handle.timeline.kill();
      handle.finish(true);
      handle.member.timeline = null;
      ctx.work(handle.member);
    }
  }

  return { match, play, settle };
};

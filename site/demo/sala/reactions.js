// Reações: o que os bonecos fazem quando algo acontece. Primeiro o que informa (pedido de
// permissão, resposta pronta, testes, publicação, parado, fork), depois a diversão.
// Fica de olho a cada meio segundo e só chama quem está livre no andar.
window.AtolReactions = (() => {
  const { gsap, AtolWorld: world, AtolLife: life, AtolIcons: icons, AtolActors, AtolWeather: weather } = window;
  const roof = () => world.rooms.findIndex((room) => room.id === "roof");
  const lab = () => world.rooms.findIndex((room) => room.id === "tests");

  function create(stage) {
    const { cast, together, available, clearSpot, present, move } = stage;
    const fives = new Map();
    let applause = null, tick = 0, publishing = false;

    // quem está livre num andar (menos os citados)
    const free = (index, ...except) => [...cast.values()].filter((member) => !except.includes(member) && available(member, index) && !member.asleep);
    // lugares dos lados e atrás de um ponto, como a câmera vê: ninguém para na frente dele
    const slots = [[-3.2, 0], [3.2, 0], [-2.8, -3], [2.8, -3], [0, -4.2]];
    // distância como se vê: lado a lado conta inteiro, um atrás do outro conta menos
    const apart = (a, b) => {
      const [va, vb] = world.spin(a[0] - b[0], a[1] - b[1]);
      return Math.hypot(va - vb, (va + vb) * .6);
    };
    function around(index, point, count, reach = 1) {
      const floor = stage.built()[index], taken = [point];
      const [a, b] = [world.spin(1, 0), world.spin(0, 1)];
      return Array.from({ length: count }, (_, i) => {
        const [side, depth] = slots[i % slots.length], vx = (depth + side) / 2 * reach, vy = (depth - side) / 2 * reach;
        let at = clearSpot(floor, [point[0] + a[0] * vx + a[1] * vy, point[1] + b[0] * vx + b[1] * vy]);
        for (let step = 0; step < 12 && taken.some((other) => apart(other, at) < 1.7); step++) at = clearSpot(floor, [at[0] + (step % 4 < 2 ? 1 : -1) * (.7 + step * .15), at[1] + (step % 2 ? 1 : -1) * (.7 + step * .15)]);
        taken.push(at);
        const dx = point[0] - at[0], dy = point[1] - at[1];
        return { at, face: dx - dy >= 0 ? 1 : -1, back: dx + dy < -.3 ? 1 : 0 };
      });
    }
    const gatherAt = (index, members, point, build, message, reach) => {
      stage.tell(index, message);
      together(members, () => build(members.map((member) => member.actor), around(index, point, members.length, reach)));
    };

    /* ---------- o que informa ---------- */
    // quem está de folga (subagente que não trabalha) pode ser chamado a outro andar
    function invite(index) {
      const fans = [...cast.values()].filter((member) => member.person.id !== "chat" && member.person.state !== "working" && member.visit === undefined && !member.person.asking && !member.report && !member.asleep).slice(0, 4);
      for (const member of fans) {
        member.visit = index;
        if (member.index !== index && !member.moving && !member.pending && !member.group) move(member);
      }
      return fans;
    }
    function dismiss(fans) {
      for (const member of fans) {
        if (!present(member) || member.visit === undefined) continue;
        member.visit = undefined;
        if (!member.moving && !member.pending) move(member);
      }
    }
    // um chamado: junta quem já está no andar quando os convidados chegarem (ou se demorarem)
    function call(index, host, start) {
      const fans = invite(index), limit = performance.now() + 25_000;
      return { fans, done: false, try() {
        // quem estava ocupado na hora do chamado vai assim que ficar livre
        for (const member of fans) if (present(member) && member.visit === index && member.index !== index && !member.moving && !member.pending && !member.group) move(member);
        if (this.done || host.moving || host.pending || host.group) return;
        if (performance.now() < limit && fans.some((member) => present(member) && (member.index !== index || member.moving || member.pending))) return;
        const others = free(index, host);
        if (!others.length) return;
        this.done = true;
        start(others.slice(0, 5));
        gsap.delayedCall(9, () => dismiss(fans));
      } };
    }
    // alguém pede permissão: os colegas vêm e apontam; o bichinho avisa
    function permission(member) {
      if (!member.person.asking) {
        if (member.help) dismiss(member.help.fans);
        member.help = null;
        return;
      }
      if (member.moving || member.pending) return;
      if (!member.help) {
        const point = () => [member.actor.gx, member.actor.gy];
        const pet = stage.pet();
        if (!pet || !stage.watching(member.index)) stage.fetchPet(member.index);
        else pet.come(clearSpot(stage.built()[member.index], [point()[0] + 1.1, point()[1] + .9]), () => pet.feel(["alert", "alert", "alert"], "#ff5f7a"));
        member.help = call(member.index, member, (others) => gatherAt(member.index, others, point(), life.point_at, `${member.person.name} precisa de você.`));
      }
      member.help.try();
    }
    // o Chat terminou a resposta: aplaudem quando ele chegar onde vai esperar
    function applaud() {
      const chat = cast.get("chat");
      if (!applause || !chat) return;
      if (performance.now() > applause.until) return void (applause = null);
      if (chat.moving || chat.pending) return;
      applause.call ??= call(chat.index, chat, (others) => gatherAt(chat.index, others, [chat.actor.gx, chat.actor.gy], life.clap, "Resposta pronta: a turma aplaude."));
      applause.call.try();
      if (applause.call.done) applause = null;
    }
    // testes rodando: juntam-se em volta da bancada
    function testing() {
      const index = lab();
      for (const member of cast.values()) if (member.person.floor !== "tests" || member.person.state !== "working") { if (member.tests) dismiss(member.tests.fans); member.tests = null; }
      const runner = [...cast.values()].find((member) => member.index === index && member.person.floor === "tests" && member.person.state === "working" && !member.moving && !member.pending);
      if (!runner) return;
      runner.tests ??= call(index, runner, (others) => {
        const bench = stage.built()[index].items.find((item) => item.name === "Bancada de testes");
        const point = bench ? [bench.x + bench.w / 2, bench.y + bench.d / 2] : [runner.actor.gx, runner.actor.gy];
        gatherAt(index, others, point, life.watch_over, "Conferência no laboratório: todo mundo olhando.", 1.3);
      });
      runner.tests.try();
    }
    // foi publicar: sobem para ver o foguete e depois voltam
    function publish() {
      const chat = cast.get("chat");
      if (!chat) return;
      const going = chat.person.floor === "roof" && chat.person.state === "working";
      if (going === publishing) return;
      publishing = going;
      if (!going) return;
      const fans = invite(roof());
      if (!fans.length) return;
      stage.announce("Publicação a caminho: a turma sobe ao terraço.");
      gsap.delayedCall(32, () => dismiss(fans));
    }

    /* ---------- diversão ---------- */
    // dois se cruzam: batem as mãos sem parar de andar
    function highFive(now) {
      const here = [...cast.values()].filter((member) => member.index === stage.room() && !member.moving && !member.pending && !member.group && !member.person.asking && !member.actor.item.lifted && !member.actor.perch);
      for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) {
        const [a, b] = [here[i].actor, here[j].actor];
        if (!(a.moving || b.moving) || Math.hypot(a.gx - b.gx, a.gy - b.gy) > 1.1) continue;
        const key = here[i].person.id + "|" + here[j].person.id;
        if (now - (fives.get(key) ?? -1e9) < 20_000) continue;
        fives.set(key, now);
        for (const actor of [a, b]) {
          actor.armR = -150;
          gsap.delayedCall(.55, () => { if (actor.armR === -150) actor.armR = 0; });
        }
        const [x, y] = world.iso((a.gx + b.gx) / 2, (a.gy + b.gy) / 2, 100);
        const spark = icons.draw(a.floor.air, "star", { size: 22 });
        gsap.fromTo(spark, { x, y, scale: .4 }, { y: y - 26, scale: 1.2, opacity: 0, duration: .7, onComplete: () => spark.remove() });
      }
    }
    // o bichinho escolhe alguém para seguir ou para dormir perto
    function petCompany() {
      const pet = stage.pet();
      if (!pet || stage.view() !== "room") return;
      const here = [...cast.values()].filter((member) => member.index === stage.room() && !member.moving && !member.pending);
      if (!here.length) return;
      const napping = here.find((member) => member.asleep || (member.actor.perch && member.actor.eyes === 0));
      const friend = napping ?? here[Math.floor(Math.random() * here.length)];
      const point = clearSpot(friend.floor, [friend.actor.gx + 1, friend.actor.gy + .8]);
      pet.come(point, () => pet.feel(napping ? ["sleep", "sleep"] : ["heart"], napping ? "#d6caff" : "#ff6f91"));
    }
    function umbrellas() {
      const wet = weather.state.rain, up = roof();
      for (const member of cast.values()) member.actor.umbrella = wet && member.index === up && !member.actor.item.lifted ? 1 : 0;
    }

    const timer = setInterval(() => {
      if (!stage.running()) return;
      tick++;
      for (const member of cast.values()) permission(member);
      applaud();
      testing();
      publish();
      umbrellas();
      if (!stage.playful()) return;
      if (stage.view() === "room") highFive(performance.now());
      if (tick % 30 === 0) petCompany();
    }, 500);

    return {
      // o turno do Chat acabou
      finished() { applause = { until: performance.now() + 35_000, call: null }; },
      // caiu depois de uma pancada: um colega corre para ajudar, ou ri
      fell(victim) {
        if (!stage.playful()) return;
        const near = free(victim.index, victim).sort((a, b) => Math.hypot(a.actor.gx - victim.actor.gx, a.actor.gy - victim.actor.gy) - Math.hypot(b.actor.gx - victim.actor.gx, b.actor.gy - victim.actor.gy))[0];
        if (!near) return;
        const helps = Math.random() < .6;
        gatherAt(victim.index, [near], [victim.actor.gx, victim.actor.gy], helps ? life.help : life.laugh, helps ? `${near.person.name} foi ajudar.` : `${near.person.name} está rindo.`, .6);
      },
      // luzes apagadas: reclamam e um vai acender
      dark(index, turnOn) {
        const here = free(index);
        if (!here.length) return;
        const [hero, ...rest] = here;
        for (const member of rest) {
          const complaint = gsap.timeline();
          life.say(complaint, member.actor, "angry", .4, 1.4);
        }
        together([hero], () => life.switch_on(hero.actor, { at: clearSpot(stage.built()[index], [1.4, 9]), face: -1, back: 1 }), turnOn);
      },
      reset() { applause = null; publishing = false; fives.clear(); },
      stop() { clearInterval(timer); },
    };
  }

  // fork: na rua, alguém sai do prédio de origem e entra no novo
  function walker(layer, from, to) {
    const { paint, ART } = AtolActors;
    const palette = { o: "#1c1426", s: "#efbd98", S: "#cf9475", h: "#3c2c3d", H: "#2a1f2b", j: "#86c8ff", J: "#5f93c4", w: "#fbf7f0", p: "#3b4a86", P: "#2c3866", b: "#f2c14e", B: "#c4973a", e: "#1c1426", m: "#8c2f45", r: "#f08a8a" };
    const group = world.el("g", { "shape-rendering": "crispEdges", "pointer-events": "none" }, layer);
    const body = world.el("g", { transform: `scale(${to[0] >= from[0] ? 1.2 : -1.2} 1.2)` }, group);
    const legs = ["contactA", "passA", "contactB", "passB"].map((name) => paint(body, ART[name], palette));
    for (const part of ["torso", "head", "open", "neutral", "spiky"]) paint(body, ART[part], palette);
    const time = Math.max(1.4, Math.hypot(to[0] - from[0], to[1] - from[1]) / 170);
    const step = { value: 0 };
    const show = () => legs.forEach((frame, i) => frame.setAttribute("display", i === Math.floor(step.value) % 4 ? "" : "none"));
    show();
    return gsap.timeline({ onComplete: () => group.remove() })
      .fromTo(group, { x: from[0], y: from[1] }, { x: to[0], y: to[1], duration: time, ease: "none" }, 0)
      .to(step, { value: time * 8, duration: time, ease: "none", onUpdate: show }, 0);
  }

  return { create, walker };
})();

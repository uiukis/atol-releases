// Dentro de um workspace, com os chats de verdade: a cidade isométrica, o prédio que se
// abre em andares e as salas. Nada aqui é inventado: o que se mexe vem do radar e dos avisos.
window.AtolStage = (() => {
  const { gsap, AtolWorld: world, AtolShow: show, AtolLife: life, AtolCity: city, AtolActors, AtolSound: sound, AtolPhysics: physics, AtolPet, AtolWeather: weather, AtolPrefs: prefs, AtolMenu: menu, AtolIcons: icons, AtolReactions: reactions } = window;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAGE = 5;
  const tools = { claude: { name: "Claude Code", accent: "#ffb27a" }, codex: { name: "Codex", accent: "#8ff0c4" }, cursor: { name: "Cursor", accent: "#86c8ff" } };
  const states = { working: "trabalhando", waiting: "esperando você", idle: "parado" };
  const doing = { code: "Escrevendo código", tests: "Rodando testes", review: "Lendo e revisando", roof: "Entregando", lobby: "Esperando você", lounge: "Descansando" };
  const keyOf = (chat) => chat.source + ":" + chat.id;
  const hash = (value) => [...value].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  const short = (value, limit) => (value.length > limit ? value.slice(0, limit - 1) + "…" : value);
  const roomIndex = (id) => world.rooms.findIndex((room) => room.id === id);
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  };

  // quem existe num prédio: o chat e os subagentes que ainda importam
  function people(chat) {
    const main = { id: "chat", name: "Chat", floor: chat.floor, state: chat.state, asking: Boolean(chat.asking), about: chat.title, updatedAt: chat.updatedAt };
    const recent = chat.subagents.filter((agent) => agent.state === "working" || Date.now() - agent.updatedAt < 6 * 3_600_000).slice(0, 9);
    return [main, ...recent.map((agent) => ({ id: agent.id, name: short(agent.description || agent.type, 18), floor: agent.state === "working" ? agent.floor : "lounge", state: agent.state, asking: false, about: agent.description || agent.type, updatedAt: agent.updatedAt }))];
  }

  const layout = `
    <span class="sky day"></span><span class="sky dusk"></span>
    <div class="scene">
      <svg class="town" viewBox="0 0 1600 900" aria-label="Os prédios deste workspace: um por chat"></svg>
      <span class="shaft-line"></span>
      <svg class="rooms" viewBox="0 0 1600 900" aria-label="Os andares do prédio"></svg>
      <svg class="fx" viewBox="0 0 1600 900" aria-hidden="true"></svg>
      <svg class="weather" viewBox="0 0 1600 900" aria-hidden="true"></svg>
      <span class="streaks"></span>
      <div class="shelf"></div>
    </div>
    <span class="vignette"></span>
    <div class="title"><small></small><strong></strong></div>
    <div class="crumbs"><button data-act="world">Mundo</button><button data-act="city"></button><button data-act="tower"></button><span class="where"></span></div>
    <div class="say" role="status"></div>
    <nav class="rail" aria-label="Andares"></nav>
    <nav class="pager" aria-label="Mais prédios"><button data-act="prev">‹</button><span></span><button data-act="next">›</button></nav>
    <nav class="dock">
      <button class="inside" data-act="shake" data-icon="shake">Chacoalhar</button>
      <button class="inside" data-act="tidy" data-icon="broom">Arrumar</button>
      <button class="inside" data-act="follow" aria-pressed="true">Seguindo</button>
      <button class="inside-building" data-act="details" data-icon="info">Detalhes</button>
      <button class="inside" data-act="lights" data-icon="bulb">Luzes</button>
      <button data-act="weather"></button>
      <button data-act="time"></button>
      <button data-act="rain">Chuva</button>
      <button data-act="sound">Som</button>
      <button data-act="config" data-icon="gear" aria-label="Configurações"></button>
    </nav>
    <aside class="drawer"></aside>`;

  // sem sinal há mais de 20 minutos
  const sleepy = (person) => person.state !== "working" && !person.asking && Date.now() - person.updatedAt > 20 * 60_000;

  function create(host, hooks) {
    const stage = el("main", "stage");
    stage.innerHTML = layout;
    for (const button of stage.querySelectorAll("[data-icon]")) icons.label(button, button.dataset.icon, button.textContent.trim());
    host.append(stage);
    const q = (selector) => stage.querySelector(selector);
    // o balão de cada botão fixo: nome, o que faz e a cor
    for (const [selector, name, detail, color, side] of [
      ['[data-act="shake"]', "Chacoalhar", "a sala inteira", "#ff8fa3"],
      ['[data-act="tidy"]', "Arrumar", "os móveis voltam", "#8ff0c4"],
      ['[data-act="follow"]', "Seguir o Chat", "a câmera vai junto", "#8ff0c4"],
      ['[data-act="details"]', "Detalhes", "o que o chat fez", "#86c8ff"],
      ['[data-act="lights"]', "Luzes", "apagar ou acender", "#ffd36e"],
      ['[data-act="weather"]', "Clima", "troca o modo do tempo", "#86c8ff"],
      ['[data-act="time"]', "Hora", "dia, entardecer ou noite", "#ffb27a"],
      ['[data-act="rain"]', "Chuva", "liga ou desliga", "#86c8ff"],
      ['[data-act="sound"]', "Som", "tecla M", "#b7a6ff"],
      ['[data-act="config"]', "Configurações", "tecla C", "#cfc9dc"],
      ['[data-act="world"]', "Mundo", "todas as ilhas", "#8ff0c4", "bottom"],
      ['[data-act="city"]', "Cidade", "os prédios daqui", "#86c8ff", "bottom"],
      ['[data-act="tower"]', "Prédio", "tecla Esc", "#ffb27a", "bottom"],
      ['[data-act="prev"]', "Anteriores", "outros prédios", "#ffd36e", "bottom"],
      ['[data-act="next"]', "Próximos", "mais prédios", "#ffd36e", "bottom"],
    ]) {
      const button = q(selector);
      button.style.setProperty("--c", color);
      window.AtolTip?.hint(button, name, detail, side ?? "top", color);
    }
    const ui = { town: q(".town"), rooms: q(".rooms"), shelf: q(".shelf"), shaft: q(".shaft-line"), streaks: q(".streaks"), day: q(".sky.day"), dusk: q(".sky.dusk"), fx: q(".fx"), weather: q(".weather") };

    let view = null, space = null, page = 0, town = null, shown = [], built = [], room = 0, busy = false;
    let openKey = null, cityLoop = null, raining = false, dark = false;
    // o que foi pedido enquanto uma animação rodava
    let queued = null;
    const cast = new Map(), loops = [], running = [];
    let pet = null, mascot = null;
    // o andar onde o bichinho está; ele muda de andar pelo elevador
    let petHome = 0, petRiding = false, petTimer = null;
    const petHere = () => (pet && view === "room" && room === petHome && !petRiding ? pet : null);
    // enquanto o andar voa, ele fica onde estava e voa junto
    let petFlying = false;
    function showPet() {
      petRiding = false;
      if (view !== "room" || petFlying) return;
      if (room === petHome) pet?.enter(built[room]);
      else pet?.remove();
    }
    function markPet() {
      counts();
      for (const button of q(".rail").children) button.toggleAttribute("data-pet", Boolean(pet) && Number(button.dataset.room) === petHome);
    }
    function travel(to) {
      if (!pet || petRiding || to === petHome || !openKey || view === "city") return;
      const from = petHome;
      petHome = to;
      markPet();
      if (view !== "room" || (room !== from && room !== to)) return;
      if (reduced || busy) return showPet();
      petRiding = true;
      if (room === from) pet.exit(() => { petRiding = false; });
      else pet.arrive(built[to], () => { petRiding = false; });
    }
    // de tempos em tempos ele vai ver outro andar, de preferência um com gente
    function roam() {
      petTimer?.kill();
      petTimer = gsap.delayedCall(25 + Math.random() * 35, () => {
        if (openKey && pet && !document.hidden && !reduced) {
          const others = world.rooms.map((_, i) => i).filter((i) => i !== petHome);
          const busyOnes = others.filter((i) => [...cast.values()].some((member) => member.index === i));
          const pool = busyOnes.length && Math.random() < .6 ? busyOnes : others;
          travel(pool[Math.floor(Math.random() * pool.length)]);
        }
        roam();
      });
    }
    // o bichinho do escritório, com o que você mudou nas configurações por cima
    function adopt() {
      pet?.remove();
      pet?.stop();
      pet = null;
      if (!mascot || !prefs.get("pet")) return;
      const mine = { name: prefs.get("petName"), species: prefs.get("petSpecies"), color: prefs.get("petColor") };
      pet = AtolPet.create({ ...mascot, ...Object.fromEntries(Object.entries(mine).filter(([, value]) => value)) }, { sound: (name) => sound.play(name), clear: (floor, point) => hidden(floor, point, [26, 44]) < .1 });
      if (view === "city") pet.outside(ui.fx);
      else if (view === "room") showPet();
      if (openKey) markPet();
    }
    // o bichinho começa no padrão; o que você mudar nas configurações vale por cima
    queueMicrotask(() => { mascot = {}; adopt(); });
    // o fliperama jogável (jogo.js): com o radar aberto atrás, a partida pausa se alguém chamar
    const game = window.AtolJogo({ sound });
    // usar as coisas com as mãos (cenas.js)
    const cenas = window.AtolCenas({
      cast,
      sound,
      run: (member, timeline) => run(member, timeline),
      work: (member) => work(member),
      // larga o que fazia, de pé e de mãos vazias
      ready: (member) => {
        member.actor.release?.();
        halt(member);
        Object.assign(member.actor, { sit: 0, lie: 0, moving: 0, back: 0, hop: 0, squash: 0, armL: 0, armR: 0, nod: 0, head: 0 });
        Object.values(member.actor.holding).forEach((held) => held.setAttribute("opacity", 0));
        member.actor.bubble.setAttribute("opacity", 0);
      },
    });
    const hands = physics.create({
      sound: (name) => sound.play(name),
      // agarrar um boneco interrompe o que ele fazia
      onPick: (id) => {
        const member = cast.get(id);
        if (!member || view !== "room" || member.index !== room || member.moving || member.pending) return null;
        member.actor.release = () => {
          halt(member);
          Object.values(member.actor.holding).forEach((held) => held.setAttribute("opacity", 0));
          member.actor.bubble.setAttribute("opacity", 0);
        };
        return member.actor;
      },
      // levou uma pancada: voa, vê estrelas e depois volta ao que fazia
      onHit: (id, push) => {
        const member = cast.get(id);
        if (!member || view !== "room" || member.index !== room || member.moving || member.pending) return;
        halt(member);
        member.knocked = true;
        Object.assign(member.actor, { sit: 0, lie: 0, moving: 0, back: 0 });
        member.actor.bubble.setAttribute("opacity", 0);
        Object.values(member.actor.holding).forEach((held) => held.setAttribute("opacity", 0));
        hands.fling(built[room], member.actor, push);
      },
      // depois do pouso: levanta, reclama e volta ao lugar
      onSettle: (actor) => {
        const member = [...cast.values()].find((entry) => entry.actor === actor);
        if (!member) return;
        const timeline = gsap.timeline({ paused: true });
        // levou a pancada (ou caiu de ponta-cabeça): fica um instante no chão, zonzo, e se levanta
        const upside = actor.landed === "feet";
        actor.landed = "";
        if (member.knocked || upside) {
          member.knocked = false;
          gsap.delayedCall(.5, () => { if (present(member)) crowd.fell(member); });
          hands.dizzy(actor);
          timeline.set(actor, { sit: 1, eyes: 0, mood: 2, back: 0 }, 0).set(actor, { sit: 0, squash: 1 }, 1.3).set(actor, { squash: 0, eyes: 1, mood: 0 }, 1.5);
        } else timeline.set(actor, { squash: 1 }, 0).set(actor, { squash: 0 }, .14);
        const rise = timeline.duration();
        // caiu dentro de um móvel: pula para o lado livre mais perto
        const solid = built[member.index].items.find((item) => item.solid && actor.gx > item.x - .15 && actor.gx < item.x + item.w + .15 && actor.gy > item.y - .15 && actor.gy < item.y + item.d + .15);
        if (solid) {
          const exits = [[solid.x - .5, actor.gy], [solid.x + solid.w + .5, actor.gy], [actor.gx, solid.y - .5], [actor.gx, solid.y + solid.d + .5]]
            .filter(([x, y]) => x > .4 && y > .4 && x < world.W - .4 && y < world.D - .4)
            .sort((a, b) => Math.hypot(a[0] - actor.gx, a[1] - actor.gy) - Math.hypot(b[0] - actor.gx, b[1] - actor.gy));
          if (exits.length) {
            timeline.to(actor, { gx: exits[0][0], gy: exits[0][1], duration: .42, ease: "none" }, rise + .1);
            life.jump(timeline, actor, 34, rise);
            actor.plan = exits[0];
          }
        }
        const floor = built[member.index];
        if (!solid && hidden(floor, [actor.gx, actor.gy]) >= .3) {
          const out = clearSpot(floor, [actor.gx, actor.gy]);
          actor.plan = [actor.gx, actor.gy];
          life.walk(timeline, actor, out, 0);
        }
        life.say(timeline, actor, ["dizzy", "angry", "smile", "surprised"][hash(member.person.id + Math.floor(performance.now())) % 4], ">", .9);
        timeline.to(actor, { head: 12, duration: .15, yoyo: true, repeat: 3 }, "<");
        run(member, timeline);
      },
    });
    const times = [["night", "Noite", "moon"], ["day", "Dia", "sun"], ["dusk", "Tarde", "dusk"]];
    let time = 1;

    const fit = () => {
      const wide = host.clientWidth, tall = host.clientHeight;
      // em tela em pé a sala (miolo de 1200 px) preenche a largura, cortando só as bordas
      const scale = Math.max(Math.min(wide / 1600, tall / 900), Math.min(wide / 1180, tall / 900)) || 1;
      q(".scene").style.transform = `translate(-50%, -50%) scale(${scale})`;
    };
    addEventListener("resize", fit);

    const play = (timeline, done) => {
      if (done) timeline.eventCallback("onComplete", done);
      if (reduced) { timeline.progress(1); done?.(); } else timeline.play();
      return timeline;
    };
    const lock = (timeline, done) => { busy = true; play(timeline, () => { busy = false; done?.(); const next = queued; queued = null; next?.(); }); };
    const say = (copy) => {
      const bubble = q(".say");
      bubble.textContent = copy;
      if (!reduced) gsap.fromTo(bubble, { scale: .7, opacity: 0, transformOrigin: "0 0" }, { scale: 1, opacity: 1, duration: .4, ease: "back.out(2.2)" });
    };
    function banner(small, strong) {
      const title = q(".title");
      title.querySelector("small").textContent = small;
      title.querySelector("strong").textContent = strong;
      if (!reduced) gsap.timeline().fromTo(title, { opacity: 0, y: 30, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: "back.out(1.8)" }).to(title, { opacity: 0, y: -30, duration: .4, delay: 1 });
    }
    const chatNow = () => space.chats.find((chat) => keyOf(chat) === openKey);

    function setView(next) {
      view = next;
      stage.dataset.view = next;
      stage.dataset.floor = next === "room" ? built[room].spec.id : "";
      // dentro de uma sala fechada não chove
      document.body.toggleAttribute("data-indoor", next === "room" && built[room].spec.id !== "roof");
      ui.fx.replaceChildren();
      const chat = openKey ? chatNow() : null;
      q('[data-act="city"]').textContent = space.name;
      const tower = q('.crumbs [data-act="tower"]');
      tower.hidden = !chat;
      tower.textContent = chat ? short(chat.title, 34) : "";
      q(".where").textContent = next === "room" ? `› ${built[room].spec.name}` : next === "city" ? "cada chat é um prédio" : "";
      q(".pager").hidden = next !== "city" || space.chats.length <= PAGE;
      q(".inside-building").hidden = !chat;
      q(".drawer").removeAttribute("data-open");
      // o Pingo vai junto: na rua ou no andar (no prédio aberto ele espera)
      if (next === "room") showPet();
      else if (next === "city") pet?.outside(ui.fx);
      else pet?.remove();
    }

    /* ---------- a cidade do workspace ---------- */
    const ranked = () => [...space.chats].sort((a, b) => ({ working: 0, waiting: 1, idle: 2 })[a.state] - ({ working: 0, waiting: 1, idle: 2 })[b.state] || b.updatedAt - a.updatedAt);
    function entries() {
      const pages = Math.max(1, Math.ceil(space.chats.length / PAGE));
      page = (page + pages) % pages;
      q(".pager span").textContent = `${page + 1} de ${pages}`;
      const slice = ranked().slice(page * PAGE, page * PAGE + PAGE);
      const here = new Set(slice.map(keyOf));
      return slice.map((chat) => {
        const parent = chat.parent && ["fork", "launch"].includes(chat.parent.via) ? chat.source + ":" + chat.parent.id : null;
        const tool = tools[chat.source];
        return {
          id: keyOf(chat), parent: here.has(parent) ? parent : null, title: chat.title, short: short(chat.title, 24), accent: tool.accent,
          meta: `${tool.name} · ${chat.asking ? "pedindo aprovação" : states[chat.state]}`, state: chat.state, asking: Boolean(chat.asking),
          size: chat.subagents.length || chat.bytes > 1_500_000 ? 2 : 1, agents: people(chat).map((person) => [person.name, person.floor]),
        };
      });
    }
    // a hora e a chuva tingem o cenário uma vez, em vez de filtrar a cada quadro
    const paintScenery = () => { const mode = raining ? "rain" : weather.state.time; for (const node of ui.town.querySelectorAll(".land")) window.AtolSprites.tint(node, mode); };
    function drawCity(arriving) {
      cityLoop?.kill();
      shown = entries();
      ui.town.replaceChildren();
      gsap.set(ui.town, { clearProps: "all" });
      town = city.build(ui.town, shown);
      paintScenery();
      for (const entry of shown) {
        const tower = town.towers[entry.id];
        tower.node.dataset.state = entry.asking ? "asking" : entry.state;
        if (entry.state === "idle") tower.node.querySelectorAll(".lit").forEach((window_, i) => { if (i % 4) window_.setAttribute("fill", "#171026"); });
      }
      play(show.time(ui, town, [], weather.state.time, 0));
      if (reduced) return;
      cityLoop = show.cityLife(stage, town, 24);
      cityLoop.delay(arriving ? 1.6 : 0);
      // só quem trabalha pulsa
      for (const entry of shown) if (entry.state !== "working") cityLoop.add(gsap.set(town.towers[entry.id].node.querySelectorAll(".pulse"), { autoAlpha: 0 }), 0);
      cityLoop.eventCallback("onComplete", () => cityLoop.restart()).play();
      // monta já com tudo escondido, para nada aparecer pronto e sumir
      if (arriving) { const opening = show.intro(ui, town); opening.progress(.0001); play(opening); }
    }

    /* ---------- o elenco ---------- */
    function freeSpot(index) {
      const used = new Set([...cast.values()].filter((member) => member.index === index).map((member) => member.spot));
      const spots = world.rooms[index].spots.map((_, i) => i).filter((i) => !used.has(i));
      return spots.length ? spots[0] : [...cast.values()].filter((member) => member.index === index).length;
    }
    // o que cada coisa faz quando clicada: quem estiver mais perto vai lá usar
    const uses = {
      "Máquina de café": ["coffee", "Hora do café."], "Cafeteira": ["coffee", "Hora do café."], "Cantinho do café": ["coffee", "Hora do café."],
      "Fliperama": ["arcade", "Uma partida rápida."], "Sofá": ["sofa", "Só um cochilo."], "Sofá de espera": ["sofa", "Só um cochilo."],
      "Mesa de pingue-pongue": ["pingpong", "Bora um ponto."], "Rádio": ["dance", "Solta o som!"],
      "Aquário": ["watch", "Os peixes vieram ver."], "Balcão da recepção": ["mail", "Pegando os recados."],
      "Mesa com computador": ["type", "Mãos no teclado."], "Cadeira": ["type", "Mãos no teclado."], "Servidor": ["tinker", "Mexendo no servidor."],
      "Bancada de testes": ["mix", "Rodando um experimento."], "Braço robótico": ["tinker", "Ajustando o braço."], "Esteira de pacotes": ["tinker", "Conferindo os pacotes."],
      "Mesa de revisão": ["inspect", "Revisando de perto."], "Cofre da main": ["tinker", "A main está trancada."],
      "Foguete de entrega": ["launch", "Ensaio de lançamento!"], "Painel de lançamento": ["launch", "Ensaio de lançamento!"],
      "Antena": ["watch", "Procurando sinal."], "Parabólica": ["watch", "Procurando sinal."], "Banco": ["sofa", "Uma pausa no terraço."], "Planta": ["tinker", "Regando a planta."],
      "Máquina de lanches": ["coffee", "Um lanche rápido."], "Bebedouro": ["coffee", "Hidratação em dia."], "Cabideiro": ["tinker", "Casaco pendurado."], "Mesinha de revistas": ["read", "Folheando as novidades."],
      "Cama do Pingo": ["pet", "Hora da soneca."], "Pote do Pingo": ["pet", "Comida servida."], "Impressora": ["mail", "Saiu uma cópia."], "Lixeira": ["tinker", "Papel no lixo."], "Mesa da pizza": ["coffee", "Pizza de deploy."],
      "Pufe": ["sofa", "Afundou no pufe."], "Pufe azul": ["sofa", "Afundou no pufe."], "Poltrona": ["read", "Leitura confortável."], "Cacto": ["tinker", "Ai! Espetou."], "Pato de borracha": ["draw", "Explicando o bug para o pato."],
      "Extintor": ["tinker", "Conferindo a validade."], "Microscópio": ["inspect", "Olhando de pertinho."], "Caixa de amostras": ["tinker", "Separando amostras."], "Caixa de peças": ["tinker", "Procurando a peça."],
      "Arquivo de PRs": ["read", "Relendo um PR antigo."], "Luminária": ["tinker", "Mexendo na luz."], "Globo": ["watch", "Onde está o servidor?"], "Mesa de anotações": ["draw", "Anotando."],
      "Televisão": ["watch", "Passando um episódio."], "Telescópio": ["inspect", "Procurando bugs no horizonte."], "Mesa com guarda-sol": ["coffee", "Café ao ar livre."], "Encomendas": ["tinker", "Conferindo as entregas."], "Bandeira": ["greet", "Marco alcançado!"],
    };
    /* ---------- assentos ---------- */
    // onde sentar num objeto: o ponto em cima dele, a altura e de onde se sobe
    function seatSpot(floor, item, shift = 0) {
      if (item.name === "Sofá" || item.name === "Sofá de espera") {
        const x = item.x + item.w / 2 + shift;
        const cushion = floor.items.find((entry) => !entry.solid && Math.abs(entry.x - item.x - .3) < .05 && Math.abs(entry.y - item.y - .8) < .05);
        const from = [x, item.y + 1.85];
        // o sofá olha para +y: o boneco também
        return { at: from, face: -1, back: 0, act: "sofa", chair: { at: [x, item.y + .55], height: 15, from, nodes: [item.node, cushion?.node], behind: world.facing(0, -1) } };
      }
      const from = approach(item, floor);
      return { at: from, face: 1, back: 0, act: "sofa", chair: { at: [item.x + item.w / 2, item.y + item.d / 2], height: 12, from, nodes: [item.node], behind: false } };
    }
    // a cadeira da mesa em que se digita
    function deskSeat(floor, place) {
      const parts = floor.items.filter((entry) => !entry.solid && entry.node.classList.contains("prop") && Math.abs(entry.x + entry.w / 2 - place.at[0]) < .6 && Math.abs(entry.y - place.at[1]) < .8);
      if (parts.length < 2) return place;
      const [seat, back] = parts.sort((a, b) => a.y - b.y);
      return { ...place, chair: { at: place.at, height: 13, from: place.at, nodes: [back.node, seat.node], behind: world.facing(0, 1) } };
    }
    // o posto com cadeira mais perto de um objeto, fora os lugares já tomados
    function workSpot(member, item) {
      const taken = [...cast.values()].filter((other) => other !== member && other.index === member.index).map((other) => other.actor.plan);
      const far = (place) => Math.hypot(item.x - place.at[0], item.y - place.at[1]);
      return world.rooms[member.index].spots.map((_, i) => placeOf(member.index, i))
        .filter((place) => place.chair && far(place) < 2 && !taken.some((at) => Math.hypot(at[0] - place.at[0], at[1] - place.at[1]) < .8))
        .sort((a, b) => far(a) - far(b))[0];
    }
    function placeOf(index, spot) {
      const spots = world.rooms[index].spots, base = spots[spot % spots.length], ring = Math.floor(spot / spots.length);
      const place = ring ? { ...base, act: "wait", back: 0, at: [base.at[0] + .9 * ring, base.at[1] + .9 * ring] } : base;
      const floor = built[index];
      if (!floor) return place;
      if (place.act === "type") return deskSeat(floor, place);
      if (place.act === "sofa") {
        const seats = floor.items.filter((item) => item.solid && uses[item.name]?.[0] === "sofa")
          .sort((a, b) => Math.hypot(a.x - place.at[0], a.y - place.at[1]) - Math.hypot(b.x - place.at[0], b.y - place.at[1]));
        if (seats.length) return seatSpot(floor, seats[0]);
      }
      if (free(floor, place.at) && hidden(floor, place.at) < .08) return place;
      return { ...place, seat: 0, at: clearSpot(floor, place.at) };
    }
    function makeActor(person, index, spot) {
      const target = built[index];
      const chat = chatNow();
      const [coat, hair, skin] = show.looks[hash(person.id + openKey) % show.looks.length];
      const place = placeOf(index, spot);
      const actor = AtolActors.create(target, { id: person.id, name: person.name, coat, hair, skin, tool: tools[chat.source].name, gear: show.gears[hash(person.id) % show.gears.length] }, place.at);
      actor.above = actor.tag.parentNode;
      actor.live = true;
      actor.plan = place.at;
      label(actor, person);
      return actor;
    }
    // o que aparece ao parar o ponteiro em cima de alguém
    function label(actor, person) {
      const copy = `${person.name}: ${person.asking ? "pedindo aprovação" : doing[person.floor]}`;
      for (const node of [actor.node, actor.above]) {
        const title = node.querySelector(":scope > title") ?? node.appendChild(world.el("title", {}));
        title.textContent = copy;
      }
    }
    function clearAlert(floor) {
      floor.air.querySelectorAll(".mark").forEach((mark) => mark.remove());
      floor.night.setAttribute("opacity", dark && floor === built[room] ? .82 : 0);
    }
    function removeActor(member) {
      member.scene?.cut();
      member.voo?.cut();
      member.timeline?.kill();
      if (member.person.asking) clearAlert(member.floor);
      member.actor.node.remove();
      member.actor.above.remove();
      if (member.floor.lift?.cover) member.floor.lift.cover = 0;
      const at = member.floor.items.indexOf(member.actor.item);
      if (at >= 0) member.floor.items.splice(at, 1);
    }
    // o que a rotina cortada soltava no ar (um z, um sinal de código) não pode ficar parado ali
    const drop = (member) => member.timeline?.loose?.forEach((node) => node.remove());
    // interrompe o que ele fazia; se estava no meio do elevador, a viagem termina na hora
    function halt(member) {
      member.errand = false;
      member.scene?.cut();
      member.voo?.cut();
      member.group?.end(member);
      drop(member);
      member.timeline?.kill();
      member.actor.stand();
      member.timeline = null;
      const finish = member.transit;
      member.transit = null;
      finish?.();
    }
    // sai do elevador e vai para o lugar
    function arrive(member) {
      const { actor } = member;
      const timeline = life.enter(actor, placeOf(member.index, member.spot));
      timeline.call(() => { if (member.timeline === timeline) member.transit = null; }, [], timeline.outside);
      halt(member);
      member.transit = () => {
        for (const node of [actor.node, actor.above]) node.setAttribute("opacity", 1);
        if (actor.floor.lift) Object.assign(actor.floor.lift, { cover: 0, open: 0 });
        actor.inside = 0;
        if (actor.gx < .6) actor.gx = life.DOOR[0];
        actor.plan = [actor.gx, actor.gy];
      };
      const finish = member.transit;
      member.transit = null;
      // se for cortado aqui, quem chama é o halt
      run(member, timeline);
      member.transit = finish;
    }
    // já saiu pela porta de um andar: aparece no outro
    function relocate(member, quiet = false) {
      const from = member.index, person = member.person, index = target(member);
      if (member.floor.lift) Object.assign(member.floor.lift, { cover: 0, open: 0 });
      removeActor(member);
      member.moving = false;
      member.transit = null;
      member.index = -1;
      member.spot = freeSpot(index);
      member.index = index;
      member.floor = built[index];
      member.turns = 0;
      member.actor = makeActor(person, index, member.spot);
      counts();
      rail();
      const later = () => gsap.delayedCall(.8, () => { if (cast.get(person.id) === member && !member.timeline) work(member); });
      if (quiet || reduced) return later();
      if (view === "room" && room === index) {
        arrive(member);
        if (person.floor === "roof") { sound.play("rocket"); gsap.delayedCall(1.5, () => { if (view === "room" && room === index) play(show.launch(built[index])); }); }
        return;
      }
      // seguindo o Chat: a câmera sobe com ele e só então a porta abre
      if (view === "room" && room === from && !busy && person.id === "chat" && prefs.get("follow")) {
        member.pending = true;
        for (const node of [member.actor.node, member.actor.above]) node.setAttribute("opacity", 0);
        return fly(index);
      }
      if (view === "tower") play(show.traffic(ui.fx, from, index, built[from].spec.accent));
      later();
    }
    // mudou de andar: primeiro ele sai por onde está, se der para ver
    function move(member) {
      if (target(member) === member.index) return work(member);
      member.group?.end(member);
      if (view !== "room" || member.index !== room || reduced) return relocate(member);
      halt(member);
      Object.assign(member.actor, { sit: 0, lie: 0, hop: 0, squash: 0, armL: 0, armR: 0 });
      member.moving = true;
      const timeline = life.leave(member.actor);
      member.timeline = timeline;
      member.transit = () => relocate(member, true);
      play(timeline, () => { if (member.timeline === timeline && member.moving) { member.transit = null; member.timeline = null; relocate(member); } });
    }
    function run(member, timeline, again = true) {
      member.scene?.cut();
      member.voo?.cut();
      member.group?.end(member);
      if (member.timeline !== timeline) drop(member);
      member.timeline?.kill();
      member.timeline = timeline;
      play(timeline, () => { if (again && member.timeline === timeline) gsap.delayedCall(.6 + (hash(member.person.id) % 7) / 10, () => { if (member.timeline === timeline && cast.get(member.person.id) === member) work(member); }); });
    }
    /* ---------- juntos ---------- */
    const present = (member) => cast.get(member.person.id) === member;
    // pode ser chamado para uma atividade: está no andar, livre e no chão
    const available = (member, index) => member.index === index && !member.moving && !member.pending && !member.group && !member.errand && !member.person.asking && !member.report && !member.asleep && !member.actor.item.lifted && target(member) === member.index;
    const rests = new Map(), scores = new Map();
    // uma timeline para vários: se um sair (agarrado, chamado, mudou de andar), os outros voltam à rotina
    function together(members, build, done) {
      for (const member of members) {
        halt(member);
        Object.assign(member.actor, { sit: 0, lie: 0, hop: 0, squash: 0, armL: 0, armR: 0, nod: 0, head: 0, moving: 0 });
        Object.values(member.actor.holding).forEach((held) => held.setAttribute("opacity", 0));
      }
      const floor = built[members[0].index], index = members[0].index;
      const session = { end(leaver, finished) {
        timeline.kill();
        floor.air.querySelectorAll(".meet, .pong").forEach((node) => node.remove());
        rests.set(index, performance.now() + 12_000);
        for (const member of members) {
          member.group = null;
          gsap.set(member.actor.bubble, { opacity: 0 });
          Object.values(member.actor.holding).forEach((held) => held.setAttribute("opacity", 0));
          Object.assign(member.actor, { moving: 0, armL: 0, armR: 0, nod: 0, hop: 0, squash: 0, sit: 0, raise: 0 });
          member.actor.plan = [member.actor.gx, member.actor.gy];
        }
        if (finished) done?.();
        for (const member of members) if (member !== leaver) gsap.delayedCall(.6, () => { if (present(member)) work(member); });
      } };
      const timeline = build(floor);
      members.forEach((member, i) => { member.group = session; member.actor.raise = i % 2 ? 26 : 0; });
      play(timeline, () => session.end(null, true));
    }
    // dois lugares livres e à vista, lado a lado na tela, um olhando para o outro
    function faceToFace(floor, near) {
      // o deslocamento no chão que, com a sala neste giro, aparece como "para o lado"
      const side = [[.9, -.9], [-.9, .9], [.9, .9], [-.9, -.9]].sort((a, b) => (world.spin(...b)[0] - world.spin(...b)[1]) - (world.spin(...a)[0] - world.spin(...a)[1]))[0];
      const open = (at) => free(floor, at) && hidden(floor, at) < .1;
      let best = null, score = Infinity;
      for (let x = 1; x < world.W - .5; x += .5) for (let y = 1; y < world.D - .5; y += .5) {
        const cost = Math.hypot(x + side[0] / 2 - near[0], y + side[1] / 2 - near[1]);
        if (cost < score && open([x, y]) && open([x + side[0], y + side[1]])) { score = cost; best = [[x, y], [x + side[0], y + side[1]]]; }
      }
      const [first, second] = best ?? [clearSpot(floor, near), clearSpot(floor, [near[0] + side[0], near[1] + side[1]])];
      const toward = (from, to) => ({ at: from, face: to[0] - from[0] - (to[1] - from[1]) >= 0 ? 1 : -1, back: to[0] - from[0] + (to[1] - from[1]) < -.3 ? 1 : 0 });
      return [toward(first, second), toward(second, first)];
    }
    const thing = (floor, test) => floor.items.find((item) => item.solid && test(item));
    // com companhia no andar: pingue-pongue, café, reunião ou só um papo
    function social(member) {
      const floor = built[member.index];
      const others = [...cast.values()].filter((other) => other !== member && available(other, member.index));
      if (!others.length || performance.now() < (rests.get(member.index) ?? 0)) return false;
      const friend = others[Math.floor(Math.random() * others.length)];
      const two = [member, friend], names = `${member.person.name} e ${friend.person.name}`;
      const tell = (copy) => { if (view === "room" && room === member.index) say(copy); };
      const table = thing(floor, (item) => item.name === "Mesa de pingue-pongue");
      const machine = thing(floor, (item) => uses[item.name]?.[0] === "coffee");
      const pick = Math.random();
      if (table && pick < .6) {
        tell(`${names}: pingue-pongue.`);
        match(two);
      } else if (machine && pick < .5) {
        const first = approach(machine, floor);
        const spots = faceToFace(floor, first);
        tell(`${names}: um café.`);
        together(two, () => life.pair(two.map((entry) => entry.actor), spots, "coffee"));
      } else if (others.length >= 2 && pick < .75) {
        const all = [member, ...others].slice(0, 5);
        const center = clearSpot(floor, [6.8, 7.2]);
        const taken = [];
        const spots = all.map((_, i) => {
          const angle = (i / all.length) * Math.PI * 2 + .35;
          let at = clearSpot(floor, [center[0] + Math.cos(angle) * 1.7, center[1] + Math.sin(angle) * 1.7]);
          for (let step = 0; step < 8 && taken.some((other) => Math.hypot(other[0] - at[0], other[1] - at[1]) < .8); step++) at = clearSpot(floor, [at[0] + .8, at[1] + (step % 2 ? .8 : -.8)]);
          taken.push(at);
          const dx = center[0] - at[0], dy = center[1] - at[1];
          return { at, face: dx - dy >= 0 ? 1 : -1, back: dx + dy < -.3 ? 1 : 0 };
        });
        tell("Reunião rápida no andar.");
        together(all, (place) => life.meeting(place, all.map((entry) => entry.actor), spots, center));
      } else {
        const spots = faceToFace(floor, [friend.actor.gx, friend.actor.gy]);
        const topics = [["question", "bulb", "thumb", "smile"], ["bug", "search", "bulb", "check"], ["coffee", "smile", "music", "thumb"]][Math.floor(Math.random() * 3)];
        tell(`${names} estão conversando.`);
        together(two, () => life.talk(two.map((entry) => entry.actor), spots, topics));
      }
      return true;
    }
    // quem terminou vai até o andar do Chat, entrega e só então vai descansar
    const target = (member) => (member.report && cast.get("chat") ? cast.get("chat").index : member.visit ?? roomIndex(member.person.floor));
    function deliver(member) {
      const chief = cast.get("chat");
      if (!chief) { member.report = false; return move(member); }
      if (chief.index !== member.index) return move(member);
      // espera o Chat ficar livre
      if (chief.moving || chief.pending || chief.group || chief.actor.item.lifted || chief.person.asking) return gsap.delayedCall(1.5, () => { if (present(member) && member.report) work(member); });
      const spots = faceToFace(built[member.index], [chief.actor.gx, chief.actor.gy]).reverse();
      if (view === "room" && room === member.index) say(`${member.person.name} está entregando o resultado ao Chat.`);
      together([member, chief], () => life.report(member.actor, chief.actor, spots), () => {
        member.report = false;
        if (roomIndex(member.person.floor) !== member.index) gsap.delayedCall(.4, () => { if (present(member)) move(member); });
      });
    }
    function work(member) {
      // quem está na mão só volta à rotina depois de pousar
      if (!openKey || reduced || member.voo || member.moving || member.pending || member.group || member.errand || member.actor.item.lifted) return;
      const floor = built[member.index];
      if (member.person.asking) return run(member, show.approval(floor, member.actor), false);
      if (member.report) return deliver(member);
      // quem foi chamado a outro andar vai antes de retomar a rotina
      if (target(member) !== member.index) return move(member);
      member.asleep = sleepy(member.person) && !member.visit;
      if (member.asleep) return run(member, life.doze(member.actor));
      member.turns = (member.turns ?? 0) + 1;
      const actor = member.actor;
      actor.plan = [actor.gx, actor.gy];
      // sem passeios: cada um fica no seu posto
      if (!prefs.get("stroll")) return run(member, life.perform(actor, placeOf(member.index, member.spot)));
      // quem trabalha fica mais no posto; quem espera ou descansa passeia pela sala
      const stay = member.person.state === "working" ? .65 : .2;
      // de noite, às vezes bate o sono: boceja e vai buscar café
      if (member.turns > 1 && weather.state.time === "night" && Math.random() < .1) {
        const machine = thing(floor, (item) => uses[item.name]?.[0] === "coffee");
        if (machine) {
          const yawn = life.yawn(actor);
          run(member, yawn, false);
          return gsap.delayedCall(2, () => {
            if (!present(member) || member.timeline !== yawn) return;
            actor.plan = [actor.gx, actor.gy];
            run(member, life.perform(actor, { at: approach(machine, floor), face: -1, back: 1, act: "coffee" }));
          });
        }
      }
      // às vezes alguém para para fazer carinho no bichinho
      if (member.turns > 1 && petHere() && room === member.index && Math.random() < .08) {
        const [px, py] = pet.position;
        pet.stop();
        const spot = clearSpot(floor, [px + .8, py - .4]);
        run(member, life.pat(actor, { at: spot, face: px - spot[0] - (py - spot[1]) >= 0 ? 1 : -1, back: 0 }));
        return gsap.delayedCall(Math.hypot(spot[0] - actor.gx, spot[1] - actor.gy) / 2.7 + .4, () => pet?.cuddle());
      }
      // com companhia, a conversa vem antes da rotina (bem menos para quem está trabalhando)
      if (Math.random() < (member.person.state === "working" ? .2 : .55) && social(member)) return;
      if (member.turns === 1 || Math.random() < stay) return run(member, life.perform(actor, placeOf(member.index, member.spot)));
      const things = floor.items.filter((item) => item.solid && uses[item.name] && uses[item.name][0] !== "pet");
      if (!things.length) return run(member, life.perform(actor, placeOf(member.index, member.spot)));
      const item = things[Math.floor(Math.random() * things.length)];
      if (uses[item.name][0] === "sofa") return run(member, life.perform(actor, seatSpot(floor, item)));
      // mesa ou cadeira: senta numa cadeira livre ali perto, se houver
      const seat = uses[item.name][0] === "type" && workSpot(member, item);
      if (seat) return run(member, life.perform(actor, seat));
      const at = approach(item, floor);
      const facing = item.x + item.w / 2 - at[0] - (item.y + item.d / 2 - at[1]) >= 0 ? 1 : -1;
      run(member, life.perform(actor, { at, face: facing, back: item.x + item.y < at[0] + at[1] ? 1 : 0, act: uses[item.name][0], desk: 0 }));
    }
    function hire(person, arriving) {
      const index = roomIndex(person.floor);
      const member = { person, index, floor: built[index], spot: freeSpot(index) };
      member.actor = makeActor(person, index, member.spot);
      cast.set(person.id, member);
      if (arriving && !reduced && view === "room" && room === index) {
        for (const node of [member.actor.node, member.actor.above]) node.setAttribute("opacity", 0);
        arrive(member);
      } else gsap.delayedCall(.5 + cast.size * .12, () => { if (cast.get(person.id) === member) work(member); });
      return member;
    }
    // O que mudou no chat vira movimento: chega, sai, troca de andar, pede aprovação.
    function sync() {
      const chat = chatNow();
      const next = people(chat);
      const ids = new Set(next.map((person) => person.id));
      const wasWorking = cast.get("chat")?.person.state === "working";
      for (const [id, member] of cast) {
        if (ids.has(id)) continue;
        cast.delete(id);
        member.transit = null;
        halt(member);
        // some só depois de entrar no elevador
        if (view === "room" && member.index === room && !reduced) {
          member.timeline = life.leave(member.actor);
          play(member.timeline, () => removeActor(member));
        } else removeActor(member);
      }
      for (const person of next) {
        const member = cast.get(person.id);
        if (!member) {
          const fresh = hire(person, true);
          const main = cast.get("chat");
          if (main && main !== fresh) {
            if (view === "room" && main.index === room && fresh.index === room) play(life.delegate(built[room], main.actor, fresh.actor, built[room].spec.accent));
            else if (view === "tower") play(show.traffic(ui.fx, main.index, fresh.index, built[main.index].spec.accent));
          }
          say(`Subagente novo: ${person.name}.`);
          continue;
        }
        const changed = member.person.floor !== person.floor, asked = member.person.asking !== person.asking;
        const finished = person.id !== "chat" && member.person.state === "working" && person.state !== "working" && !reduced;
        if (finished) member.report = true;
        else if (person.state === "working") member.report = false;
        if (asked && !person.asking) clearAlert(built[member.index]);
        // pedido de aprovação no meio da partida: ela espera
        if (asked && person.asking) game.interrupt();
        member.person = person;
        label(member.actor, person);
        if (member.asleep && !sleepy(person)) {
          member.asleep = false;
          say(`${person.name} acordou.`);
          halt(member);
          const jolt = life.wake(member.actor);
          run(member, jolt, false);
          gsap.delayedCall(1.3, () => { if (present(member) && member.timeline === jolt) { if (target(member) === member.index) work(member); else move(member); } });
        } else if (finished) {
          say(`${person.name} terminou e vai contar ao Chat.`);
          if (!member.moving && !member.pending) { halt(member); move(member); }
        } else if (changed && !member.report) {
          say(person.asking ? `${person.name} está pedindo sua resposta no app dele.` : `${person.name} foi para ${built[roomIndex(person.floor)].spec.name}.`);
          if (person.asking) sound.play("alert");
          // se já está a caminho, o destino novo vale quando ele passar pela porta
          if (!member.moving && !member.pending) move(member);
        } else if (asked) {
          if (person.asking) { sound.play("alert"); say(`${person.name} está pedindo aprovação no app dele.`); }
          halt(member);
          work(member);
        }
      }
      counts();
      rail();
      // o turno acabou: festa no andar onde ele estiver
      if (wasWorking && chat.state === "waiting" && !chat.asking) {
        say("Terminou. Esperando você.");
        crowd.finished();
        const main = cast.get("chat");
        if (main && view === "room") gsap.delayedCall(2.4, () => { if (cast.get("chat") === main && view === "room" && room === main.index) { sound.play("pop"); play(show.confetti(built[room].air, world.iso(main.actor.gx, main.actor.gy, 90))); } });
      }
    }
    const counts = () => ui.shelf.querySelectorAll(".tag-floor").forEach((tag) => {
      const here = [...cast.values()].filter((member) => member.index === Number(tag.dataset.room)).length;
      const visiting = pet && Number(tag.dataset.room) === petHome ? ` · ${pet.name}` : "";
      tag.querySelector("small").textContent = (here === 1 ? "1 agente" : here ? here + " agentes" : "vazio") + visiting;
    });

    /* ---------- o prédio ---------- */
    function raiseRooms() {
      ui.rooms.replaceChildren();
      ui.shelf.replaceChildren();
      built = world.rooms.map((spec) => world.room(ui.rooms, spec));
      built.forEach((entry, i) => {
        const button = el("button", "tag-floor " + (show.slot(i).x < 800 ? "l" : "r"));
        button.dataset.act = "room";
        button.dataset.room = i;
        button.style.setProperty("--c", entry.spec.accent);
        button.style.top = show.slot(i).y - 34 + "px";
        button.append(el("b", "", String(entry.spec.level)), el("span", "", entry.spec.name), el("small"));
        ui.shelf.append(button);
      });
    }
    function rail() {
      q(".rail").replaceChildren(...built.map((entry, index) => {
        const button = el("button", "", String(entry.spec.level));
        button.dataset.act = "room";
        button.dataset.room = index;
        button.style.setProperty("--c", entry.spec.accent);
        button.setAttribute("aria-current", String(index === room));
        const here = [...cast.values()].filter((member) => member.index === index).length;
        const home = Boolean(pet) && index === petHome;
        if (home) button.dataset.pet = "";
        if (here) button.dataset.busy = "";
        const who = [here ? (here === 1 ? "1 agente aqui" : `${here} agentes aqui`) : "ninguém aqui", home ? `${pet.name} está aqui` : ""].filter(Boolean).join(" · ");
        button.setAttribute("aria-label", `${entry.spec.name}: ${who}`);
        window.AtolTip?.hint(button, entry.spec.name, who, "left", entry.spec.accent);
        return button;
      }));
    }
    function stopAll() {
      menu.close();
      document.body.removeAttribute("data-indoor");
      spinning?.kill();
      spinning = null;
      grab = null;
      cancelAnimationFrame(frame);
      frame = 0;
      world.turn(0);
      pet?.remove();
      petTimer?.kill();
      petRiding = false;
      petFlying = false;
      queued = null;
      hands.stop();
      for (const member of cast.values()) { member.scene?.cut(); member.voo?.cut(); member.group?.end(member); member.timeline?.kill(); }
      cast.clear();
      rests.clear();
      scores.clear();
      crowd.reset();
      loops.splice(0).forEach((timeline) => timeline.kill());
      dark = false;
    }
    // com muita gente no ar, o mesmo som não se empilha
    const heard = new Map();
    window.AtolVoo.sound = (name) => {
      const now = performance.now();
      if (now - (heard.get(name) ?? -1000) < 70) return;
      heard.set(name, now);
      sound.play(name);
    };
    // todo mundo voa junto com os móveis e reage conforme o que estava fazendo (voo.js). A
    // atuação toca à parte da viagem, termina depois do pouso, e só então a rotina continua
    let trips = 0;
    function afloat(floors, passenger) {
      for (const member of cast.values()) member.voo?.cut();
      for (const floor of built) window.AtolVoo.clear(floor);
      const members = [...cast.values()].filter((member) => floors.includes(member.index) && !member.moving && !member.pending && !member.group && !member.actor.item.lifted);
      for (const member of members) {
        if (member.timeline?.isActive()) { member.timeline.pause(); member.waiting = member.timeline; }
        else member.waiting = null;
        member.actor.bubble.setAttribute("opacity", 0);
      }
      const back = (member) => {
        if (!present(member)) return;
        if (member.waiting && member.waiting === member.timeline) member.timeline.resume();
        else work(member);
        member.waiting = null;
      };
      const rider = passenger ? pet?.rider : null;
      if (rider) { pet.stop(); petFlying = true; }
      const play = (actor, timing) => {
        if (reduced) return;
        const member = members.find((entry) => entry.actor === actor);
        const part = window.AtolVoo.act(actor, timing);
        let done = false;
        const end = (resume) => {
          if (done) return;
          done = true;
          part.stop();
          if (!member) return;
          member.voo = null;
          if (resume) back(member);
        };
        if (member) member.voo = { cut: () => end(false) };
        part.timeline.eventCallback("onComplete", () => end(true)).play();
      };
      const land = () => {
        for (const member of members) { member.actor.ride = 0; if (!member.voo && member.waiting) back(member); }
        if (rider) { rider.ride = 0; petFlying = false; showPet(); }
      };
      return { crew: [...members.map((member) => member.actor), ...(rider ? [rider] : [])], live: { play, turn: trips++ }, land };
    }
    function openBuilding(key) {
      if (busy || view !== "city") return;
      openKey = key;
      const chat = chatNow();
      raiseRooms();
      people(chat).forEach((person) => hire(person, false));
      petHome = Math.floor(Math.random() * world.rooms.length);
      roam();
      if (!reduced) built.forEach((entry, index) => { loops[index] = roomLoop(entry, index); });
      play(show.time(ui, town, built, times[time][0], 0));
      counts();
      sound.play("open");
      setView("tower");
      say("O prédio aberto. Escolha um andar.");
      lock(show.open(ui, town, town.towers[key], built), () => { ui.town.style.display = "none"; });
    }
    function dive(index) {
      if (busy || view !== "tower") return;
      room = index;
      sound.play("fly");
      setView("room");
      rail();
      const { crew, live, land } = afloat([index]);
      lock(show.dive(ui, built, index, crew, live), () => {
        land();
        awake(index);
        sound.play("ding");
        banner(index ? `andar ${built[index].spec.level}` : "térreo", built[index].spec.name);
        say("Arraste o chão para girar, clique nos objetos para usar. Role para trocar de andar.");
      });
    }
    function fly(index) {
      if (busy) { queued = () => fly(index); return; }
      if (view !== "room" || index === room) return;
      cenas.settle();
      dim(false);
      leaveFloor();
      sound.play("fly");
      const from = room;
      // quem estava a caminho do elevador chega de uma vez; os outros voam com o que faziam
      const hurried = [...cast.values()].filter((member) => (member.index === from || member.index === index) && (member.moving || member.pending || member.group));
      hurried.forEach(halt);
      const low = Math.min(from, index), high = Math.max(from, index);
      const { crew, live, land } = afloat(built.map((_, i) => i).filter((i) => i >= low && i <= high), Boolean(petHere()));
      room = index;
      awake();
      setView("room");
      rail();
      lock(show.fly(ui, built, from, index, crew, live), () => {
        land();
        sound.play("ding");
        banner(index ? `andar ${built[index].spec.level}` : "térreo", built[index].spec.name);
        for (const member of hurried) {
          if (!present(member)) continue;
          if (!member.pending) work(member);
          else { member.pending = false; arrive(member); }
        }
        awake(index);
        // chegou ao terraço atrás de quem foi publicar: lança
        if (index === roomIndex("roof") && cast.get("chat")?.index === index) { sound.play("rocket"); gsap.delayedCall(2.4, () => { if (view === "room" && room === index) play(show.launch(built[index])); }); }
      });
    }
    // sair de um andar devolve os móveis e pousa quem estava no ar
    function leaveFloor() {
      hands.stop();
      hands.tidy(built[room]);
      for (const member of cast.values()) if (member.index === room) { Object.assign(member.actor, { hop: 0, squash: 0, armL: 0, armR: 0 }); if (!member.timeline) work(member); }
    }
    const awake = (only) => loops.forEach((timeline, i) => timeline.paused(only !== undefined && i !== only));
    function dim(on) {
      if (dark === on || view !== "room") { dark = false; return; }
      dark = on;
      sound.play(on ? "thud" : "click");
      play(show.dark(built[room], on));
      // reclamam e um vai acender
      const index = room;
      if (on) gsap.delayedCall(1.2, () => { if (dark && view === "room" && room === index) crowd.dark(index, () => { if (dark && room === index) dim(false); }); });
    }
    function toTower(then) {
      if (busy || view !== "room") return;
      cenas.settle();
      dim(false);
      leaveFloor();
      sound.play("fly");
      awake();
      const { crew, live, land } = afloat([room], Boolean(petHere()));
      setView("tower");
      counts();
      lock(show.rise(ui, built, room, crew, live), () => { land(); then?.(); });
    }
    function toCity(then) {
      if (busy || view === "city") return;
      if (view === "room") return toTower(() => toCity(then));
      const key = openKey;
      sound.play("open");
      ui.town.style.display = "";
      ui.fx.replaceChildren();
      const done = () => {
        stopAll();
        openKey = null;
        setView("city");
        drawCity(false);
        then?.();
      };
      if (town.towers[key]) lock(show.close(ui, town, town.towers[key], built), done);
      else { ui.rooms.style.display = "none"; ui.shelf.style.display = "none"; done(); }
    }

    /* ---------- gaveta ---------- */
    /* ---------- girar a sala ---------- */
    const QUARTER = Math.PI / 2;
    let spinning = null, grab = null, frame = 0;
    const roomLoop = (entry, index) => {
      const living = life.ambient(entry, 20);
      living.add(life.blink([...cast.values()].filter((member) => member.index === index).map((member) => member.actor), 20).paused(false), 0);
      living.eventCallback("onComplete", () => living.restart()).play();
      if (view !== "room" || index !== room) living.pause();
      return living;
    };
    // a sala é redesenhada no ângulo; quem está nela continua, com o que estava fazendo
    function redraw(index, light) {
      const old = built[index];
      const spec = world.rooms[index];
      const fresh = world.room(ui.rooms, spec);
      ui.rooms.insertBefore(fresh.frame, old.frame);
      Object.assign(fresh.cam.state, old.cam.state);
      fresh.cam.x = old.cam.x;
      fresh.frame.style.opacity = old.frame.style.opacity;
      fresh.sorting = true;
      for (const member of cast.values()) {
        if (member.index !== index) continue;
        const { actor, floor } = member;
        actor.stand();
        fresh.layer.append(actor.node);
        fresh.air.append(actor.above);
        floor.items.splice(floor.items.indexOf(actor.item), 1);
        fresh.items.push(actor.item);
        actor.floor = fresh;
        member.floor = fresh;
        actor.gx = actor.gx;
      }
      fresh.sorting = false;
      AtolActors.sort(fresh);
      old.frame.remove();
      built[index] = fresh;
      play(show.time(ui, town, [fresh], times[time][0], 0));
      if (dark) play(show.dark(fresh, true));
      if (light) return;
      loops[index]?.kill();
      if (!reduced) loops[index] = roomLoop(fresh, index);
    }
    // todos os andares passam a usar o ângulo atual
    function turnAll() {
      built.forEach((_, index) => redraw(index));
      showPet();
      for (const member of cast.values()) if (member.person.asking) work(member);
    }
    function spinStart() {
      cenas.settle();
      hands.stop();
      closeDrawer();
      loops[room]?.pause();
      pet?.remove();
      petRiding = false;
      for (const member of [...cast.values()]) if (member.index === room) {
        halt(member);
        Object.assign(member.actor, { hop: 0, squash: 0, moving: 0, armL: 0, armR: 0 });
        member.actor.bubble.setAttribute("opacity", 0);
        Object.values(member.actor.holding).forEach((held) => held.setAttribute("opacity", 0));
      }
    }
    function spinTo(angle) {
      world.turn(angle);
      frame ||= requestAnimationFrame(() => { frame = 0; redraw(room, true); });
    }
    function spinEnd(goal) {
      const state = { value: world.angle };
      const done = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        spinning = null;
        // guarda só a volta equivalente entre 0 e 360 graus
        world.turn(((Math.round(goal / QUARTER) % 4) + 4) % 4 * QUARTER);
        turnAll();
        busy = false;
        for (const member of cast.values()) if (member.index === room) { member.actor.plan = [member.actor.gx, member.actor.gy]; work(member); }
        const next = queued;
        queued = null;
        next?.();
      };
      busy = true;
      if (reduced) return done();
      spinning = gsap.to(state, { value: goal, duration: Math.max(.2, Math.abs(goal - state.value) / QUARTER * .55), ease: "power2.inOut", onUpdate: () => spinTo(state.value), onComplete: done });
    }
    function rotate(way) {
      if (view !== "room" || busy || spinning || grab) return;
      spinStart();
      sound.play("fly");
      spinEnd((Math.round(world.angle / QUARTER) + way) * QUARTER);
    }
    function closeDrawer() { q(".drawer").removeAttribute("data-open"); }

    /* ---------- usar os objetos ---------- */
    /* ---------- aparecer: ninguém para escondido ---------- */
    // quanto do boneco ficaria tapado se parasse neste ponto
    function hidden(floor, [gx, gy], [half, tall] = [22, 86]) {
      const [sx, sy] = world.iso(gx, gy), [vx, vy] = world.view(gx, gy);
      const body = { left: sx - half, top: sy - tall, right: sx + half, bottom: sy - 4 };
      let covered = 0;
      for (const item of floor.items) {
        if (!item.node.classList.contains("prop")) continue;
        const at = world.footprint(item.x, item.y, item.w, item.d);
        // só tapa o que é pintado depois dele
        const me = { x: vx - .3, y: vy - .3, w: .6, d: .6, node: { classList: { contains: () => true } } };
        if (!AtolActors.behind(me, { ...at, node: item.node })) continue;
        const box = item.node.getBBox();
        const wide = Math.min(body.right, box.x + box.width) - Math.max(body.left, box.x);
        const tall = Math.min(body.bottom, box.y + box.height) - Math.max(body.top, box.y);
        if (wide > 0 && tall > 0) covered += wide * tall;
      }
      return covered / ((body.right - body.left) * (body.bottom - body.top));
    }
    const free = (floor, [x, y]) => x > .5 && y > .5 && x < world.W - .5 && y < world.D - .5 &&
      !floor.items.some((item) => item.solid && x > item.x - .25 && x < item.x + item.w + .25 && y > item.y - .25 && y < item.y + item.d + .25);
    // o ponto livre e à vista mais perto de onde se queria ficar
    function clearSpot(floor, wanted) {
      if (free(floor, wanted) && hidden(floor, wanted) < .08) return wanted;
      let best = wanted, score = Infinity;
      for (let x = 1; x < world.W - .5; x += .5) for (let y = 1; y < world.D - .5; y += .5) {
        if (!free(floor, [x, y])) continue;
        const cost = Math.hypot(x - wanted[0], y - wanted[1]) + hidden(floor, [x, y]) * 40;
        if (cost < score) { score = cost; best = [x, y]; }
      }
      return best;
    }
    // um lugar livre encostado no objeto, de preferência na frente dele
    function approach(item, floor = built[room]) {
      const cx = item.x + item.w / 2, cy = item.y + item.d / 2;
      const around = [[cx, item.y + item.d + .6], [item.x + item.w + .6, cy], [item.x - .6, cy], [cx, item.y - .6], [item.x + item.w + .7, item.y + item.d + .7]];
      // primeiro os lados virados para a câmera
      const front = (spot) => { const [a, b] = world.view(...spot); return a + b; };
      const open = around.filter((spot) => free(floor, spot)).sort((a, b) => hidden(floor, a) - hidden(floor, b) || front(b) - front(a));
      return open.length && hidden(floor, open[0]) < .08 ? open[0] : clearSpot(floor, open[0] ?? around[0]);
    }
    // coisas que se fazem com algo na mão: o gesto é do boneco, e o efeito sai da mão dele
    const HANDS = {
      "Planta": (tl, actor) => tl.set(actor.holding.can, { attr: { opacity: 1 } }, 0).to(actor, { armR: -105, head: 5, duration: .3 }, 0)
        .to(actor, { armR: -90, duration: .2, yoyo: true, repeat: 5 }, .35).set(actor.holding.can, { attr: { opacity: 0 } }, 1.75),
      "Bebedouro": (tl, actor) => tl.set(actor.holding.cup, { attr: { opacity: 1 } }, 0).to(actor, { armR: -80, duration: .3 }, 0)
        .to(actor, { armR: -135, nod: -4, duration: .35 }, 1.45).set(actor, { eyes: 0, mood: 1 }, 1.75).set(actor, { eyes: 1 }, 2.4).set(actor.holding.cup, { attr: { opacity: 0 } }, 2.6),
      "Lixeira": (tl, actor) => tl.to(actor, { armR: -170, head: -6, duration: .3 }, 0).to(actor, { armR: -60, head: 5, duration: .15, ease: "power3.in" }, .35)
        .set(actor, { mood: 1 }, 1.2).to(actor, { hop: 8, duration: .15, yoyo: true, repeat: 1 }, 1.25),
      "Mesa da pizza": (tl, actor) => tl.to(actor, { armR: -80, duration: .3 }, .1).to(actor, { armR: -130, duration: .3 }, 1.05)
        .set(actor, { mood: 1 }, 1.4).to(actor, { nod: 5, duration: .15, yoyo: true, repeat: 5 }, 1.4),
    };
    // o objeto responde; com "hand", o que sai dele vai para a mão
    function effect(item, hand) {
      const floor = built[room];
      hands.hop(item.node);
      // o Pingo atende a própria cama e o próprio pote
      if (item.name === "Cama do Pingo" || item.name === "Pote do Pingo") { if (petHere()) pet.come([item.x + item.w / 2, item.y + item.d / 2]); else travel(room); sound.play("pop"); return; }
      if (item.name === "Foguete de entrega" || item.name === "Painel de lançamento") { sound.play("rocket"); play(show.launch(floor)); return; }
      sound.play(item.name === "Rádio" ? "ding" : item.name === "Aquário" || item.name === "Planta" || item.name === "Bebedouro" ? "pop" : "click");
      if (!reduced) window.AtolVida.use(floor, item, { hand }).play();
    }
    // anda até o ponto e só então faz: nada acontece sozinho enquanto o boneco está a caminho
    function goThen(member, at, then) {
      const actor = member.actor;
      actor.release?.();
      halt(member);
      Object.assign(actor, { sit: 0, lie: 0, moving: 0, back: 0, hop: 0, squash: 0, armL: 0, armR: 0, nod: 0, head: 0 });
      Object.values(actor.holding).forEach((held) => held.setAttribute("opacity", 0));
      actor.bubble.setAttribute("opacity", 0);
      actor.plan = [actor.gx, actor.gy];
      const timeline = gsap.timeline({ paused: true });
      life.walk(timeline, actor, at);
      timeline.call(() => { member.errand = false; then(); }, [], timeline.duration() + .05);
      run(member, timeline, false);
      // a caminho do que você pediu, ninguém o chama para outra coisa
      member.errand = true;
    }
    // chegou: o gesto com a coisa na mão, ou o objeto responde e o boneco faz o que se faz ali
    function arrived(member, item, spec) {
      const { actor } = member, gesture = HANDS[item.name];
      actor.plan = [actor.gx, actor.gy];
      if (gesture && !reduced) {
        actor.face = item.x + item.w / 2 - actor.gx - (item.y + item.d / 2 - actor.gy) >= 0 ? 1 : -1;
        const [x, y] = world.iso(actor.gx, actor.gy, 44);
        effect(item, [x + actor.face * 22, y]);
        const timeline = gesture(gsap.timeline({ paused: true }), actor);
        timeline.to(actor, { armR: 0, head: 0, nod: 0, hop: 0, duration: .3 }, 2.7).set(actor, { mood: 0, eyes: 1 }, 3);
        return run(member, timeline);
      }
      effect(item);
      run(member, life.perform(actor, spec));
    }
    // dois na mesa: partida de verdade, e o placar do andar acumula
    function match(two) {
      const index = two[0].index, spots = world.rooms[index].spots.filter((spot) => spot.act === "pingpong");
      if (spots.length < 2) return false;
      const winner = Math.random() < .5 ? 0 : 1;
      const total = scores.get(index) ?? [0, 0];
      total[winner]++;
      scores.set(index, total);
      const seats = spots.slice(0, 2).map((spot, i) => ({ ...spot, won: i === winner, score: `${total[0]} x ${total[1]}` }));
      together(two, () => life.pair(two.map((entry) => entry.actor), seats, "pingpong"));
      return true;
    }
    // o fliperama liga de verdade: quem foi chamado vai até o gabinete e a partida é sua
    function playGame(member) {
      const cabinet = built[room].items.find((item) => item.solid && uses[item.name]?.[0] === "arcade");
      if (!member || !cabinet) return game.open();
      const spot = world.rooms[room].spots.find((entry) => entry.act === "arcade") ?? { at: approach(cabinet), face: -1 };
      sound.play("click");
      goThen(member, spot.at, () => {
        hands.hop(cabinet.node);
        run(member, life.gaming(member.actor, spot), false);
        const mine = member.timeline;
        member.errand = true;
        game.open(() => { if (present(member) && member.timeline === mine) { member.errand = false; Object.assign(member.actor, { armL: 0, armR: 0, head: 0, squash: 0 }); work(member); } });
      });
    }
    function use(item) {
      const [act, message] = uses[item.name] ?? ["tinker", item.name];
      say(`${item.name}: ${message}`);
      const near = [...cast.values()].filter((member) => member.index === room && !member.person.asking && !member.moving && !member.pending)
        .sort((a, b) => Math.hypot(a.actor.gx - item.x, a.actor.gy - item.y) - Math.hypot(b.actor.gx - item.x, b.actor.gy - item.y));
      if (act === "arcade") return playGame(near[0]);
      if (act === "pet") return effect(item);
      if (act === "pingpong" && near.length > 1 && !reduced && match(near.slice(0, 2))) return sound.play("click");
      // coisa com cena própria: quem está mais perto vai lá e mexe nela com as mãos
      const scene = near[0] && cenas.match(near[0], item);
      if (scene) { sound.play("click"); return cenas.play(near[0], scene); }
      const point = approach(item);
      // sem ninguém no andar, quem vai conferir é o Pingo
      if (!near.length) { effect(item); return petHere()?.come(point); }
      sound.play("click");
      const table = act === "pingpong" && world.rooms[room].spots.find((spot) => spot.act === "pingpong");
      const crowd = act === "dance" ? near : near.slice(0, 1);
      crowd.forEach((member, i) => {
        const at = table ? table.at : i ? [point[0] + (i % 3) * .9 - .9, point[1] + Math.floor(i / 3) * .9] : point;
        const facing = item.x + item.w / 2 - at[0] - (item.y + item.d / 2 - at[1]) >= 0 ? 1 : -1;
        const spec = act === "sofa" ? seatSpot(built[room], item) : table ? table : { at, face: facing, back: item.x + item.y < at[0] + at[1] ? 1 : 0, act, desk: 0 };
        goThen(member, spec.at, () => (i ? run(member, life.perform(member.actor, spec)) : arrived(member, item, spec)));
      });
    }
    function inspect(member) {
      sound.play("click");
      drawer(member.person.name, `${tools[chatNow().source].name} · ${member.person.asking ? "pedindo aprovação" : doing[member.person.floor]}`, [el("div", "msg", member.person.about), el("p", "fact", "Somente leitura: responda no app onde este chat foi aberto.")]);
      play(show.frame(built[room], show.closeUp([member.actor.gx, member.actor.gy])));
    }
    // chama até o ponto quem estiver mais perto (ou quem foi pedido)
    function summon(point, chosen) {
      const member = chosen ?? [...cast.values()].filter((entry) => entry.index === room && !entry.person.asking && !entry.moving)
        .sort((a, b) => Math.hypot(a.actor.gx - point.gx, a.actor.gy - point.gy) - Math.hypot(b.actor.gx - point.gx, b.actor.gy - point.gy))[0];
      if (!member) return physics.dust(built[room], point.gx, point.gy);
      sound.play("click");
      physics.dust(built[room], point.gx, point.gy, .6);
      member.actor.plan = [member.actor.gx, member.actor.gy];
      const timeline = gsap.timeline({ paused: true });
      life.walk(timeline, member.actor, clearSpot(built[room], [point.gx, point.gy]));
      life.say(timeline, member.actor, "eyes", ">", .7);
      timeline.set(member.actor, { back: 0, mood: 1 }, "<");
      run(member, timeline);
    }
    // o boneco para o que fazia e faz o que você pediu; depois volta à rotina
    function order(member, act) {
      const actor = member.actor;
      actor.release?.();
      halt(member);
      Object.assign(actor, { sit: 0, lie: 0, moving: 0, back: 0, hop: 0, squash: 0, armL: 0, armR: 0 });
      Object.values(actor.holding).forEach((held) => held.setAttribute("opacity", 0));
      actor.bubble.setAttribute("opacity", 0);
      actor.plan = [actor.gx, actor.gy];
      // cochilo: no assento marcado da sala, para sentar no sofá e não no chão
      const seat = act === "sofa" ? world.rooms[room].spots.findIndex((spot) => spot.act === "sofa") : -1;
      if (seat >= 0) return run(member, life.perform(actor, placeOf(room, seat)));
      // café e fliperama pedem o objeto; acenar e dançar são onde ele está
      const thing = ["coffee", "arcade", "sofa"].includes(act) && built[room].items.find((item) => item.solid && uses[item.name]?.[0] === act);
      if (act === "arcade" && thing) return playGame(member);
      const scene = thing && cenas.match(member, thing);
      if (scene) return cenas.play(member, scene);
      if (thing) {
        const at = approach(thing);
        const facing = thing.x + thing.w / 2 - at[0] - (thing.y + thing.d / 2 - at[1]) >= 0 ? 1 : -1;
        const spec = { at, face: facing, back: thing.x + thing.y < at[0] + at[1] ? 1 : 0, act, desk: 0 };
        return goThen(member, at, () => arrived(member, thing, spec));
      }
      run(member, life.perform(actor, { at: clearSpot(built[room], [actor.gx, actor.gy]), face: 1, back: 0, act, desk: 0 }));
    }
    function toss(member) {
      member.actor.release?.();
      halt(member);
      Object.assign(member.actor, { sit: 0, lie: 0, moving: 0, back: 0 });
      sound.play("fly");
      hands.fling(built[room], member.actor, { vx: (Math.random() - .5) * 3, vy: (Math.random() - .5) * 3, vz: 620 });
    }
    // a comida aparece e o bichinho vai até ela
    function feed() {
      if (!pet) return;
      const bowl = built[room].items.find((item) => item.name === "Pote do Pingo");
      const point = bowl ? approach(bowl) : clearSpot(built[room], [pet.position[0] + 1.5, pet.position[1]]);
      sound.play("pop");
      say(`${pet.name}: hora de comer.`);
      pet.come(point, () => pet.feel(["bone", "heart", "heart"]));
    }
    // uma bolinha voa e ele corre atrás
    function ball() {
      if (!pet) return;
      const floor = built[room];
      const goal = clearSpot(floor, [1.5 + Math.random() * (world.W - 3), 2 + Math.random() * (world.D - 4)]);
      const [x0, y0] = world.iso(...pet.position, 70), [x1, y1] = world.iso(...goal, 8);
      const node = world.el("circle", { cx: 0, cy: 0, r: 7, fill: "#ff6f91", stroke: "#1c1426", "stroke-width": 2.5, "pointer-events": "none" }, floor.air);
      sound.play("fly");
      gsap.timeline()
        .fromTo(node, { x: x0, y: y0 }, { x: x1, duration: .7, ease: "none" }, 0)
        .to(node, { keyframes: [{ y: Math.min(y0, y1) - 90, duration: .35, ease: "power1.out" }, { y: y1, duration: .35, ease: "power1.in" }] }, 0)
        .to(node, { y: y1 - 22, duration: .18, yoyo: true, repeat: 1, ease: "power1.out" });
      pet.come(goal, () => { node.remove(); pet.feel(["star", "star"], "#ffd36e"); sound.play("pop"); });
      // se ele for chamado para outra coisa, a bolinha não fica para sempre
      gsap.delayedCall(12, () => node.remove());
    }

    /* ---------- botão direito ---------- */
    const copy = (value, message) => navigator.clipboard?.writeText(value).then(() => say(message), () => say("O navegador não deixou copiar."));
    const config = { icon: "gear", label: "Configurações…", hint: "C", run: () => prefs.open() };
    const sky = () => ({ icon: "rain", label: raining ? "Parar a chuva" : "Fazer chover", run: () => actions.rain() });
    const daytime = () => ({ icon: "sun", label: "Mudar a hora", hint: times[time][1], run: () => actions.time() });
    function agentMenu(event, member) {
      const off = member.person.asking || member.moving;
      const has = (act) => built[room].items.some((item) => item.solid && uses[item.name]?.[0] === act);
      menu.open(event, member.person.name, [
        { icon: "eye", label: "Ver o que está fazendo", run: () => inspect(member) },
        { icon: "note", label: "Copiar a tarefa", run: () => copy(member.person.about, "Tarefa copiada.") },
        "-",
        { icon: "wave", label: "Acenar", off, run: () => order(member, "greet") },
        { icon: "music", label: "Dançar", off, run: () => order(member, "dance") },
        has("coffee") && { icon: "coffee", label: "Tomar um café", off, run: () => order(member, "coffee") },
        has("arcade") && { icon: "pad", label: "Jogar fliperama", off, run: () => order(member, "arcade") },
        has("sofa") && { icon: "sleep", label: "Tirar um cochilo", off, run: () => order(member, "sofa") },
        { icon: "rocket", label: "Jogar para o alto", off, run: () => toss(member) },
        "-",
        config,
      ]);
    }
    function propMenu(event, item) {
      const node = item.node;
      menu.open(event, item.name, [
        { icon: "check", label: "Usar", run: () => use(item) },
        { icon: "shake", label: "Dar um tranco", run: () => { sound.play("thud"); hands.poke(built[room], node); } },
        { icon: "broom", label: "Devolver ao lugar", off: !built[room].bodies?.has(node), run: () => hands.restore(built[room], node) },
        "-",
        config,
      ]);
    }
    function petMenu(event) {
      const inside = view === "room";
      menu.open(event, pet.name, [
        { icon: "heart", label: "Fazer carinho", run: () => pet.cuddle() },
        inside && { icon: "bowl", label: "Dar comida", run: feed },
        inside && { icon: "ball", label: "Jogar a bolinha", run: ball },
        "-",
        { icon: "close", label: "Esconder o bichinho", run: () => prefs.set("pet", false) },
        config,
      ]);
    }
    function floorMenu(event) {
      const point = physics.toFloor(built[room], event);
      const someone = [...cast.values()].some((member) => member.index === room && !member.person.asking);
      menu.open(event, built[room].spec.name, [
        point && { icon: "user", label: "Chamar alguém aqui", off: !someone, run: () => summon(point) },
        point && pet && { icon: "heart", label: `Chamar ${pet.name} aqui`, run: () => (petHere() ? pet.come(clearSpot(built[room], [point.gx, point.gy])) : travel(room)) },
        !pet && !prefs.get("pet") && { icon: "eye", label: "Mostrar o bichinho", run: () => prefs.set("pet", true) },
        "-",
        { icon: "bulb", label: dark ? "Acender as luzes" : "Apagar as luzes", run: () => actions.lights() },
        { icon: "shake", label: "Chacoalhar a sala", run: () => actions.shake() },
        { icon: "broom", label: "Arrumar os móveis", run: () => actions.tidy() },
        "-",
        { icon: "tower", label: "Voltar ao prédio", hint: "Esc", run: () => toTower() },
        config,
      ]);
    }
    function towerMenu(event) {
      const node = event.target.closest(".rooms");
      const tag = event.target.closest(".tag-floor");
      const index = tag ? Number(tag.dataset.room) : node ? built.findIndex((entry) => entry.node.contains(event.target)) : -1;
      menu.open(event, index >= 0 ? built[index].spec.name : chatNow().title, [
        index >= 0 && { icon: "tower", label: "Entrar neste andar", run: () => dive(index) },
        { icon: "info", label: "Detalhes do chat", run: details },
        { icon: "logout", label: "Voltar para a rua", hint: "Esc", run: () => toCity() },
        "-", daytime(), sky(), "-", config,
      ]);
    }
    function cityMenu(event) {
      const node = event.target.closest('[data-act="building"]');
      const chat = node && space.chats.find((entry) => keyOf(entry) === node.dataset.id);
      if (chat) {
        const branch = chat.branch && chat.branch !== "HEAD" ? chat.branch : "";
        return menu.open(event, chat.title, [
          { icon: "tower", label: "Abrir o prédio", run: () => openBuilding(keyOf(chat)) },
          { icon: "note", label: "Copiar o título", run: () => copy(chat.title, "Título copiado.") },
          branch && { icon: "note", label: "Copiar a branch", run: () => copy(branch, "Branch copiada.") },
          ...chat.prs.slice(0, 4).map((pr) => ({ label: `Abrir PR ${pr.repository}#${pr.number}`, run: () => window.open(pr.url, "_blank", "noopener,noreferrer") })),
          "-", config,
        ]);
      }
      const many = space.chats.length > PAGE;
      menu.open(event, space.name, [
        many && { icon: "right", label: "Próximos prédios", run: () => actions.next() },
        many && { icon: "left", label: "Prédios anteriores", run: () => actions.prev() },
        { icon: "logout", label: "Voltar ao mundo", hint: "Esc", run: () => hooks.exit() },
        { icon: "note", label: "Copiar a pasta", run: () => copy(space.path, "Caminho copiado.") },
        "-", daytime(), sky(), "-", config,
      ]);
    }

    const crowd = reactions.create({
      cast, together, available, clearSpot, present, move,
      built: () => built, room: () => room, view: () => view, pet: () => petHere(), fetchPet: (index) => travel(index),
      running: () => Boolean(openKey) && !reduced && !busy && !document.hidden,
      playful: () => prefs.get("stroll"),
      watching: (index) => view === "room" && room === index,
      tell: (index, copy) => { if (view === "room" && room === index) say(copy); },
      announce: (copy) => say(copy),
    });

    function drawer(title, subtitle, nodes) {
      const box = q(".drawer");
      const head = el("header"), names = el("div"), close = el("button", "", "×");
      names.append(el("h2", "", title), el("small", "", subtitle));
      close.dataset.act = "close";
      close.setAttribute("aria-label", "Fechar");
      head.append(names, close);
      box.replaceChildren(head, ...nodes);
      box.setAttribute("data-open", "");
      if (!reduced) gsap.fromTo(box, { x: 400 }, { x: 0, duration: .45, ease: "expo.out" });
    }
    function details() {
      const chat = chatNow();
      const nodes = [];
      const line = (copy) => copy && nodes.push(el("p", "fact", copy));
      line(chat.branch && chat.branch !== "HEAD" ? `Branch ${chat.branch}` : "");
      line(chat.worktree ? `Worktree ${chat.worktree}` : "");
      line(chat.parent?.title ? `${chat.parent.via === "fork" ? "Fork de" : chat.parent.via === "launch" ? "Aberto por" : "Continuação de"} ${chat.parent.title}` : "");
      for (const pr of chat.prs) {
        const link = el("a", "pr", `PR ${pr.repository}#${pr.number}`);
        link.href = pr.url;
        link.target = "_blank";
        link.rel = "noreferrer";
        nodes.push(link);
      }
      line(chat.subagents.length ? `${chat.subagents.length} subagente(s)` : "Sem subagentes");
      for (const agent of chat.subagents.slice(0, 30)) nodes.push(el("div", `msg ${agent.state}`, `${agent.description || agent.type} — ${agent.state === "working" ? "trabalhando" : agent.state === "done" ? "terminou" : "sem fim registrado"}`));
      drawer(chat.title, `${tools[chat.source].name} · ${chat.asking ? "pedindo aprovação" : states[chat.state]}`, nodes);
    }

    const actions = {
      world: () => hooks.exit(),
      city: () => toCity(),
      tower: () => toTower(),
      close: () => { q(".drawer").removeAttribute("data-open"); if (view === "room") play(show.frame(built[room], show.FULL)); },
      room: (target) => { const index = Number(target.dataset.room); if (view === "tower") dive(index); else fly(index); },
      lift: () => fly((room + 1) % built.length),
      building: (target) => openBuilding(target.dataset.id),
      details,
      prev: () => { page--; drawCity(true); },
      next: () => { page++; drawCity(true); },
      agent: (target) => {
        if (view !== "room") return;
        const member = cast.get(target.closest("[data-agent]").dataset.agent);
        if (member) inspect(member);
      },
      // clicar no chão chama quem estiver mais perto
      tile: (target, event) => {
        if (q(".drawer").hasAttribute("data-open")) return actions.close();
        if (view !== "room") return;
        summon(physics.toFloor(built[room], event));
      },
      prop: (target) => {
        if (view !== "room") return;
        const item = built[room].items.find((entry) => entry.node === target);
        if (item) use(item);
      },
      pet: () => pet?.cuddle(),
      shake: () => {
        if (view !== "room" || busy) return;
        sound.play("thud");
        hands.quake(built[room]);
        play(gsap.timeline({ paused: true }).fromTo(built[room].node, { x: -9 }, { x: 9, duration: .05, yoyo: true, repeat: 9 }).set(built[room].node, { x: 0 }));
        for (const member of cast.values()) {
          if (member.index !== room || member.moving) continue;
          halt(member);
          Object.assign(member.actor, { sit: 0, lie: 0, moving: 0 });
          const angle = hash(member.person.id) % 7;
          member.actor.release?.();
          hands.fling(built[room], member.actor, { vx: Math.cos(angle) * 2, vy: Math.sin(angle) * 2, vz: 360 });
        }
      },
      tidy: () => { if (view === "room") hands.tidy(built[room]); },
      follow: () => prefs.set("follow", !prefs.get("follow")),
      config: () => prefs.open(),
      lights: () => dim(!dark),
      time: () => { weather.setTime(times[(time + 1) % times.length][0]); sound.play("click"); },
      rain: () => { weather.toggleRain(); sound.play("click"); },
      weather: () => { weather.nextMode(); sound.play("click"); },
      sound: () => prefs.set("sound", !prefs.get("sound")),
    };
    function dockLabels() {
      const following = prefs.get("follow");
      q('[data-act="follow"]').setAttribute("aria-pressed", String(following));
      icons.label(q('[data-act="follow"]'), "eye", following ? "Seguindo" : "Seguir");
      icons.label(q('[data-act="sound"]'), prefs.get("sound") ? "sound" : "mute", prefs.get("sound") ? "Som ligado" : "Som");
    }
    function tune() {
      if (sound.on !== prefs.get("sound")) { sound.toggle(); sound.play("ding"); }
    }
    sound.volume(prefs.get("volume"));
    // o navegador só toca som depois de um gesto: religa no primeiro clique
    if (prefs.get("sound")) addEventListener("pointerdown", tune, { once: true });
    dockLabels();
    prefs.watch((key) => {
      if (key === "sound") tune();
      if (key === "volume") sound.volume(prefs.get("volume"));
      if (key === "follow" || key === "sound") dockLabels();
      if (key.startsWith("pet")) adopt();
    });
    let told = "";
    weather.watch((now) => {
      time = times.findIndex(([name]) => name === now.time);
      const changed = raining !== now.rain;
      raining = now.rain;
      icons.label(q('[data-act="time"]'), times[time][2], times[time][1]);
      icons.label(q('[data-act="rain"]'), raining ? "rain" : "clear", raining ? "Chovendo" : "Sem chuva");
      icons.label(q('[data-act="weather"]'), weather.icon, weather.label);
      stage.dataset.time = now.time;
      stage.toggleAttribute("data-rain", raining);
      if (!view || !town) return;
      paintScenery();
      play(show.time(ui, town, built, now.time));
      if (changed && raining) sound.play("thunder");
      if (now.note && now.note !== told) say(told = now.note);
    });

    stage.addEventListener("contextmenu", (event) => {
      // na gaveta, nos links e nos campos fica o menu do navegador
      if (event.target.closest(".drawer, a, input")) return;
      event.preventDefault();
      if (busy || !view) return;
      if (event.target.closest(".pet") && pet) return petMenu(event);
      if (view === "city") return cityMenu(event);
      if (view === "tower") return towerMenu(event);
      const agent = event.target.closest("[data-agent]");
      const member = agent && cast.get(agent.dataset.agent);
      if (member) return agentMenu(event, member);
      const prop = event.target.closest(".prop");
      const item = prop && built[room].items.find((entry) => entry.node === prop && entry.solid);
      if (item) return propMenu(event, item);
      floorMenu(event);
    });
    stage.addEventListener("click", (event) => {
      const target = event.target.closest("[data-act]");
      if (!target || !stage.contains(target) || hands.swallow || skipClick) return;
      // no prédio aberto, qualquer clique dentro de um andar entra nele
      if (view === "tower" && target.closest(".rooms")) return dive(built.findIndex((entry) => entry.node.contains(target)));
      actions[target.dataset.act]?.(target, event);
    });
    // clicar num móvel (que não tem ação própria) dá um tranco nele
    stage.addEventListener("click", (event) => {
      const node = event.target.closest(".prop");
      if (!node || hands.swallow || skipClick || view !== "room" || event.target.closest("[data-act]")) return;
      if (built[room].items.some((item) => item.node === node && item.solid)) actions.prop(node);
    });
    let skipClick = false;
    stage.addEventListener("pointerdown", (event) => {
      if (view !== "room" || busy || event.button !== 0) return;
      if (event.target.closest(".rooms")) {
        if (event.target.closest("[data-agent], .prop, .pet, [data-act=lift]")) return hands.down(built[room], event);
      } else if (event.target.closest("button, a, .drawer, .dock, .crumbs, .say")) return;
      grab = { x: event.clientX, angle: world.angle, turning: false };
    });
    addEventListener("pointermove", (event) => {
      if (!grab) return hands.move(event);
      const moved = event.clientX - grab.x;
      if (!grab.turning) {
        if (Math.abs(moved) < 10) return;
        grab.turning = true;
        spinStart();
        busy = true;
      }
      spinTo(grab.angle - moved * .006);
    });
    const release = () => {
      hands.up();
      const turned = grab?.turning;
      const held = grab;
      grab = null;
      if (!turned) return;
      skipClick = true;
      setTimeout(() => { skipClick = false; }, 60);
      // encaixa no quarto de volta mais perto
      const goal = Math.round(world.angle / QUARTER) * QUARTER;
      busy = false;
      spinEnd(goal === held.angle && Math.abs(world.angle - held.angle) > .35 ? goal + Math.sign(world.angle - held.angle) * QUARTER : goal);
    };
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
    let scrolled = 0, wait = 0;
    stage.addEventListener("wheel", (event) => {
      if (event.target.closest(".drawer")) return;
      event.preventDefault();
      if (performance.now() < wait || busy) { scrolled = 0; return; }
      scrolled += event.deltaY;
      if (Math.abs(scrolled) < 50) return;
      const up = scrolled < 0;
      scrolled = 0;
      wait = performance.now() + 700;
      if (view === "room") {
        const next = room + (up ? 1 : -1);
        if (next >= 0 && next < built.length) fly(next);
        else if (!up) toTower();
      } else if (view === "tower") {
        const busiest = built.findIndex((_, index) => [...cast.values()].some((member) => member.index === index));
        dive(up ? Math.max(0, busiest) : 0);
      } else if (view === "city" && space.chats.length > PAGE) { page += up ? -1 : 1; drawCity(true); }
    }, { passive: false });
    stage.addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.dataset?.act === "building") openBuilding(event.target.dataset.id); });

    return {
      get view() { return view; },
      get path() { return space?.path; },
      open(next) {
        space = next;
        page = 0;
        openKey = null;
        busy = false;
        host.hidden = false;
        fit();
        ui.town.style.display = "";
        gsap.set(ui.rooms, { display: "none" });
        gsap.set(ui.shelf, { display: "none" });
        setView("city");
        drawCity(true);
        say("Cada chat é um prédio. Clique num deles.");
      },
      // dados novos do radar
      update(next) {
        if (!view || !next) return;
        const before = JSON.stringify(shown.map((entry) => [entry.id, entry.meta]));
        space = next;
        if (openKey) {
          if (chatNow()) sync(); else { say("Este chat saiu do período escolhido."); openKey = null; stopAll(); setView("city"); ui.town.style.display = ""; gsap.set([ui.rooms, ui.shelf], { display: "none" }); drawCity(false); }
        } else if (!busy && JSON.stringify(entries().map((entry) => [entry.id, entry.meta])) !== before) {
          const known = new Set(shown.map((entry) => entry.id));
          drawCity(false);
          // prédio novo que saiu de outro: alguém atravessa a rua
          if (!reduced && view === "city") for (const entry of shown) {
            if (known.has(entry.id) || !entry.parent || !town.towers[entry.parent]) continue;
            say(`Fork novo: ${entry.short}.`);
            reactions.walker(ui.fx, town.towers[entry.parent].foot, town.towers[entry.id].foot);
          }
        }
      },
      notice(notice) {
        const key = notice.source + ":" + notice.id;
        if (view === "city" && town?.towers[key]) play(show.beam(town.towers[key]));
        if (key !== openKey || view !== "room") return;
        const member = cast.get(notice.agent) ?? cast.get("chat");
        if (!member || member.index !== room) return;
        if (notice.kind === "done") { play(show.confetti(built[room].air, life.point(member.actor, 70))); sound.play("pop"); }
        else if (notice.kind === "working" && notice.tool) { const timeline = gsap.timeline({ paused: true }); life.say(timeline, member.actor, "bolt", 0, .6); play(timeline); }
      },
      // um passo para trás; false quando já está na cidade e é hora de voltar ao mundo
      back() {
        if (busy) { queued = () => this.back(); return true; }
        if (q(".drawer").hasAttribute("data-open")) { actions.close(); return true; }
        if (view === "room") { toTower(); return true; }
        if (view === "tower") { toCity(); return true; }
        return false;
      },
      key(number) { if (view === "tower") dive(number); else fly(number); },
      rotate,
      close() {
        stopAll();
        cityLoop?.kill();
        view = null;
        openKey = null;
        host.hidden = true;
      },
    };
  }
  return { create };
})();

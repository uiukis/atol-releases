// A página de apresentação, igual no Atol e no Turno: o que muda de um para o outro vem de
// conteudo.js (window.PAGINA). Um palco de tela cheia, rolado por um relógio só:
// 0 a abertura (abertura.js); 1 o prédio no centro com a marca gigante atrás; 2 o passeio guiado
// pela barra de andares do app; 3 um dia de trabalho que corre de lado; 4 a sala de brincar;
// 5 o mundo numa janela que se deita (só no Atol); 6 blocos do que é seu; 7 o terraço.
window.Apresentacao = () => {
  const M = window.PAGINA, { gsap } = window;
  const show = window[M.globals.show], palco = window[M.globals.palco], icons = window[M.globals.icons];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FLOORS = M.andares, DAY = M.cenas, [l1, l2, hl] = M.titulo;
  // um botão da página: [destino, texto, principal, atributos a mais]
  const btn = ([href, text, main, more = ""]) => `<a class="v-btn${main ? " v-main" : ""}" href="${href}"${more}>${text}</a>`;
  // um link de texto: [destino, texto, atributos a mais]; o que vai para fora abre noutra aba
  const link = ([href, text, more = ""]) => `<a href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}${more}>${text}</a>`;
  M.antes?.();

  const site = document.createElement("main");
  site.id = "v2";
  site.innerHTML = `
    <div class="v-sky" aria-hidden="true"><div class="v-stars"></div></div>
    <div class="v-dusk" aria-hidden="true"></div>
    <div class="v-bar" aria-hidden="true"></div>
    <nav class="v-top" aria-label="Nesta página">
      <img src="${M.logo}" alt="${M.nome}" width="62" height="22">
      ${M.nav.map(([href, text]) => `<a href="${href}">${text}</a>`).join("")}${M.navExtra ?? ""}<a href="${M.acao[0]}" class="v-get">${M.acao[1]}</a>
    </nav>

    <section class="v-hero">
      <div class="v-hero-pin">
        <img class="v-giant" src="${M.logo}" alt="" aria-hidden="true">
        <div class="v-tower"><svg viewBox="190 0 1210 880" role="img" aria-label="O prédio do ${M.nome}, com gente em cada andar"></svg></div>
        <div class="v-hero-copy">
          <p class="v-kicker"><i></i>${M.kicker}</p>
          <h1 aria-label="${M.titulo.join(" ")}"><span class="v-line"><span>${l1}</span></span><span class="v-line"><span>${l2} <em class="v-hl">${hl}</em></span></span></h1>
          <p class="v-lead">${M.lead}</p>
          <div class="v-ctas">${M.ctas.map(btn).join("")}</div>
        </div>
        <div class="v-scroll-hint" aria-hidden="true"><b></b>role</div>
      </div>
    </section>

    <section class="v-tour" id="passeio" aria-label="Passeio pelo prédio" style="height:${FLOORS.length * 125}vh">
      <div class="v-tour-pin">
        <svg viewBox="190 0 1210 880" aria-hidden="true"></svg>
        <ol class="v-tour-caps">${FLOORS.map(() => "<li></li>").join("")}</ol>
        <div class="v-title-tour"><h2>${M.passeio[0]}</h2><p>${M.passeio[1]}</p></div>
        <div class="v-panel" role="group" aria-label="Andares">
          ${FLOORS.map(([n, name, , color], i) => `<button type="button" class="v-floor" data-i="${i}" aria-label="${name}" style="--c:${color}">${n}</button>`).join("")}
        </div>
        <div class="v-stop" aria-live="polite">
          <div class="v-mask"><span class="v-num">T</span></div>
          <div class="v-mask"><h3>${FLOORS[0][1]}</h3></div>
          <div class="v-mask"><p>${FLOORS[0][2]}</p></div>
        </div>
      </div>
    </section>

    <section class="v-day" id="dia" aria-label="Por dentro" style="height:${DAY.length * 104}vh">
      <div class="v-day-pin">
        <div class="v-day-head"><h2>${M.dia}</h2><span>01 / 0${DAY.length}</span></div>
        <div class="v-track">
          ${DAY.map(([cena, title, text, color], i) => `
            <article class="v-card" style="--c:${color}">
              <div class="v-card-text"><b>0${i + 1}</b><h3>${title}</h3><p>${text}</p>${cena === "conversa" ? `<div class="v-meter">Volume<b><i></i></b></div>` : ""}</div>
              <div class="v-card-stage" data-cena="${cena}"><svg viewBox="320 160 960 600" aria-hidden="true"></svg>
                ${cena === "pede" ? `<div class="v-ask" aria-hidden="true"><b>Claude Code quer rodar um comando</b><code>npm run build</code><span><i data-allow>Permitir</i><i>Negar</i></span></div>` : ""}
              </div>
            </article>`).join("")}
        </div>
        <div class="v-dots" aria-hidden="true">${DAY.map(() => "<i></i>").join("")}</div>
      </div>
    </section>

    <section class="v-try" id="experimente">
      <div class="v-try-head"><h2>${M.experimente.titulo}</h2><p>${M.experimente.texto}</p></div>
      <div class="s-tabs" id="s-tabs" role="tablist" aria-label="Salas de demonstração"></div>
      <div class="s-play">
        <div class="s-stage"><svg id="s-sala" viewBox="200 60 1180 780" aria-label="Sala de demonstração: clique no chão para andar"></svg><p id="s-doing" hidden></p></div>
        <aside>
          <h3>Usar</h3>
          <div id="s-uses"></div>
          <h3 class="s-people">Perto de você</h3>
          <ul id="s-near"></ul>
          <div class="s-reacts" id="s-reacts"></div>
          <button type="button" id="s-pet"></button>
          ${M.experimente.jogo ? `<button type="button" id="s-jogo"></button>` : ""}
        </aside>
      </div>
    </section>
    ${M.mundo ? `
    <section class="v-world" id="mundo">
      <div class="v-world-head"><h2>${M.mundo.titulo}</h2><p>${M.mundo.texto}</p></div>
      <div class="v-window">
        <div class="v-window-bar"><i></i><i></i><i></i><span>${M.nome} · demonstração</span></div>
        <iframe title="Demonstração interativa do mundo do ${M.nome}" data-src="${M.mundo.src}"></iframe>
      </div>
      <div class="v-ctas"><button type="button" class="v-btn v-main" data-demo="asking">Um agente pede permissão</button><button type="button" class="v-btn" data-demo="ship">Mandar alguém publicar</button></div>
    </section>` : ""}

    <section class="v-facts" id="${M.fatos.id || "fatos"}">
      <h2>${M.fatos.titulo}</h2>
      <ul class="v-bento">
        ${M.fatos.itens.map(([size, icon, color, title, text]) => `<li class="${size}" data-icon="${icon}" style="--c:${color}"><h3>${title}</h3><p>${text}</p></li>`).join("")}
      </ul>
    </section>

    <section class="v-end" id="${M.fim.id}">
      <svg viewBox="160 40 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>
      <div class="v-end-copy${M.fim.html ? " v-end-wide" : ""}">
        <h2>${M.fim.titulo}</h2>
        <p>${M.fim.texto}</p>
        ${M.fim.html ?? `<div class="v-ctas">${M.fim.botoes.map(([href, text, main], i) => btn([href, text, main, i ? "" : ' id="v-get"'])).join("")}</div>`}
        ${M.fim.comando ? `<small>${M.fim.nota}</small><div class="v-cmd"><code>${M.fim.comando}</code><button type="button" id="v-copy">Copiar</button></div>` : ""}
      </div>
    </section>
    ${M.vizinho ? `
    <section class="v-next" aria-label="Do mesmo time">
      <a class="v-next-card" href="${M.vizinho.href}" target="_blank" rel="noopener" style="--c:${M.vizinho.cor}">
        <span class="v-next-tag">Do mesmo time</span>
        <img src="${M.vizinho.logo}" alt="${M.vizinho.nome}" width="150" height="54">
        <p>${M.vizinho.texto}</p>
        <span class="v-next-go">${M.vizinho.botao}</span>
        <span class="v-next-stripe" aria-hidden="true">${M.vizinho.cores.map((c) => `<i style="background:${c}"></i>`).join("")}</span>
      </a>
    </section>` : ""}
    <footer class="v-foot">
      <div class="v-foot-stripe" aria-hidden="true">${FLOORS.map(([, , , color]) => `<i style="--c:${color}"></i>`).join("")}</div>
      <div class="v-foot-top">
        <div class="v-foot-brand">
          <img src="${M.logo}" alt="${M.nome}" width="124" height="44">
          <p>${M.rodape.slogan}</p>
          ${btn([M.acao[0], M.rodape.acao ?? M.acao[1], true])}
        </div>
        ${M.rodape.colunas.map(([title, items]) => `
        <nav class="v-foot-col" aria-label="${title}">
          <h3>${title}</h3>
          <ul>${items.map((item) => `<li>${typeof item === "string" ? item : link(item)}</li>`).join("")}</ul>
        </nav>`).join("")}
      </div>
      <div class="v-foot-bottom"><span>${M.rodape.direitos}</span><span>${M.rodape.nota}</span></div>
    </footer>`;
  document.body.append(site);
  const find = (s) => site.querySelector(s), all = (s) => [...site.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  // quanto já se rolou dentro de uma seção presa: 0 quando ela encosta no topo, 1 quando solta
  const progress = (node) => clamp((site.scrollTop - node.offsetTop) / Math.max(1, node.offsetHeight - site.clientHeight));
  const go = (top) => site.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  // "part" é quanto do elemento precisa aparecer
  const whenSeen = (node, change, part = .15) => new IntersectionObserver(([entry]) => change(entry.isIntersecting && entry.intersectionRatio >= part * .9), { root: site, threshold: [0, part] }).observe(node);
  for (const link of all('a[href^="#"]')) link.addEventListener("click", (e) => { e.preventDefault(); const to = link.getAttribute("href").length > 1 && find(link.getAttribute("href")); if (to) go(to.offsetTop); });
  find(".v-next-go")?.append(icons.svg("external", 18));
  for (const li of all(".v-bento li")) {
    li.prepend(icons.svg(li.dataset.icon, li.classList.contains("big") ? 64 : 34));
    li.addEventListener("pointermove", (e) => { const r = li.getBoundingClientRect(); li.style.setProperty("--mx", `${e.clientX - r.left}px`); li.style.setProperty("--my", `${e.clientY - r.top}px`); });
  }

  /* ---------- o céu ---------- */
  const stars = palco.ceu(find(".v-stars"), 120);
  if (!still) stars.forEach((star, i) => gsap.fromTo(star, { opacity: .12 }, { opacity: .9, duration: .8 + (i % 7) * .3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: (i % 13) * .17 }));

  /* ---------- 1. o prédio no centro ---------- */
  const hero = find(".v-hero"), tower = find(".v-tower"), giant = find(".v-giant"), copy = find(".v-hero-copy");
  const building = palco.predio(tower.querySelector("svg"), "topo");
  let heroOn = true, opening = false;
  const lines = all(".v-line > span");
  const entrance = gsap.timeline({ paused: true })
    .fromTo(find(".v-top"), { y: -80, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: "expo.out" }, .2)
    .fromTo(giant, { opacity: 0, scale: 1.25 }, { opacity: .14, scale: 1, duration: 2.2, ease: "expo.out" }, 0)
    .fromTo(find(".v-kicker"), { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: .7, ease: "expo.out" }, .55)
    .fromTo(lines, { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.1, ease: "expo.out", stagger: .12 }, .6)
    .fromTo([find(".v-lead"), find(".v-hero .v-ctas"), find(".v-scroll-hint")], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: "expo.out", stagger: .1 }, 1.05);
  gsap.set([tower, giant], { xPercent: -50, yPercent: -50 });
  // sem abertura: o prédio sobe e o texto entra
  function raise() {
    if (still) { building.intro().progress(1); entrance.progress(1); return; }
    entrance.progress(.001).progress(0).play();
    building.intro().eventCallback("onComplete", () => building.live.paused(false)).play();
  }
  // a abertura passa em toda visita, a mesma da composição HyperFrames: o prédio acorda
  function open() {
    if (still || location.hash || !window.Abertura) return raise();
    opening = true;
    entrance.progress(.001).progress(0);
    site.classList.add("v-opening");
    // o prédio do topo já fica montado e escondido; a abertura termina exatamente em cima dele
    building.intro().progress(1);
    gsap.set(tower, { visibility: "hidden" });
    const before = [...document.body.children];
    const tl = window.Abertura(document.body, { target: tower.querySelector("svg") });
    const added = [...document.body.children].filter((node) => !before.includes(node));
    const skip = document.body.appendChild(Object.assign(document.createElement("button"), { type: "button", className: "in-skip", textContent: "Pular" }));
    let entered = false, done = false;
    const enter = () => { if (!entered) { entered = true; entrance.play(); } };
    const finish = () => {
      if (done) return;
      done = true;
      tl.progress(1).pause();
      for (const node of added) node.remove();
      skip.remove();
      removeEventListener("keydown", escape);
      site.classList.remove("v-opening");
      gsap.set(tower, { visibility: "visible" });
      opening = false;
      enter();
    };
    const escape = (event) => { if (event.key === "Escape") finish(); };
    addEventListener("keydown", escape);
    skip.addEventListener("click", finish);
    // o texto entra enquanto a câmera se afasta do terraço
    tl.call(() => { skip.hidden = true; enter(); }, null, tl.handoff).eventCallback("onComplete", finish).play();
    window.abertura = tl;
  }
  open();
  // três profundidades seguem o mouse: céu, marca e prédio
  const depth = still ? null : [[find(".v-stars"), -14], [giant, 22], [tower.querySelector("svg"), 34]].map(([node, far]) => [gsap.quickTo(node, "x", { duration: 1.1, ease: "power3.out" }), gsap.quickTo(node, "y", { duration: 1.1, ease: "power3.out" }), far]);
  if (depth) site.addEventListener("pointermove", (e) => { if (opening) return; const dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5; for (const [x, y, far] of depth) { x(dx * far); y(dy * far * .6); } });

  /* ---------- 2. o passeio, com a barra de andares do app ---------- */
  const tour = find(".v-tour"), climb = palco.predio(tour.querySelector("svg"), "sobe");
  const journey = palco.passeio(climb, all(".v-tour-caps li"));
  journey.progress(1, true).progress(0, true);
  const { stops } = journey, top = stops.length - 1;
  const buttons = all(".v-floor"), stop = find(".v-stop"), tourTitle = find(".v-title-tour");
  let aim = 0, shown = -1;
  // a placa do andar troca como letreiro: sai por cima, entra por baixo
  function sign(index) {
    const floor = index - 1;
    if (floor === shown) return;
    const up = floor > shown;
    shown = floor;
    for (const b of buttons) b.classList.toggle("on", +b.dataset.i === floor);
    const [n, name, text, color] = FLOORS[Math.max(0, Math.min(FLOORS.length - 1, floor))];
    stop.style.setProperty("--c", color);
    const parts = [...stop.querySelectorAll(".v-mask > *")];
    gsap.timeline()
      .to(parts, { yPercent: up ? -110 : 110, duration: .28, ease: "power2.in", stagger: .04 })
      .call(() => { parts[0].textContent = n; parts[1].textContent = name; parts[2].textContent = text; })
      .set(stop, { opacity: floor < 0 || floor >= FLOORS.length ? 0 : 1 })
      .fromTo(parts, { yPercent: up ? 110 : -110 }, { yPercent: 0, duration: .6, ease: "expo.out", stagger: .06 });
  }
  gsap.set(stop, { opacity: 0 });
  // o balão do elevador ao lado de cada botão, como no app
  buttons.forEach((b) => {
    const [, name, text, color] = FLOORS[+b.dataset.i];
    if (window.AtolTip) window.AtolTip.hint(b, name, text, "right", color);
    else window.TurnoTip?.(b, name, text, "right");
  });
  buttons.forEach((b) => b.addEventListener("click", () => {
    const span = tour.offsetHeight - site.clientHeight;
    go(tour.offsetTop + ((+b.dataset.i + 1) / top) * span + 2);
  }));
  // a rolagem só escolhe a parada; a animação vai sozinha até ela e nunca fica no meio
  function follow(now, delta) {
    const where = progress(tour) * top;
    if (Math.abs(where - aim) > .6) aim = Math.round(where);
    const time = journey.time(), gap = stops[aim] - time;
    if (gap) {
      const speed = Math.min(4, 1.15 + Math.max(0, Math.abs(gap) - 2.6) * .8), step = (speed * Math.min(delta, 50)) / 1000;
      journey.time(Math.abs(gap) <= step ? stops[aim] : time + Math.sign(gap) * step);
    }
    climb.live.paused(journey.time() !== stops[aim]);
    tourTitle.style.opacity = clamp(1 - (journey.time() - stops[0]) / .9);
    sign(aim);
  }
  journey.time(stops[0]);
  // para os testes
  window.passeio = journey;

  /* ---------- 3. um dia de trabalho, correndo de lado ---------- */
  const day = find(".v-day"), track = find(".v-track"), cards = all(".v-card"), dots = all(".v-dots i"), counter = find(".v-day-head span");
  const scenes = cards.map((card) => {
    const stage = card.querySelector("[data-cena]"), svg = stage.querySelector("svg"), name = stage.dataset.cena;
    const scene = name === "pede" ? palco.pede(svg, stage.querySelector(".v-ask")) : name === "conversa" ? palco.conversa(svg, card.querySelector(".v-meter i")) : palco[name](svg);
    return { scene, built: false };
  });
  let active = -1;
  function slide() {
    const p = progress(day), width = track.scrollWidth - site.clientWidth;
    gsap.set(track, { x: -p * width });
    const middle = site.clientWidth / 2;
    let best = 0, bestGap = Infinity;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect(), gap = r.left + r.width / 2 - middle, far = clamp(Math.abs(gap) / site.clientWidth, 0, 1);
      // os cartões de fora ficam menores e inclinados, como fotos num varal
      gsap.set(card, { scale: 1 - far * .14, rotateY: gap / site.clientWidth * -10, opacity: 1 - far * .55, transformPerspective: 1200 });
      if (Math.abs(gap) < bestGap) { bestGap = Math.abs(gap); best = i; }
      dots[i].style.setProperty("--p", clamp(p * cards.length - i));
    });
    if (best !== active) {
      active = best;
      counter.textContent = `0${best + 1} / 0${cards.length}`;
      scenes.forEach((entry, i) => {
        if (i !== best) { entry.scene.paused(true); return; }
        if (entry.built) { entry.scene.paused(false); return; }
        entry.built = true;
        show.build(entry.scene.floor).eventCallback("onComplete", () => entry.scene.paused(active !== i)).play();
      });
    }
  }
  if (still) scenes.forEach(({ scene }) => scene.progress(.45));

  /* ---------- 4. a sala de brincar ---------- */
  window[M.globals.usar]({ find, whenSeen, still });

  /* ---------- 5. o mundo, numa janela que se deita ---------- */
  const win = find(".v-window");
  if (win) {
    const frame = win.querySelector("iframe");
    new IntersectionObserver(([seen], watch) => { if (seen.isIntersecting) { frame.src = frame.dataset.src; watch.disconnect(); } }, { root: site, rootMargin: "800px" }).observe(frame);
    for (const b of all("[data-demo]")) b.addEventListener("click", () => frame.contentWindow?.postMessage(b.dataset.demo, location.origin));
  }
  const tilt = () => {
    if (!win) return;
    const r = win.getBoundingClientRect(), p = clamp(1 - (r.top - site.clientHeight * .12) / (site.clientHeight * .8));
    gsap.set(win, { rotateX: (1 - p) * 34, scale: .82 + p * .18, y: (1 - p) * 60 });
  };

  /* ---------- 6 e o resto: entra uma vez ---------- */
  const reveal = (targets, from) => {
    gsap.set(targets, { opacity: 0, ...from });
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      gsap.to(entry.target, { opacity: 1, y: 0, x: 0, scale: 1, duration: 1, ease: "expo.out", delay: (targets.indexOf(entry.target) % 4) * .07 });
    }), { root: site, threshold: .2 });
    targets.forEach((t) => io.observe(t));
  };
  if (!still) {
    reveal([find(".v-try-head h2"), find(".v-try-head p"), find(".s-play"), find(".v-world-head h2"), find(".v-world-head p"), find(".v-facts h2"), ...all(".v-bento li")].filter(Boolean), { y: 60 });
    reveal([...find(".v-end-copy").children], { x: -40 });
    if (find(".v-next-card")) reveal([find(".v-next-card")], { y: 60, scale: .96 });
  }

  /* ---------- 7. o terraço ---------- */
  const end = find(".v-end"), roof = palco.bonecos(end.querySelector("svg"));
  let launching = null, roofBuilt = false;
  new IntersectionObserver(([seen]) => {
    if (seen.isIntersecting && !roofBuilt && !still) { roofBuilt = true; show.build(roof.floor).eventCallback("onComplete", () => roof.play()).play(); }
    else if (roofBuilt) roof.paused(!seen.isIntersecting);
  }, { root: site, threshold: .2 }).observe(end);
  if (still) roof.progress(.45);
  // baixar lança o foguete: a festa é dele saindo, não de confete
  find("#v-get")?.addEventListener("click", () => {
    if (!M.fim.comando || still || launching?.isActive()) return;
    launching = show.launch(roof.floor).play();
  });
  find("#v-copy")?.addEventListener("click", (e) => navigator.clipboard?.writeText(M.fim.comando).then(() => { e.target.textContent = "Copiado"; setTimeout(() => { e.target.textContent = "Copiar"; }, 1600); }));

  // o que é só desta marca: baixar, criar escritório, entrar com convite
  M.ligar?.({ site, find, all, still, go, whenSeen, gsap, icons, launch: () => show.launch(roof.floor).play() });

  /* ---------- um relógio só para tudo que depende da rolagem ---------- */
  const bar = find(".v-bar"), topBar = find(".v-top"), dusk = find(".v-dusk"), navLinks = all('.v-top a[href^="#"]:not(.v-get)');
  let touring = false;
  gsap.ticker.add((now, delta) => {
    const y = site.scrollTop, h = site.clientHeight;
    bar.style.scale = `${y / (site.scrollHeight - h)} 1`;
    topBar.classList.toggle("v-solid", y > 28);
    // o céu vai entardecendo até o terraço
    dusk.style.opacity = clamp((y - (site.scrollHeight - h * 4)) / (h * 3));
    // o topo: o prédio recua e sobe, a marca vai mais devagar, o texto vai embora
    const ph = progress(hero);
    heroOn = ph < .98 && y < hero.offsetTop + hero.offsetHeight;
    if (!still && !opening) {
      gsap.set(tower, { xPercent: -50, yPercent: -50 - ph * 30, scale: 1 - ph * .25 });
      gsap.set(giant, { xPercent: -50, yPercent: -50 - ph * 12 });
      gsap.set(copy, { y: -ph * 160, opacity: 1 - ph * 2.2 });
    }
    building.live.paused(!heroOn || opening);
    // o passeio só anda com ele na tela
    const inTour = y + h > tour.offsetTop && y < tour.offsetTop + tour.offsetHeight;
    if (inTour !== touring) { touring = inTour; climb.live.paused(!inTour); }
    if (inTour && !still) follow(now, delta);
    if (y + h > day.offsetTop && y < day.offsetTop + day.offsetHeight) slide();
    if (!still) tilt();
    for (const link of navLinks) { const node = find(link.getAttribute("href")); if (node) link.toggleAttribute("aria-current", y + h / 2 > node.offsetTop && y + h / 2 < node.offsetTop + node.offsetHeight); }
  });
};

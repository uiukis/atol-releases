// A página do Atol: abertura em toda visita, o prédio vivo, o passeio pela rolagem, uma sala
// para brincar, o mundo de verdade e as cenas do que o app faz.
(() => {
  const { gsap, AtolShow: show, AtolPalco: palco, AtolIcons: icons, AtolWebMotion: motion } = window;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // a lista, e não "latest": enquanto o Atol for beta, o "latest" do GitHub não enxerga a versão
  const RELEASE = "https://github.com/uiukis/atol-releases/releases";
  const COMMAND = "xattr -dr com.apple.quarantine /Applications/Atol.app";
  document.body.dataset.page = "site";

  const site = document.createElement("main");
  site.id = "site";
  site.innerHTML = `
    <div class="s-stars" aria-hidden="true"></div>
    <div class="s-progress" aria-hidden="true"></div>
    <header class="s-top">
      <div class="s-nav">
        <img src="marca/atol-nome.svg" alt="Atol" width="86" height="31">
        <nav class="s-links" aria-label="Nesta página"><button type="button" data-go="passeio">Passeio</button><button type="button" data-go="experimente">Experimentar</button><button type="button" data-go="mundo">O mundo</button></nav>
        <div class="s-side"><button type="button" data-go="baixar" class="s-enter">Baixar</button><button type="button" class="s-burger" aria-controls="s-menu" aria-expanded="false" aria-label="Abrir o menu"></button></div>
      </div>
      <nav id="s-menu" class="s-menu" aria-label="Menu" hidden><button type="button" data-go="passeio">Passeio</button><button type="button" data-go="experimente">Experimentar</button><button type="button" data-go="mundo">O mundo</button></nav>
    </header>

    <section class="s-hero">
      <div class="s-copy">
        <p class="s-kicker">Claude Code · Codex · Cursor</p>
        <h1 aria-label="Seus agentes viraram uma cidade."><span class="s-split">Seus agentes</span> <span class="s-split">viraram</span> <span class="s-hl">uma cidade.</span></h1>
        <p class="s-lead">Cada pasta é uma ilha e cada conversa é um prédio. Veja quem está escrevendo, quem está testando e quem parou esperando você.</p>
        <div class="s-ctas">
          <button type="button" data-go="baixar" class="s-main">Baixar para macOS</button>
          <button type="button" data-go="experimente">Experimentar agora</button>
          <button type="button" data-go="mundo">Mexer no mundo</button>
        </div>
        <p class="s-small">Observar é só ler. As conversas não saem do seu computador.</p>
        <button type="button" id="s-replay" class="s-replay">Ver a abertura de novo</button>
      </div>
      <div class="s-stage s-tower"><svg viewBox="190 0 1210 880" aria-label="Um prédio do Atol, com agentes em cada andar" role="img"></svg></div>
    </section>

    <section class="s-tour" id="passeio" aria-label="Passeio pelo prédio">
      <div class="s-pin">
        <svg viewBox="190 0 1210 880" aria-hidden="true"></svg>
        <div class="s-title"><h2>Role e suba o prédio</h2><p>O andar diz o que o agente está fazendo.</p></div>
        <ol class="s-captions">
          <li style="--c:#ffb27a"><b>T</b><h3>Recepção</h3><p>Parou para perguntar ou pedir permissão. É a sua vez.</p></li>
          <li style="--c:#86c8ff"><b>1</b><h3>Código</h3><p>Escrevendo e editando arquivos.</p></li>
          <li style="--c:#8ff0c4"><b>2</b><h3>Laboratório</h3><p>Conferindo: testes, navegador, simulador.</p></li>
          <li style="--c:#ff8fa3"><b>3</b><h3>Revisão</h3><p>Lendo: grep, diff, documentação e a web.</p></li>
          <li style="--c:#b7a6ff"><b>4</b><h3>Descanso</h3><p>Parado há um tempo, entre o café e o fliperama.</p></li>
          <li style="--c:#ffd36e"><b>5</b><h3>Terraço</h3><p>Entregando: git push e deploy, com foguete.</p></li>
        </ol>
      </div>
    </section>

    <section class="s-block" id="experimente">
      <h2>Experimente uma sala</h2>
      <p>Clique no chão para andar e nas coisas para usar. Chegue perto de um agente e ele conta o que está fazendo. Aqui é tudo de mentira.</p>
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
          <button type="button" id="s-jogo"></button>
        </aside>
      </div>
    </section>

    <section class="s-block" id="mundo">
      <h2>Isto não é um vídeo</h2>
      <p>É o mundo do Atol rodando aqui, com conversas inventadas. Arraste, aproxime com a roda, gire com Q e E, entre numa ilha e num prédio.</p>
      <div class="s-window">
        <div class="s-bar"><i></i><i></i><i></i><span>Atol · demonstração</span></div>
        <iframe id="s-demo" title="Demonstração interativa do mundo do Atol" data-src="demo/index.html"></iframe>
      </div>
      <div class="s-ctas s-center">
        <button type="button" data-demo="asking" class="s-main">Um agente pede permissão</button>
        <button type="button" data-demo="ship">Mandar alguém publicar</button>
        <a class="s-link" href="demo/index.html">Abrir em tela cheia</a>
      </div>
    </section>

    <section class="s-rows" id="por-dentro">
      <article>
        <div class="s-text"><h2>Ninguém fica<br>esperando calado</h2><p>Quando um agente pede permissão ou faz uma pergunta, o prédio dele chama você, o Mac avisa e a barra de menu conta quantos estão parados.</p></div>
        <div class="s-stage" data-cena="pede"><svg viewBox="320 160 960 600" aria-hidden="true"></svg>
          <div class="s-ask" aria-hidden="true"><b>Claude Code quer rodar um comando</b><code>npm run build</code><span><i data-allow>Permitir</i><i>Negar</i></span></div></div>
      </article>
      <article>
        <div class="s-text"><h2>Escreveu,<br>apareceu</h2><p>O Atol lê o que as ferramentas já gravam. Quem edita um arquivo senta no computador; quem roda os testes desce para o laboratório.</p></div>
        <div class="s-stage" data-cena="mesa"><svg viewBox="320 160 960 600" aria-hidden="true"></svg></div>
      </article>
      <article>
        <div class="s-text"><h2>Subagentes chegam<br>de elevador</h2><p>Cada ajudante que o chat chama entra pelo elevador, vai para o andar do trabalho dele e vai embora quando termina.</p></div>
        <div class="s-stage" data-cena="subagentes"><svg viewBox="320 160 960 600" aria-hidden="true"></svg></div>
      </article>
      <article>
        <div class="s-text"><h2>Tudo no cenário<br>responde</h2><p>Café, rádio, pingue-pongue em dupla e um fliperama que dá para jogar. Jogue os móveis, chacoalhe a sala, apague as luzes e depois arrume.</p></div>
        <div class="s-stage" data-cena="objetos"><svg viewBox="320 160 960 600" aria-hidden="true"></svg></div>
      </article>
      <article>
        <div class="s-text"><h2>Do seu jeito</h2><p>Pele, cabelo, boné, óculos, fone e roupa. Segure um boneco pela cabeça, balance e solte: a turma ajuda quem caiu, ou ri.</p></div>
        <div class="s-stage" data-cena="bonecos"><svg viewBox="320 160 960 600" aria-hidden="true"></svg></div>
      </article>
    </section>

    <section class="s-block s-facts">
      <h2>O que é seu fica com você</h2>
      <ul>
        <li data-icon="eye" style="--c:#ffb27a"><h3>Observar é só ler</h3><p>Sem conta e sem configuração: o Atol lê os arquivos que as ferramentas já gravam.</p></li>
        <li data-icon="lock" style="--c:#86c8ff"><h3>Sem nuvem</h3><p>Conversas e títulos não são enviados. Para fora saem a busca de atualização e, se você ligar, clima e pull requests.</p></li>
        <li data-icon="check" style="--c:#8ff0c4"><h3>Nada às escondidas</h3><p>Instalar avisos ou criar um agente mostra antes o que vai mudar e espera o seu clique.</p></li>
        <li data-icon="rocket" style="--c:#ffd36e"><h3>Novo agente</h3><p>Cria um worktree e abre o Claude Code ou o Codex. O agente conta o que faz e pergunta numa janelinha.</p></li>
        <li data-icon="note" style="--c:#ff8fa3"><h3>Pull requests</h3><p>CI, revisão e conflitos na placa do prédio, lidos pelo seu gh. Só se você ligar.</p></li>
        <li data-icon="heart" style="--c:#b7a6ff"><h3>Um bichinho</h3><p>Passeia, cochila, caça borboleta e corre feito maluco. Aceita carinho.</p></li>
      </ul>
    </section>

    <section class="s-block s-enter" id="baixar">
      <h2>Leve o Atol</h2>
      <div class="s-doors">
        <div class="s-door" style="--c:#ffb27a">
          <h3>macOS</h3>
          <p>App nativo, no Dock e na barra de menu. Apple Silicon e Intel, macOS 14 ou mais novo.</p>
          <a class="s-button s-main" id="s-get" href="${RELEASE}">Baixar o .dmg</a>
          <label>Beta sem notarização da Apple: arraste para Aplicativos e, só na primeira vez, rode no Terminal<span><input id="s-command" readonly value="${COMMAND}"><button type="button" data-copy="s-command">Copiar</button></span></label>
        </div>
        <div class="s-door" style="--c:#86c8ff">
          <h3>Windows</h3>
          <p>Primeira versão: ícone na bandeja, avisos e o mundo numa janela.</p>
          <p class="s-soon">Em breve</p>
          <p>Já compila e passa nos testes; falta publicar.</p>
        </div>
        <div class="s-door" style="--c:#8ff0c4">
          <h3>No navegador</h3>
          <p>A demonstração roda em qualquer máquina, sem instalar nada, com conversas inventadas.</p>
          <a class="s-button" href="demo/index.html">Abrir o mundo</a>
        </div>
      </div>
    </section>

    <footer class="s-foot"><img src="icone.svg" alt="" width="28" height="28"><p>atol · o mundo dos seus agentes. Claude Code, Codex e Cursor são marcas dos seus donos; o Atol não é ligado a nenhum deles.</p></footer>`;
  document.body.append(site);
  const find = (selector) => site.querySelector(selector);
  const all = (selector) => Array.from(site.querySelectorAll(selector));

  /* ---------- botões ---------- */
  for (const button of all("[data-go]")) button.addEventListener("click", () => document.getElementById(button.dataset.go).scrollIntoView({ behavior: still ? "auto" : "smooth" }));
  if (!still) for (const button of all("button, .s-button")) {
    button.addEventListener("pointerenter", () => motion.lift(button).play());
    button.addEventListener("click", () => motion.pop(button).play());
  }
  for (const card of all(".s-facts li")) card.prepend(icons.svg(card.dataset.icon, 30));
  // o balão do elevador também aqui
  const hint = (selector, name, detail, color, side = "bottom") => { const button = find(selector); if (button) window.AtolTip.hint(button, name, detail, side, color); };
  hint('[data-go="passeio"]', "Passeio", "role e suba o prédio", "#86c8ff");
  hint('[data-go="experimente"]', "Experimentar", "uma sala para mexer", "#8ff0c4");
  hint('[data-go="mundo"]', "O mundo", "o app rodando aqui", "#b7a6ff");
  hint('.s-top [data-go="baixar"]', "Baixar", "para macOS", "#ffb27a");
  hint("#s-replay", "A abertura", "passa de novo", "#ffd36e", "top");

  // a abertura passa em toda visita; aqui dá para ver outra vez
  const replay = find("#s-replay");
  replay.hidden = still;
  replay.addEventListener("click", () => { site.scrollTo({ top: 0, behavior: "auto" }); location.reload(); });

  /* ---------- baixar ---------- */
  function confetti(box) {
    for (let i = 0; i < 70; i++) {
      const bit = box.appendChild(Object.assign(document.createElement("i"), { className: "s-bit" }));
      bit.style.background = ["#ffb27a", "#8ff0c4", "#86c8ff", "#ffd36e", "#ff8fa3"][i % 5];
      const angle = -Math.PI * (.1 + (i % 17) / 21), far = 90 + (i % 7) * 38;
      gsap.timeline({ onComplete: () => bit.remove() })
        .fromTo(bit, { x: 0, y: 0, rotation: 0, opacity: 1 }, { x: Math.cos(angle) * far, y: Math.sin(angle) * far, rotation: 220, duration: .6, ease: "power3.out" })
        .to(bit, { y: "+=180", rotation: 480, opacity: 0, duration: .9, ease: "power2.in" });
    }
  }
  find("#s-get").addEventListener("click", (event) => { if (!still) confetti(event.currentTarget.closest(".s-door")); });
  for (const button of all("[data-copy]")) button.addEventListener("click", () => navigator.clipboard?.writeText(find("#" + button.dataset.copy).value).then(
    () => { button.textContent = "Copiado!"; if (!still) confetti(button.closest(".s-door")); setTimeout(() => { button.textContent = "Copiar"; }, 1800); },
    () => find("#" + button.dataset.copy).select(),
  ));

  /* ---------- o que só anda quando aparece ---------- */
  // "part" é quanto do elemento precisa aparecer
  const whenSeen = (node, change, part = .15) => new IntersectionObserver(([entry]) => change(entry.isIntersecting && entry.intersectionRatio >= part * .9), { root: site, threshold: [0, part] }).observe(node);
  const run = (timelines, on) => { for (const timeline of timelines) timeline.paused(!on || still); };

  /* ---------- o céu ---------- */
  const stars = palco.ceu(find(".s-stars"), 90);
  const twinkle = gsap.timeline({ paused: true });
  stars.forEach((star, i) => twinkle.fromTo(star, { opacity: .15 }, { opacity: .9, duration: .8 + (i % 7) * .25, yoyo: true, repeat: -1, ease: "sine.inOut" }, (i % 13) * .17));
  if (!still) twinkle.play();

  /* ---------- o prédio do topo ---------- */
  const tower = find(".s-tower");
  const building = palco.predio(tower.querySelector("svg"), "topo");
  let ready = false, heroSeen = true, visit = null;
  // cada volta é montada na hora, a partir de onde o prédio está
  // enquanto um andar voa, a vida dele para: quem manda no boneco é a atuação
  const tour = () => {
    visit = building.visita().eventCallback("onComplete", tour).paused(!heroSeen);
    visit.eventCallback("onUpdate", () => building.live.paused(!heroSeen || palco.flying(visit, visit.time())));
  };
  function land() {
    if (ready) return;
    ready = true;
    building.live.paused(!heroSeen);
    tour();
  }
  // as letras do título, uma a uma
  const letters = all(".s-split").flatMap((word) => {
    const parts = word.textContent.split(" ").map((text) => {
      const box = Object.assign(document.createElement("span"), { className: "s-word" });
      box.append(...Array.from(text, (char) => Object.assign(document.createElement("i"), { textContent: char })));
      return box;
    });
    word.replaceChildren(...parts.flatMap((part, i) => (i ? [" ", part] : [part])));
    return parts.flatMap((part) => [...part.children]);
  });
  const entrance = gsap.timeline({ paused: true });
  if (!still) {
    entrance.fromTo(find(".s-top"), { yPercent: -110 }, { yPercent: 0, duration: .6, ease: "back.out(1.5)" }, 0)
      .fromTo(find(".s-kicker"), { x: -50, opacity: 0 }, { x: 0, opacity: 1, duration: .5, ease: "back.out(2)" }, .05)
      .fromTo(letters, { y: 70, rotationX: -100, opacity: 0 }, { y: 0, rotationX: 0, opacity: 1, duration: .65, ease: "back.out(2.2)", stagger: .028 }, .1)
      .fromTo(find(".s-hl"), { scale: 0, rotation: -14, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .9, ease: "elastic.out(1, .45)" }, .62)
      .fromTo([find(".s-lead"), find(".s-hero .s-ctas"), find(".s-small"), find(".s-replay")], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: "back.out(1.8)", stagger: .1 }, .65);
    // mostra o estado inicial já agora, para nada piscar antes de entrar
    entrance.progress(.001).progress(0);
  }
  whenSeen(tower, (on) => {
    heroSeen = on;
    if (!ready || still) return;
    building.live.paused(!on);
    visit?.paused(!on);
  });
  // o prédio acompanha o mouse
  if (!still) {
    const svg = tower.querySelector("svg");
    const moveX = gsap.quickTo(svg, "x", { duration: .8, ease: "power3.out" }), moveY = gsap.quickTo(svg, "y", { duration: .8, ease: "power3.out" });
    const deep = gsap.quickTo(find(".s-stars"), "x", { duration: 1.4, ease: "power3.out" });
    site.addEventListener("pointermove", (event) => {
      const dx = event.clientX / innerWidth - .5, dy = event.clientY / innerHeight - .5;
      moveX(dx * 26);
      moveY(dy * 18);
      deep(dx * -22);
    });
  }

  /* ---------- o passeio, conduzido pela rolagem ---------- */
  const section = find(".s-tour");
  const climb = palco.predio(section.querySelector("svg"), "sobe");
  const captions = all(".s-captions li");
  const journey = palco.passeio(climb, captions);
  // percorre uma vez para cada trecho saber de onde parte, qualquer que seja o salto da rolagem
  journey.progress(1, true).progress(0, true);
  let touring = false;
  // a rolagem só escolhe a parada; a animação vai sozinha até ela e nunca fica no meio.
  // Rolar de novo no caminho muda o destino sem travar: se ficou muito para trás, ela corre.
  const { stops } = journey, top = stops.length - 1;
  let aim = 0;
  function follow(now, delta) {
    const span = section.offsetHeight - site.clientHeight, past = site.scrollTop - section.offsetTop;
    const where = Math.max(0, Math.min(1, past / span)) * top;
    // uma folga na divisa, para um tremor da rolagem não ficar indo e voltando
    if (Math.abs(where - aim) > .6) aim = Math.round(where);
    const time = journey.time(), gap = stops[aim] - time;
    if (gap) {
      const speed = Math.min(4, 1.15 + Math.max(0, Math.abs(gap) - 2.6) * .8);
      const step = (speed * Math.min(delta, 50)) / 1000;
      journey.time(Math.abs(gap) <= step ? stops[aim] : time + Math.sign(gap) * step);
    }
    // no caminho entre duas paradas quem manda nos bonecos é o voo; parados, a vida volta
    climb.live.paused(journey.time() !== stops[aim]);
    find(".s-title").style.opacity = Math.max(0, Math.min(1, 1 - (journey.time() - stops[0]) / .9));
  }
  if (still) {
    section.classList.add("s-still");
    journey.time(stops[0]);
  } else {
    journey.time(stops[0]);
    whenSeen(section, (on) => {
      if (on === touring) return;
      touring = on;
      climb.live.paused(!on);
      if (on) gsap.ticker.add(follow); else gsap.ticker.remove(follow);
    }, .001);
  }
  const bar = find(".s-progress"), header = find(".s-top"), burger = find(".s-burger"), menu = find("#s-menu");
  // no topo a barra é solta; rolando, vira uma cápsula flutuante
  const menuOpen = (open) => {
    menu.hidden = !open;
    header.classList.toggle("s-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fechar o menu" : "Abrir o menu");
    burger.replaceChildren(icons.svg(open ? "close" : "menu", 20));
  };
  menuOpen(false);
  burger.addEventListener("click", () => menuOpen(menu.hidden));
  site.addEventListener("click", (event) => { if (!menu.hidden && (event.target.closest("#s-menu button") || !event.target.closest(".s-top"))) menuOpen(false); });
  addEventListener("keydown", (event) => { if (event.key === "Escape" && !menu.hidden) { menuOpen(false); burger.focus(); } });
  const moved = () => {
    header.classList.toggle("s-float", site.scrollTop > 28);
    bar.style.scale = `${site.scrollTop / (site.scrollHeight - site.clientHeight)} 1`;
  };
  site.addEventListener("scroll", moved, { passive: true });
  moved();

  /* ---------- as cenas ---------- */
  for (const stage of all("[data-cena]")) {
    const article = stage.closest("article"), text = article.querySelector(".s-text").children;
    const svg = stage.querySelector("svg"), name = stage.dataset.cena;
    const scene = name === "pede" ? palco.pede(svg, stage.querySelector(".s-ask")) : palco[name](svg);
    if (still) { scene.progress(.45); continue; }
    // a primeira vez a sala se monta na sua frente, e só então a cena começa
    const even = [...article.parentNode.children].indexOf(article) % 2;
    const arrive = gsap.timeline({ paused: true, onComplete: () => { built = true; scene.paused(!shown); } })
      .fromTo(stage, { scale: .7, rotation: even ? -5 : 5, y: 90, opacity: 0 }, { scale: 1, rotation: 0, y: 0, opacity: 1, duration: .9, ease: "back.out(1.5)" }, 0)
      .fromTo(text, { x: even ? 60 : -60, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: "back.out(1.8)", stagger: .1 }, .1)
      .add(show.build(scene.floor).paused(false), .15);
    gsap.set([stage, ...text], { opacity: 0 });
    let shown = false, built = false;
    whenSeen(article, (on) => {
      shown = on;
      if (built) scene.paused(!on);
      else if (on) arrive.play();
    }, .25);
  }
  for (const block of all(".s-block")) {
    if (still) continue;
    const items = block.querySelectorAll(":scope > h2, :scope > p, :scope > .s-ctas, .s-facts li, .s-door, .s-tabs, .s-play, .s-window");
    const targets = block.classList.contains("s-facts") ? block.querySelectorAll(":scope > h2, li") : items;
    gsap.set(targets, { opacity: 0 });
    let shown = false;
    whenSeen(block, (on) => {
      if (!on || shown) return;
      shown = true;
      gsap.fromTo(targets, { y: 70, scale: .9, rotationX: -25, opacity: 0 }, { y: 0, scale: 1, rotationX: 0, opacity: 1, duration: .75, ease: "back.out(1.7)", stagger: .09, clearProps: "transform,opacity" });
    }, .08);
  }

  /* ---------- a sala de brincar ---------- */
  window.AtolUsar({ find, whenSeen, still });
  // o fliperama do app, aqui mesmo
  const arcade = window.AtolJogo({ sound: window.AtolSound }), play = find("#s-jogo");
  icons.label(play, "pad", "Jogar Caça-bugs");
  play.addEventListener("click", () => arcade.open());
  window.AtolTip.hint(play, "Caça-bugs", "o fliperama do app", "top", "#b7a6ff");

  /* ---------- o mundo de verdade ---------- */
  // só carrega quando chega perto
  const demo = find("#s-demo");
  new IntersectionObserver(([seen], watch) => { if (seen.isIntersecting) { demo.src = demo.dataset.src; watch.disconnect(); } }, { root: site, rootMargin: "600px" }).observe(demo);
  for (const button of all("[data-demo]")) button.addEventListener("click", () => demo.contentWindow?.postMessage(button.dataset.demo, location.origin));

  /* ---------- a abertura, em toda visita ---------- */
  // sem abertura: o prédio sobe e o texto entra
  function raise() {
    if (still) { building.intro().progress(1); return; }
    entrance.play();
    building.intro().eventCallback("onComplete", land).play();
  }
  async function open() {
    if (still || site.scrollTop > 40 || location.hash) return raise();
    const cover = document.createElement("div");
    cover.id = "abertura";
    site.append(cover);
    // enquanto a marca carrega, nada da página aparece pela metade
    site.classList.add("s-loading");
    try {
      const name = await fetch("marca/atol-nome.svg").then((reply) => (reply.ok ? reply.text() : Promise.reject(new Error("marca"))));
      site.classList.add("s-opening");
      entrance.progress(.001).progress(0);
      // onde o prédio está na página, para levá-lo ao centro da tela e depois devolver
      const box = tower.getBoundingClientRect(), view = [site.clientWidth, site.clientHeight];
      const fit = Math.min(view[0] / box.width, view[1] / box.height) * .98;
      const from = { x: view[0] / 2 - (box.left + box.width / 2), y: view[1] / 2 - (box.top + box.height / 2), scale: fit };
      const mark = find(".s-top img").getBoundingClientRect(), wide = Math.min(460, view[0] * .74);
      const to = { x: mark.left + mark.width / 2 - view[0] / 2, y: mark.top + mark.height / 2 - (view[1] / 2 - 24), scale: mark.width / wide };
      const tl = palco.abertura(cover, { building, stage: tower, name, from, to });
      const skip = cover.appendChild(Object.assign(document.createElement("button"), { type: "button", className: "ab-skip", textContent: "Pular" }));
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        // leva a abertura ao último quadro antes de tirar a capa, para o prédio ficar no lugar
        tl.progress(1).pause();
        gsap.set(tower, { clearProps: "all" });
        site.classList.remove("s-opening");
        cover.remove();
        removeEventListener("keydown", escape);
        entrance.play();
        land();
      };
      const escape = (event) => { if (event.key === "Escape") finish(); };
      addEventListener("keydown", escape);
      skip.addEventListener("click", finish);
      tl.call(() => { skip.hidden = true; cover.style.pointerEvents = "none"; entrance.play(); }, null, 5.75).eventCallback("onComplete", finish).play();
      tl.progress(.001);
      site.classList.remove("s-loading");
      window.atolAbertura = tl;
    } catch (error) {
      console.warn("abertura", error);
      site.classList.remove("s-opening", "s-loading");
      cover.remove();
      raise();
    }
  }
  open();
})();

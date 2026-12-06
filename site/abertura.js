// A abertura, igual no Atol e no Turno: o prédio acorda. Começa no escuro, com a câmera colada
// na recepção e todo mundo cochilando; a luz acende, quem dormia acorda num pulo e a câmera
// sobe, acendendo cada andar quando chega. No terraço ela se afasta e o prédio inteiro, aceso,
// para exatamente onde está o prédio do topo da página. Uns 4 s, sem relógio e sem sorteio,
// para a página e a composição HyperFrames tocarem a mesma coisa.
//   Abertura(host, { target, keep })  ->  timeline pausada, com "handoff" (quando o texto entra)
// "target" é o svg do prédio do topo; "keep" deixa o último quadro na tela (para o vídeo).
window.Abertura = (host, { target, keep } = {}) => {
  const M = window.PAGINA, gsap = window.gsap, palco = window[M.globals.palco], show = window[M.globals.show], life = window[M.globals.life];

  /* ---------- um prédio novo numa tela cheia por cima da página ---------- */
  const box = host.appendChild(Object.assign(document.createElement("div"), { className: "in-stage" }));
  const svg = box.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  const building = palco.predio(svg, "abre"), floors = building.floors;
  building.intro().progress(1);
  // a câmera termina onde o prédio do topo está na tela
  const W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight, m = target.getScreenCTM();
  const end = { x: -m.e / m.a, y: -m.f / m.d, w: W / m.a, h: H / m.d };
  const cam = { ...end };
  const paint = () => svg.setAttribute("viewBox", `${cam.x} ${cam.y} ${cam.w} ${cam.h}`);
  paint();
  // olhar para um andar de perto, sem mudar a proporção da tela
  const zoom = 2.6, at = (i) => { const p = show.slot(i); return { x: p.x - end.w / zoom / 2, y: p.y - 35 - end.h / zoom / 2, w: end.w / zoom, h: end.h / zoom }; };
  const crew = building.crew.map(({ actor, floor }) => ({ actor, floor: floors.indexOf(floor) }));

  const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out", immediateRender: false } });
  tl.fromTo(box, { opacity: 0 }, { opacity: 1, duration: .15, immediateRender: true }, 0)
    .fromTo(cam, at(0), { ...at(0), duration: .01, onUpdate: paint, immediateRender: true }, 0);
  // no escuro, todo mundo cochilando: sentado no chão, olhos fechados, cabeça caída
  for (const floor of floors) tl.set(floor.night, { attr: { opacity: .9 } }, 0);
  for (const { actor } of crew) tl.set(actor, { sit: 1, eyes: 0, back: 0, mood: 4, head: 9, nod: 6, moving: 0 }, 0);
  // a luz pisca uma vez antes de firmar, como lâmpada fria, e quem estava ali acorda num pulo
  const light = (i, when) => {
    const floor = floors[i];
    tl.to(floor.night, { attr: { opacity: .35 }, duration: .05 }, when)
      .to(floor.night, { attr: { opacity: .75 }, duration: .05 }, when + .06)
      .to(floor.night, { attr: { opacity: 0 }, duration: .16 }, when + .12)
      .fromTo(floor.node.querySelectorAll(".halo"), { attr: { opacity: 0 } }, { attr: { opacity: .85 }, duration: .3 }, when + .12);
    crew.filter((entry) => entry.floor === i).forEach(({ actor }, k) => {
      const wake = when + .14 + k * .05;
      tl.set(actor, { eyes: 1, head: 0, nod: 0, sit: 0, mood: 2, armL: 150, armR: -150 }, wake);
      life.say(tl, actor, "alert", wake, .45);
      life.jump(tl, actor, 30, wake);
      tl.set(actor, { armL: 0, armR: 0, mood: 0 }, wake + .65);
    });
  };
  light(0, .3);
  // o passo entre andares cresce quando o prédio é mais baixo, para durar o mesmo nas duas marcas
  const step = Math.min(.5, 2 / (floors.length - 1));
  let t = .85;
  for (let i = 1; i < floors.length; i++) {
    // cada andar é um degrau curto: arranca, chega, freia e acende
    tl.to(cam, { ...at(i), duration: step * .85, ease: "power3.inOut", onUpdate: paint }, t);
    light(i, t + step * .6);
    t += step;
  }
  // no terraço a câmera se afasta e o prédio vai para o lugar dele na página
  tl.to(cam, { ...end, duration: 1, ease: "expo.inOut", onUpdate: paint }, t + .15);
  tl.handoff = t + .4;
  if (!keep) tl.set(box, { opacity: 0 }, t + 1.15);
  return tl;
};

// Animações novas do site do Atol, no padrão HyperFrames: timelines pausadas, sem relógio
// nem sorteio. A prévia toca estas mesmas funções e o index.html as filma.
window.AtolWebMotion = (() => {
  const line = () => window.gsap.timeline({ paused: true, defaults: { immediateRender: false } });

  const balloon = (node, hold = 4) => line()
    .fromTo(node, { opacity: 0, scale: .4, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, duration: .28, ease: "back.out(2.2)" }, 0)
    .to(node, { opacity: 0, y: -8, duration: .25, ease: "power2.in" }, .28 + hold);

  const reaction = (node) => line()
    .fromTo(node, { opacity: 0, y: 12, scale: .4, transformOrigin: "50% 50%" }, { opacity: 1, y: -8, scale: 1.2, duration: .3, ease: "back.out(2.6)" }, 0)
    .to(node, { y: -56, scale: 1, duration: 1.1, ease: "power1.out" }, .3)
    .to(node, { opacity: 0, duration: .35 }, 1.05);

  const ring = (node) => line()
    .fromTo(node, { opacity: .35 }, { opacity: .9, duration: .8, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0);

  const voice = (bars) => line()
    .fromTo(bars, { scaleY: .25, transformOrigin: "50% 100%" }, { scaleY: 1, duration: .28, ease: "sine.inOut", yoyo: true, repeat: 5, stagger: .09 }, 0);

  const rise = (node) => line()
    .fromTo(node, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, ease: "power3.out" }, 0);

  /* ---------- nos bonecos (usam as animações de sala) ---------- */
  const life = () => window.AtolLife;
  const rest = (tl, actor, at) => tl.set(actor, { armL: 0, armR: 0, head: 0, nod: 0, mood: 0, hop: 0, squash: 0 }, at);
  // cada reação tem o seu gesto
  const gestures = {
    wave(tl, actor) {
      tl.set(actor, { back: 0, mood: 1 }, 0).to(actor, { armR: -160, duration: .18 }, 0)
        .to(actor, { armR: -115, duration: .14, yoyo: true, repeat: 7 }, .18).to(actor, { head: 8, duration: .3, yoyo: true, repeat: 1 }, .2);
      life().say(tl, actor, "wave", 0, 1.1);
      rest(tl, actor, 1.6);
    },
    heart(tl, actor) {
      tl.set(actor, { back: 0, mood: 1 }, 0).to(actor, { armL: 60, armR: -60, duration: .2 }, 0);
      life().say(tl, actor, "heart", 0, 1);
      life().jump(tl, actor, 14, .1);
      life().particles(actor, tl, .15, actor.gx, actor.gy, 90, ["heart", "heart", "heart", "heart"], "#ff6f91", 70);
      rest(tl, actor, 1.7);
    },
    party(tl, actor) {
      tl.set(actor, { back: 0, mood: 2 }, 0).set(actor, { armL: 160, armR: -160 }, 0);
      life().say(tl, actor, "party", 0, 1.2);
      life().jump(tl, actor, 28, 0);
      life().jump(tl, actor, 22, .72);
      life().particles(actor, tl, .1, actor.gx, actor.gy, 110, ["party", "star", "spark", "party", "star", "spark"], "#ffd36e", 60);
      rest(tl, actor, 1.8);
    },
    coffee(tl, actor) {
      tl.set(actor, { back: 0, mood: 1 }, 0).to(actor, { armR: -80, duration: .2 }, 0).set(actor.holding.cup, { attr: { opacity: 1 } }, .2);
      for (let sip = 0; sip < 2; sip++) tl.to(actor, { armR: -125, head: -8, duration: .26 }, .35 + sip * .8).to(actor, { armR: -50, head: 0, duration: .26 }, .8 + sip * .8);
      life().say(tl, actor, "coffee", .2, 1.2);
      tl.set(actor.holding.cup, { attr: { opacity: 0 } }, 2);
      rest(tl, actor, 2);
    },
  };
  const gesture = (actor, name) => { const tl = line(); gestures[name]?.(tl, actor); return tl; };
  // falando: a boca abre e fecha e a mão acompanha
  const talk = (actor, seconds = 1.6) => {
    const tl = line();
    for (let at = 0; at < seconds; at += .3) tl.set(actor, { mood: 2 }, at).set(actor, { mood: 1 }, at + .15);
    tl.to(actor, { armR: -55, duration: .25, yoyo: true, repeat: 3 }, 0).set(actor, { mood: 0, armR: 0 }, seconds);
    return tl;
  };
  // sentado sem fazer nada: fica parado, olha em volta, pega o celular, toma café, lê, se espreguiça
  const seated = (actor, turn = 0) => {
    const tl = line(), kind = turn % 6;
    const hold = (name, on, at) => tl.set(actor.holding[name], { attr: { opacity: on ? 1 : 0 } }, at);
    if (kind === 0) {
      // celular: abaixa a cabeça e rola o dedo
      hold("phone", true, .1);
      tl.to(actor, { armR: -80, nod: 4, head: 4, duration: .35 }, .1)
        .to(actor, { armR: -66, duration: .3, yoyo: true, repeat: 7, ease: "sine.inOut" }, .5);
      life().say(tl, actor, "laptop", 1.6, .7);
      tl.to(actor, { armR: 0, nod: 0, head: 0, duration: .3 }, 3.6);
      hold("phone", false, 3.7);
      rest(tl, actor, 4);
    } else if (kind === 1) {
      // fica parado, só respirando e olhando
      tl.to(actor, { head: -8, duration: .6 }, .4).to(actor, { head: 8, duration: .9 }, 1.6).to(actor, { head: 0, duration: .5 }, 3);
      rest(tl, actor, 3.6);
    } else if (kind === 2) {
      // café
      hold("cup", true, .1);
      tl.to(actor, { armR: -80, duration: .25 }, .1);
      for (let sip = 0; sip < 2; sip++) tl.to(actor, { armR: -125, head: -8, duration: .3 }, .5 + sip * 1.2).to(actor, { armR: -60, head: 0, duration: .3 }, 1.1 + sip * 1.2);
      life().say(tl, actor, "coffee", .6, 1.2);
      hold("cup", false, 3);
      rest(tl, actor, 3.2);
    } else if (kind === 3) {
      // lê um papel
      hold("paper", true, .1);
      tl.to(actor, { armR: -80, nod: 3, duration: .3 }, .1).to(actor, { head: 7, duration: .4, yoyo: true, repeat: 3 }, .5);
      hold("paper", false, 3);
      rest(tl, actor, 3.2);
    } else if (kind === 4) {
      // espreguiça
      tl.set(actor, { eyes: 0, mood: 2 }, 0).to(actor, { armL: 160, armR: -160, head: 6, duration: .5 }, 0).to(actor, { armL: 0, armR: 0, head: 0, duration: .45 }, 1.6).set(actor, { eyes: 1, mood: 0 }, 1.7);
      rest(tl, actor, 2.2);
    } else {
      // pensa numa ideia
      tl.to(actor, { head: -10, duration: .5 }, 0);
      life().say(tl, actor, "bulb", .5, 1);
      tl.to(actor, { head: 0, duration: .4 }, 1.8);
      rest(tl, actor, 2.2);
    }
    return tl;
  };
  // parado há um tempo: olha em volta, se espreguiça, dá um pulinho ou lê um papel
  const idle = (actor, turn = 0) => {
    const tl = line(), kind = turn % 4;
    if (kind === 0) tl.to(actor, { head: -11, duration: .45 }, 0).to(actor, { head: 11, duration: .8 }, .8).to(actor, { head: 0, duration: .4 }, 2);
    else if (kind === 1) {
      tl.set(actor, { eyes: 0 }, 0).to(actor, { armL: 160, armR: -160, head: 6, duration: .5 }, 0).to(actor, { armL: 0, armR: 0, head: 0, duration: .45 }, 1.2).set(actor, { eyes: 1 }, 1.3);
    } else if (kind === 2) life().jump(tl, actor, 16, 0);
    else {
      tl.set(actor.holding.paper, { attr: { opacity: 1 } }, 0).to(actor, { armR: -80, nod: 3, duration: .3 }, 0)
        .to(actor, { head: 7, duration: .4, yoyo: true, repeat: 3 }, .4).set(actor.holding.paper, { attr: { opacity: 0 } }, 2.2).to(actor, { armR: 0, nod: 0, duration: .25 }, 2.2);
    }
    return tl;
  };

  /* ---------- na tela ---------- */
  const banner = (node) => line()
    .fromTo(node, { opacity: 0, y: 30, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: "back.out(1.8)" }, 0)
    .to(node, { opacity: 0, y: -30, duration: .4 }, 1.5);
  // o nome de um andar sai do botão para a esquerda, com um quique, e some ao tirar o cursor
  const tip = (node, from = { x: 18 }) => line()
    .fromTo(node, { opacity: 0, scale: .7, ...from }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .34, ease: "back.out(2.2)" }, 0)
    .fromTo(node.querySelectorAll("b, small"), { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: .26, ease: "power2.out", stagger: .05 }, .08);

  // a lista de quem está: as linhas entram uma atrás da outra
  const list = (rows) => line()
    .fromTo(rows, { opacity: 0, x: -22, scale: .96 }, { opacity: 1, x: 0, scale: 1, duration: .34, ease: "back.out(1.8)", stagger: .06 }, 0);
  // quem foi removido sai pela direita
  const gone = (row) => line().to(row, { opacity: 0, x: 60, duration: .3, ease: "power2.in" }, 0).to(row, { height: 0, margin: 0, padding: 0, duration: .2 }, .25);

  // botão apertado: afunda e volta passando do ponto
  const pop = (node) => line().fromTo(node, { scale: .84 }, { scale: 1, duration: .5, ease: "elastic.out(1.1, .42)" }, 0);
  // cursor em cima: o botão flutua e o ícone dá um giro
  const lift = (button) => {
    const tl = line().fromTo(button, { y: 0 }, { y: -3, duration: .3, ease: "back.out(3)" }, 0);
    // nem todo botão tem o brilho ou o ícone
    const glow = button.querySelector(":scope > .glow"), icon = button.querySelector(":scope > svg");
    if (glow) tl.fromTo(glow, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .35, ease: "power2.out" }, 0);
    if (icon) tl.fromTo(icon, { scale: 1, rotation: 0 }, { keyframes: [{ scale: 1.32, rotation: -12, duration: .16 }, { rotation: 8, duration: .14 }, { scale: 1.18, rotation: 0, duration: .16 }] }, 0);
    return tl;
  };
  // o clarão do clique: um anel de luz que se abre
  // no fim ele encolhe: invisível e ampliado, um botão na beirada ainda alargava a página
  const flare = (node) => line().fromTo(node, { opacity: 1, scale: .2 }, { opacity: 0, scale: 2.6, duration: .6, ease: "power2.out" }, 0).set(node, { scale: .2 });
  // quadradinhos que saltam do botão
  const burst = (box, color) => {
    const tl = line();
    const bits = Array.from({ length: 10 }, (_, i) => {
      const bit = Object.assign(document.createElement("i"), { className: "bit" });
      bit.style.background = i % 3 ? color : "#fff4ea";
      box.append(bit);
      const angle = (i / 10) * Math.PI * 2, reach = 28 + (i % 3) * 10;
      tl.fromTo(bit, { x: 0, y: 0, scale: 1, opacity: 1, rotation: 0 }, { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach - 8, scale: .2, rotation: 180, opacity: 0, duration: .6, ease: "power2.out" }, 0);
      return bit;
    });
    tl.eventCallback("onComplete", () => bits.forEach((bit) => bit.remove()));
    return tl;
  };
  // uma fileira de botões que chega pulando, um depois do outro
  const enter = (nodes, from) => line().fromTo(nodes, { opacity: 0, scale: .5, ...from }, { opacity: 1, scale: 1, x: 0, y: 0, duration: .5, ease: "back.out(2.2)", stagger: .05, clearProps: "transform,opacity" }, 0);

  // as barras da sala saem de cena pelo lado em que estão
  const leave = (node, x) => line().fromTo(node, { opacity: 1, x: 0, scale: 1 }, { opacity: 0, x, scale: .85, duration: .32, ease: "back.in(1.7)", immediateRender: true }, 0);
  // o microfone ligado solta anéis enquanto você fala
  const pulse = (node) => line().fromTo(node, { opacity: .9, scale: 1 }, { opacity: 0, scale: 1.75, duration: .9, ease: "power2.out", repeat: 1 }, 0);

  /* ---------- as TVs de quem está ao vivo ---------- */
  // liga como TV de tubo: um risco de luz que se abre na imagem
  const tvOn = (node, veil, risk) => line()
    .fromTo(node, { opacity: 0, scaleX: .15, scaleY: .02, transformOrigin: "50% 50%" }, { opacity: 1, scaleX: 1, duration: .2, ease: "power3.out", immediateRender: true }, 0)
    .fromTo(risk, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .2, ease: "power2.out" }, 0)
    .to(node, { scaleY: 1, duration: .42, ease: "back.out(2.4)" }, .2)
    .to(risk, { opacity: 0, scaleY: 8, duration: .25 }, .22)
    .fromTo(veil, { opacity: 1 }, { opacity: 0, duration: .55, ease: "power2.out", immediateRender: true }, .2);
  // desliga: a imagem fecha num risco, o risco vira um ponto e some
  const tvOff = (node, risk) => line()
    .to(node, { scaleY: .02, duration: .18, ease: "power3.in", transformOrigin: "50% 50%" }, 0)
    .fromTo(risk, { opacity: 0, scaleX: 1, scaleY: 2 }, { opacity: 1, duration: .08 }, .12)
    .to(node, { scaleX: .02, duration: .17, ease: "power2.in" }, .18)
    .to(node, { opacity: 0, duration: .12 }, .33);
  const blink = (node) => line().fromTo(node, { opacity: 1 }, { opacity: .35, duration: .6, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0);
  // a lupa sai da TV pequena e cresce até o meio
  const grow = (node, from) => line().fromTo(node, { opacity: .3, ...from }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .5, ease: "back.out(1.25)", immediateRender: true }, 0);
  // o convite bate na porta: o cartão sobe e o selo chama duas vezes
  const knock = (card, badge) => line()
    .fromTo(card, { opacity: 0, y: 70, scale: .82 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: "back.out(2)", immediateRender: true }, 0)
    .fromTo(badge, { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: .6, ease: "elastic.out(1.1, .45)", immediateRender: true }, .15)
    .to(badge, { keyframes: [{ rotation: -14 }, { rotation: 12 }, { rotation: -8 }, { rotation: 0 }], duration: .5 }, 1)
    .to(badge, { keyframes: [{ rotation: -14 }, { rotation: 12 }, { rotation: -8 }, { rotation: 0 }], duration: .5 }, 2);

  return { balloon, reaction, ring, voice, rise, gesture, talk, idle, seated, banner, tip, list, gone, pop, lift, flare, burst, enter, leave, pulse, tvOn, tvOff, blink, grow, knock };
})();

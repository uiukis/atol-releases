// O que é do Atol na página de apresentação: nomes, textos, andares e cenas. O desenho e as
// animações são os de apresentacao.js, iguais no Turno.
window.PAGINA = {
  globals: { show: "AtolShow", palco: "AtolPalco", icons: "AtolIcons", life: "AtolLife", usar: "AtolUsar" },
  nome: "Atol",
  logo: "marca/atol-nome.svg",
  nav: [["#passeio", "Passeio"], ["#dia", "Por dentro"], ["#experimente", "Experimentar"], ["#mundo", "O mundo"]],
  acao: ["#baixar", "Baixar"],
  kicker: "Claude Code · Codex · Cursor",
  titulo: ["Seus agentes", "viraram", "uma cidade."],
  lead: "Cada pasta é uma ilha e cada conversa é um prédio. Veja quem está escrevendo, quem está testando e quem parou esperando você.",
  ctas: [["#baixar", "Baixar para macOS", true], ["#mundo", "Mexer no mundo"]],
  passeio: ["Suba o prédio", "Cada andar diz o que o agente está fazendo."],
  andares: [
    ["T", "Recepção", "Parou para perguntar ou pedir permissão. É a sua vez.", "#ffb27a"],
    ["1", "Código", "Escrevendo e editando arquivos.", "#86c8ff"],
    ["2", "Laboratório", "Conferindo: testes, navegador, simulador.", "#8ff0c4"],
    ["3", "Revisão", "Lendo: grep, diff, documentação e a web.", "#ff8fa3"],
    ["4", "Descanso", "Parado há um tempo, entre o café e o fliperama.", "#b7a6ff"],
    ["5", "Terraço", "Entregando: git push e deploy, com foguete.", "#ffd36e"],
  ],
  dia: "Um dia na cidade",
  cenas: [
    ["pede", "Ninguém fica esperando calado", "Quando um agente pede permissão, o prédio dele chama você, o Mac avisa e a barra de menu conta quantos estão parados.", "#ffd36e"],
    ["mesa", "Escreveu, apareceu", "O Atol lê o que as ferramentas já gravam. Quem edita um arquivo senta no computador e digita.", "#86c8ff"],
    ["subagentes", "Ajudantes chegam de elevador", "Cada subagente entra pelo elevador, vai para o canto do trabalho dele e vai embora quando termina.", "#b7a6ff"],
    ["objetos", "Tudo no cenário responde", "Rádio, fliperama, pingue-pongue. Jogue os móveis, chacoalhe a sala, apague as luzes.", "#8ff0c4"],
    ["bonecos", "Cada um do seu jeito", "Pele, cabelo, boné, óculos e fone. Segure um boneco pela cabeça, balance e solte.", "#ff8fa3"],
  ],
  experimente: { titulo: "Experimente uma sala", texto: "Clique no chão para andar e nas coisas para usar. Chegue perto de um agente e ele conta o que está fazendo. Aqui é tudo de mentira.", jogo: true },
  mundo: { titulo: "Isto não é<br>um vídeo.", texto: "É o mundo do Atol rodando aqui, com conversas inventadas. Arraste, aproxime com a roda, gire com Q e E, entre numa ilha e num prédio.", src: "demo/index.html" },
  fatos: {
    titulo: "O que é seu<br>fica com você.",
    itens: [
      ["big", "lock", "#86c8ff", "Sem nuvem.", "Conversas e títulos não saem do seu computador. Para fora vão só a busca de atualização e, se você ligar, clima e pull requests."],
      ["", "eye", "#ffb27a", "Observar é só ler", "Sem conta e sem configuração."],
      ["", "check", "#8ff0c4", "Nada às escondidas", "Antes de mudar algo, mostra o quê e espera o seu clique."],
      ["wide", "rocket", "#ffd36e", "Novo agente", "Cria um worktree e abre o Claude Code ou o Codex. O agente conta o que faz e pergunta numa janelinha."],
      ["wide", "note", "#ff8fa3", "Pull requests", "CI, revisão e conflitos na placa do prédio, lidos pelo seu gh. Só se você ligar."],
      ["wide", "heart", "#b7a6ff", "Um bichinho", "Passeia, cochila, caça borboleta e aceita carinho."],
    ],
  },
  fim: {
    id: "baixar",
    titulo: "Leve o Atol.",
    texto: "App nativo, no Dock e na barra de menu. Apple Silicon e Intel, macOS 14 ou mais novo. Windows em breve.",
    botoes: [["https://github.com/uiukis/atol-releases/releases", "Baixar o .dmg", true], ["demo/index.html", "Abrir no navegador"]],
    nota: "Beta sem notarização da Apple: arraste para Aplicativos e, só na primeira vez, rode no Terminal",
    comando: "xattr -dr com.apple.quarantine /Applications/Atol.app",
  },
  vizinho: {
    nome: "Turno",
    logo: "marca/turno-nome.svg",
    href: "https://app.meuturno.workers.dev",
    cor: "#8ff0c4",
    cores: ["#ffb27a", "#86c8ff", "#ff8fa3", "#b7a6ff", "#ffd36e"],
    texto: "O escritório do time, vivo no navegador. Cada pessoa é um boneco: anda pelo prédio, senta na mesa e conversa com quem está perto. Sem instalar nada.",
    botao: "Conhecer o Turno",
  },
  rodape: {
    slogan: "O mundo dos seus agentes de código, em pixel art, no seu computador.",
    acao: "Baixar para macOS",
    colunas: [
      ["Nesta página", [["#passeio", "Passeio"], ["#dia", "Por dentro"], ["#experimente", "Experimentar"], ["#mundo", "O mundo"], ["#fatos", "Privacidade"]]],
      ["Atol", [["https://github.com/uiukis/atol-releases/releases", "Baixar o .dmg"], ["demo/index.html", "Abrir no navegador"], ["https://github.com/uiukis/atol-releases", "Versões e notas"]]],
    ["Créditos", [
      ["https://github.com/halfmage/pixelarticons", "Ícones: pixelarticons <small>Gerrit Halfmann, MIT</small>"],
      ["https://github.com/hackernoon/pixel-icon-library", "Vassoura: Pixel Icon Library <small>HackerNoon, MIT</small>"],
      ["https://gsap.com", "Animação: GSAP"],
      ["sala/glifos-licencas.txt", "Licenças dos ícones"],
    ]],
    ],
    direitos: "© 2026 Atol · feito por <a href=\"https://github.com/uiukis\" target=\"_blank\" rel=\"noopener\">uiukis</a>",
    nota: "Claude Code, Codex e Cursor são marcas dos seus donos; o Atol não é ligado a nenhum deles.",
  },
  // o fliperama do app, aqui mesmo, na sala de brincar
  ligar({ find }) {
    const arcade = window.AtolJogo({ sound: window.AtolSound }), play = find("#s-jogo");
    window.AtolIcons.label(play, "pad", "Jogar Caça-bugs");
    play.addEventListener("click", () => arcade.open());
    window.AtolTip.hint(play, "Caça-bugs", "o fliperama do app", "top", "#b7a6ff");
  },
};

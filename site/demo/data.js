// Um mundo inventado, no mesmo formato que o radar devolve.
window.ATOL_DEMO = function demo(now = Date.now()) {
  let n = 0
  const agent = (type, description, floor) => ({ id: 'a' + ++n, type, description, depth: 1, state: 'working', floor, updatedAt: now })
  const chat = (source, title, state, floor, subagents = [], extra = {}) => ({ source, id: 'c' + ++n, title, folder: '', branch: 'main', entrypoint: 'cli', updatedAt: now - n * 20000, state, floor, tool: state === 'working' ? 'Edit' : '', bytes: 90000 + n * 7000, parent: null, prs: [], subagents, asking: false, worktree: '', ...extra })
  const space = (name, ...chats) => ({ name, path: '/demo/' + name, updatedAt: now, chats: chats.map((c) => ({ ...c, folder: '/demo/' + name })) })
  return [
    space('loja', chat('claude', 'Refazer o carrinho', 'working', 'code', [agent('Explore', 'Achar o cálculo de frete', 'review'), agent('testes', 'Cobrir o cupom', 'tests'), agent('Plan', 'Desenhar o checkout', 'code')]),
      chat('codex', 'Corrigir o estoque', 'working', 'tests'), chat('cursor', 'Ajustar as fotos', 'waiting', 'lobby'), chat('claude', 'Publicar a versão', 'working', 'roof')),
    space('api-busca', chat('claude', 'Índice por categoria', 'working', 'tests', [agent('Explore', 'Medir as consultas lentas', 'review')]), chat('claude', 'Documentar as rotas', 'waiting', 'lobby'), chat('codex', 'Cache de resultados', 'idle', 'lounge')),
    space('blog', chat('claude', 'Revisar o rascunho', 'working', 'review'), chat('cursor', 'Tema escuro', 'idle', 'lounge')),
    space('app-mobile', chat('codex', 'Tela de login', 'working', 'code'), chat('cursor', 'Notificações', 'working', 'code'), chat('claude', 'Animação de abertura', 'waiting', 'lobby')),
    space('infra', chat('claude', 'Pipeline de deploy', 'working', 'roof')),
  ]
}

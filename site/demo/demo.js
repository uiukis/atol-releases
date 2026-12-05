// A demonstração: o mundo de verdade (os mesmos arquivos do app) lendo um mundo inventado.
// Nenhum pedido sai do navegador.
(() => {
  // na primeira visita, entardecer sem chuva: dá para ver tudo
  try { if (!localStorage.getItem('atol-clima')) localStorage.setItem('atol-clima', JSON.stringify({ mode: 'manual', time: 'dusk', rain: false })) } catch {}
  const spaces = window.ATOL_DEMO(), real = window.fetch.bind(window)
  let stream = null
  const answer = (body) => Promise.resolve(new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }))
  window.fetch = (url, options) => url === '/radar/chats' ? answer({ workspaces: spaces, warnings: [] })
    : url === '/radar/setup' ? answer({ tools: [] }) : real(url, options)
  window.EventSource = class { constructor() { stream = this } close() {} }
  const tell = () => stream?.onmessage?.({ data: JSON.stringify({ type: 'change' }) })
  const chats = () => spaces.flatMap((space) => space.chats)
  const floors = ['code', 'tests', 'review', 'code']
  let turn = 0
  // a turma muda de andar sozinha, como num dia de trabalho
  setInterval(() => {
    const busy = chats().filter((chat) => chat.state === 'working' && chat.floor !== 'roof')
    if (!busy.length) return
    const chat = busy[turn++ % busy.length]
    chat.floor = floors[(floors.indexOf(chat.floor) + 1) % floors.length]
    chat.updatedAt = Date.now()
    tell()
  }, 7000)
  addEventListener('message', (event) => {
    if (event.origin !== location.origin) return
    const all = chats()
    if (event.data === 'asking') {
      const chat = all.find((c) => c.title === 'Refazer o carrinho')
      Object.assign(chat, { asking: !chat.asking, state: chat.asking ? 'working' : 'waiting', floor: chat.asking ? 'code' : 'lobby', tool: chat.asking ? 'Edit' : 'Bash', updatedAt: Date.now() })
    } else if (event.data === 'ship') {
      const chat = all.find((c) => c.title === 'Índice por categoria')
      Object.assign(chat, { state: 'working', floor: chat.floor === 'roof' ? 'tests' : 'roof', updatedAt: Date.now() })
    }
    tell()
  })
})()

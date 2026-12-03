<p align="center"><img src="icone.png" width="128" alt="Atol"></p>

<h1 align="center">Atol</h1>

<p align="center">Um mundo em pixel art dos seus agentes de código. Cada pasta de trabalho é uma ilha, cada conversa é um prédio e cada agente é um boneco que mostra o que está fazendo.</p>

<p align="center"><a href="https://github.com/uiukis/atol-releases/releases">Todas as versões</a></p>

## Instalar no macOS

Precisa do macOS 14 ou mais novo, em Apple Silicon ou Intel.

1. Baixe o `Atol-macOS.dmg` da versão mais nova em [Releases](https://github.com/uiukis/atol-releases/releases).
2. Abra o `.dmg` e arraste o Atol para Aplicativos.
3. **Só na primeira instalação:** a beta não tem a assinatura de distribuição da Apple (assinatura local, sem notarização), então o Mac pode dizer que não consegue verificar o Atol ou que o app está danificado. Abra o **Terminal**, rode esta linha e depois abra o Atol:

   ```bash
   xattr -dr com.apple.quarantine /Applications/Atol.app
   ```

   Ela só retira a marca de "baixado da internet" do Atol e não pede senha. Use apenas com o Atol baixado deste repositório. Sem Terminal: feche o aviso, vá em **Ajustes do Sistema → Privacidade e Segurança** e escolha **Abrir Mesmo Assim**. [Guia da Apple](https://support.apple.com/pt-br/102445)

## Atualizações

O Atol se atualiza sozinho: uma vez por dia olha este repositório, baixa a versão nova, confere uma assinatura própria e instala. Dá para desligar em Configurações.

## Privacidade

O Atol lê os chats do Claude Code, do Codex e do Cursor na sua máquina e não os envia a lugar nenhum. A rede só é usada para procurar atualização (GitHub) e, se você ligar, para o clima real (Open-Meteo) e o estado dos seus pull requests (pelo `gh`).

© 2026. Todos os direitos reservados.

# AGENTS.md

Guia para agentes de código (Claude, Codex, Cursor etc.) que trabalham no **Sombrinha**.

## O que é

Jogo de corrida 3D no navegador, pensado para crianças. A sombra da criança corre até o Farol do Fim do Dia:
pula **poças**, abaixa dos **morcegos** e junta **vaga-lumes**. Não tem game over: batidas só tiram estrelas.
Controles: **corpo pela câmera** (MediaPipe Pose, 1 ou 2 jogadores) e **teclado**. Não há controle por voz
nem por mão: foram removidos de propósito, não traga de volta.

## Regras do projeto

- **Site estático puro.** HTML + ES modules + CSS, sem build, sem bundler, sem `package.json`, sem framework.
  Dependências só por CDN (`importmap` no `index.html` para `three`; MediaPipe importado por URL em `src/pose.js`).
  Fixe a versão nas URLs de CDN.
- **Sem servidor local e sem Python.** O jogo roda só pelo GitHub Pages:
  https://tatsumibruno.github.io/sombrinha/ (branch `main`, pasta raiz, HTTPS, que a câmera exige).
  Publicar = commit e push no `main`; o deploy leva cerca de um minuto. Não adicione instruções de
  `python -m http.server`, `npx serve` etc.
- **Caminhos relativos** (`src/...`, `assets/...`), porque o site é servido em `/sombrinha/`, não na raiz do domínio.
- O arquivo `.nojekyll` precisa continuar na raiz.
- **Idioma:** textos do jogo, comentários, documentação e mensagens de commit em português do Brasil,
  em tom simples e amigável para crianças e famílias.
- **Privacidade:** a imagem da câmera é processada só no navegador. Nada de enviar vídeo, imagens ou dados
  para servidores, nem analytics.

## Commits

- Autor único: **Bruno Tatsumi <bruno.yokio@gmail.com>** (já configurado no git local do repositório).
- Sem `Co-Authored-By` de agente ou ferramenta e sem assinatura GPG/SSH (`commit.gpgsign=false`).
- Remote por SSH com o alias da conta pessoal: `git@personal-github.com:tatsumibruno/sombrinha.git`.

## Estrutura

```
index.html        página, HUD, telas (menu, calibração, final) e importmap
src/main.js       liga tudo: menu, câmera/teclado, 1 ou 2 jogadores, HUD, log de debug, loop principal
src/game.js       cena Three.js: céu, farol, sombras com pose, obstáculos, vaga-lumes, dificuldade (CFG, DIFFICULTY)
src/pose.js       câmera + MediaPipe Pose Landmarker (até 2 pessoas) + desenho do esqueleto no debug
src/gestures.js   detecção de pulo/agachamento com calibração e ajuste automático (puro, sem DOM)
src/audio.js      música e efeitos gerados com Web Audio (sem arquivos de áudio)
src/assets.js     lista das imagens opcionais de assets/ (o que faltar usa o visual desenhado em código)
src/style.css     estilos
assets/           imagens opcionais; nomes, tamanhos e prompts em TROCAR-IMAGENS.md
```

## Ao mudar o código

- Mantenha `src/gestures.js` sem DOM, para dar pra testar isolado.
- Imagem nova: registre o nome em `ASSETS` (`src/assets.js`) e documente em `TROCAR-IMAGENS.md`.
  O jogo precisa continuar funcionando sem a imagem.
- Atualize o `README.md` quando mudar controles, teclas ou a estrutura de arquivos.
- Atalhos de teclado existentes: `Espaço`/`↑` pula, segurar `↓` abaixa, `Enter` recomeça, `D` painel da câmera,
  `C` recalibra, `L` baixa o log, `M` som, `Esc` menu.

## Como verificar

- Sintaxe: `node --check src/<arquivo>.js` (só checagem; não há etapa de build).
- No navegador: depois do push, abra https://tatsumibruno.github.io/sombrinha/ com **Cmd+Shift+R**, jogue pelo
  teclado e confira que o console não tem erros. O modo câmera precisa de uma pessoa de verdade na frente da webcam.

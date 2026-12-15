<h1 align="center"><img src="assets/logo.png" alt="Umbrina" width="600"></h1>

<p align="center"><b>E se a sua sombra criasse vida e saísse correndo atrás de uma aventura?</b></p>

<p align="center"><a href="https://tatsumibruno.github.io/umbrina/"><b>▶ Jogar no navegador</b></a></p>

A noite está chegando, e sombra não vive no escuro. A Umbrina precisa correr até o **Farol do Fim do Dia**
antes do sol se pôr: pular as **poças** 💧, abaixar dos **morcegos** 🦇 e juntar **vaga-lumes** ✨. O céu vai do
entardecer à noite enquanto ela corre, e no farol ela descobre que no escuro não some: **vira estrela**. 🌟

Joga-se com o corpo inteiro. A webcam vê a criança, e a sombra na tela **imita a pose dela** (braços, pernas,
inclinação) enquanto ela pula e agacha de verdade. Não tem "game over": esbarrar nas coisas só tira estrelas do
final, então os pequenos sempre chegam ao farol.

*Umbrina* é "sombrinha" em latim.

## Privacidade

A imagem da câmera é processada **só no seu navegador**. Nenhum vídeo, imagem ou dado é enviado pra lugar nenhum,
e não há analytics nem anúncios.

## Como jogar

Abra **https://tatsumibruno.github.io/umbrina/** no Chrome ou no Safari, num computador com webcam.

1. No menu, escolha o **ritmo** (Calminho ou Rapidinho) e o **lugar**: **Bosque**, **Praia**, **Floresta**, **Chuva** ou **Neve**. Todos chegam ao Farol do Fim do Dia, e o último lugar escolhido fica salvo neste navegador. Marque **Mostrar minha câmera** se quiser ver o que o jogo enxerga.
2. Clique em **Jogar com a câmera** e permita o acesso.
3. Fique a uns **2 m** da câmera (criança pequena: ~1,5 m), com a cabeça e os ombros aparecendo.
4. Uma preparação de 3 passos ensina o jogo a reconhecer seus movimentos: **fique parado** 2 s, **pule 2 vezes** e
   **abaixe** um pouquinho. A corrida começa sozinha.
5. Pule de verdade nas poças (na Praia, poças do mar; na Floresta, troncos; na Neve, montinhos de neve) e agache pros morcegos (gaivotas na Praia, corujas na Floresta, passarinhos na Chuva e pipas na Neve)!

Sem webcam? Clique em **Jogar com o teclado**.

Durante uma corrida com câmera, use o botão de câmera para mostrar ou esconder a miniatura. Dá pra **arrastar a miniatura** pra outro lugar da tela e **puxar o cantinho** de cima pra deixar maior ou menor; o navegador lembra do tamanho e do lugar. O botão de preparação refaz os três passos; a corrida fica pausada e continua quando você terminar.

### Instalar no tablet (funciona sem internet)

O Umbrina pode ser instalado como um aplicativo e depois funciona **offline**. Abra o site uma vez com internet e:

- **Android (Chrome):** menu ⋮ → **Instalar app** (ou **Adicionar à tela inicial**).
- **iPad (Safari):** botão de compartilhar → **Adicionar à Tela de Início**.

Na primeira visita o jogo baixa tudo o que precisa, inclusive o modo câmera (uns 30 MB), então espere um
pouquinho com a internet ligada antes de sair. Quando houver internet, as novidades chegam sozinhas.

### Duas crianças

Escolham **2 crianças** no menu. A primeira sombra usa cachecol pêssego e a segunda usa cachecol verde-menta.

Fiquem lado a lado: quem está à esquerda controla a sombra da esquerda. Quando ficam **pertinho uma da outra**, as
sombras **dão as mãos** (aparece um fio de luz) e ganham **superpulo**: quando uma pula, as duas pulam mais alto.
O jogo recompensa ficar junto, não ganhar do outro.

### Teclado

| Tecla | O que faz |
|---|---|
| `Espaço` / `↑` | pula |
| segurar `↓` | abaixa |
| `Enter` | corre de novo (na tela final) |
| `Esc` | volta pro menu |
| `M` | liga/desliga o som (ou o botão 🔊) |
| `V` | miniatura da câmera com o esqueleto detectado |
| `D` | painel de debug da câmera |
| `C` | refaz a preparação da câmera |
| `L` | baixa um log de debug |

## Se algo não funcionar

- **A câmera não abre:** confira a permissão de câmera do navegador para o site. A página precisa estar em HTTPS
  (o GitHub Pages já está).
- **Os pulos ou agachamentos não são reconhecidos:** afaste-se até a cabeça e os ombros aparecerem bem, deixe o
  ambiente bem iluminado e aperte `C` ou o botão de preparação para refazer a preparação. A corrida pausa e continua depois. Ligar **Mostrar minha câmera**, apertar `V` ou tocar no botão de câmera mostra o que o jogo está vendo.
- **Ainda não ficou bom:** aperte `L` durante o jogo. Ele baixa um arquivo `umbrina-log-….json` com os últimos ~60 s
  do sinal (posição, limiares, detecções), que mostra exatamente o que aconteceu.

## Para desenvolvedores

O Umbrina é um site estático puro: HTML, ES modules e CSS, sem build, sem bundler e sem servidor.
O [Three.js](https://threejs.org/) desenha a cena e o [MediaPipe Pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)
acompanha até 2 pessoas, os dois carregados por CDN. A música e os efeitos são gerados na hora com Web Audio.
O código e o [AGENTS.md](AGENTS.md) estão em inglês.

```
index.html          página, HUD e telas
src/main.js         liga tudo: menu, câmera/teclado, 1 ou 2 jogadores, HUD, log de debug, loop principal
src/stages.js       cores e cenário de cada lugar (Bosque, Praia, Floresta, Chuva, Neve)
src/game.js         cena Three.js e regras do jogo: céu do entardecer à noite, cenário, obstáculos, vaga-lumes
src/shadow.js       a personagem Umbrina, que imita a pose da câmera
src/props.js        poças, morcegos, o farol e outros objetos
src/util.js         funções pequenas compartilhadas
src/gestures.js     detecção de pulo/agachamento com preparação guiada e ajuste automático (sem DOM)
src/players.js      escolha das crianças e detecção de proximidade (sem DOM)
src/pose.js         câmera + MediaPipe Pose Landmarker + desenho do esqueleto
src/pose-worker.js  roda o MediaPipe num Worker, pra o jogo nunca travar
src/audio.js        música original e efeitos com Web Audio
src/assets.js       lista das imagens opcionais de assets/
src/thumb-layout.js  tamanho e posição da miniatura da câmera (sem DOM)
src/style.css       estilos
sw.js               service worker: guarda o jogo pra funcionar offline (PWA)
manifest.webmanifest  nome, ícones e cores do app instalado
assets/             imagens ilustradas opcionais (e os ícones do app em assets/icons/)
tests/              testes da detecção de pulo/agachamento
```

- **Publicar:** commit e push na `main`. O GitHub Pages publica em cerca de um minuto.
- **Testes:** `node --test` na raiz do projeto (Node 22 ou mais novo, sem instalar nada).
- **Rodar localmente:** sirva a pasta com qualquer servidor de arquivos estáticos em `localhost` (lá o navegador libera a câmera).
- **Como a detecção funciona:** a preparação mede o ruído da câmera, o tamanho do pulo e a profundidade do
  agachamento de quem joga, e define os limiares a partir disso (sem slider). Durante o jogo, cada pulo e
  agachamento continua ajustando essas medidas, e a referência acompanha a pessoa quando ela chega mais perto ou
  mais longe. Detalhes no começo de `src/gestures.js`.
- **Imagens:** todo o visual funciona sem imagens, desenhado em código. Arquivos em `assets/` com os nomes certos
  substituem esse visual. As imagens da Praia ficam em `assets/beach/`, as da Floresta em `assets/forest/`, as da Chuva em `assets/rain/` e as da Neve em `assets/snow/`, com os mesmos nomes
  (`puddle.png` é sempre o obstáculo de pular e `bat.png` o de abaixar). Os nomes, tamanhos e prompts de cada imagem estão no
  **[guia de imagens](docs/images/README.md)**, e as regras do projeto para agentes de código no **[AGENTS.md](AGENTS.md)**.

## Licença

[MIT](LICENSE) © 2026 Bruno Yokio Tatsumi

## Fluxo de desenvolvimento com agentes

Cada novidade vira um pull request. As skills ficam em `.agents/skills/` e são compartilhadas com o
Claude pelo link `.claude/skills`. O guia completo está em [docs/workflow/README.md](docs/workflow/README.md).

1. **plan**: planeja a novidade e abre um PR em rascunho, com o plano em `docs/plans/`, separando o
   design (imagens e textos) da programação.
2. **design** e **develop**: recebem o número do PR, fazem cada item do plano e enviam um commit por
   item, marcando o progresso no plano. Os dois podem trabalhar ao mesmo tempo.
3. **handoff**: roda sozinho no fim de cada um. Quando tudo está pronto, leva o plano para a descrição
   do PR, apaga o arquivo e deixa o PR pronto para revisão.
4. Você revisa o PR e faz o merge. O merge em `main` publica o jogo.

Os scripts precisam de Python 3, Git, `gh` e Node 22 ou mais recente:

```bash
python3 scripts/workflow.py check   # sintaxe, cache/CDN do sw.js e node --test
python3 scripts/preview.py start    # prévia local, com URL, pasta e commit
python3 scripts/preview.py stop
```

A prévia só abre dentro do devcontainer. O GitHub Actions roda as mesmas verificações em pushes para
`main`/`feature/**` e em pull requests.

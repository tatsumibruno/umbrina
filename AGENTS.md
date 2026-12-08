# AGENTS.md

Guia para agentes de código (Claude, Codex, Cursor etc.) que trabalham no **Sombrinha**.

## O que é

Jogo de corrida 3D no navegador, pensado para crianças. A sombra da criança corre até o Farol do Fim do Dia:
pula **poças**, abaixa dos **morcegos** e junta **vaga-lumes**. Não tem game over: batidas só tiram estrelas.
Controles: **corpo pela câmera** (MediaPipe Pose, 1 ou 2 jogadores) e **teclado**. Não há controle por voz
nem por mão: foram removidos de propósito, não traga de volta.

## Regras do projeto

- **Site estático puro.** HTML + ES modules + CSS, sem build, sem bundler, sem `package.json`, sem framework.
  Dependências só por CDN (`importmap` no `index.html` para `three`; MediaPipe importado por URL em `src/pose-worker.js` e `src/pose.js`).
  Fixe a versão nas URLs de CDN.
- **Publicação:** o jogo roda pelo GitHub Pages: https://tatsumibruno.github.io/sombrinha/
  (branch `main`, pasta raiz, HTTPS, que a câmera exige). Publicar = commit e push no `main`;
  o deploy leva cerca de um minuto.
- **Caminhos relativos** (`src/...`, `assets/...`), porque o site é servido em `/sombrinha/`, não na raiz do domínio.
- O arquivo `.nojekyll` precisa continuar na raiz.
- **Idioma:** textos do jogo, comentários, documentação e mensagens de commit em português do Brasil,
  em tom simples e amigável para crianças e famílias.
- **Privacidade:** a imagem da câmera é processada só no navegador. Nada de enviar vídeo, imagens ou dados
  para servidores, nem analytics.

## Estrutura

```
index.html        página, HUD, telas (menu, calibração, final) e importmap
src/main.js       liga tudo: menu, câmera/teclado, 1 ou 2 jogadores, HUD, log de debug, loop principal
src/game.js       cena Three.js: céu, farol, sombras com pose, obstáculos, vaga-lumes, dificuldade (CFG, DIFFICULTY)
src/pose.js       câmera + MediaPipe Pose Landmarker (até 2 pessoas) + desenho do esqueleto no debug
src/pose-worker.js  roda o MediaPipe num Worker, pra não travar o jogo ao carregar nem a cada quadro
src/gestures.js   detecção de pulo/agachamento com calibração e ajuste automático (puro, sem DOM)
src/audio.js      música e efeitos gerados com Web Audio (sem arquivos de áudio)
src/assets.js     lista das imagens opcionais de assets/ (o que faltar usa o visual desenhado em código)
src/style.css     estilos
assets/           imagens opcionais (ver a seção Imagens abaixo)
```

## Ao mudar o código

- Mantenha `src/gestures.js` sem DOM, para dar pra testar isolado.
- Imagens: siga a seção Imagens abaixo. O jogo precisa continuar funcionando sem nenhuma imagem.
- Atualize o `README.md` quando mudar controles, teclas ou a estrutura de arquivos.
- Atalhos de teclado existentes: `Espaço`/`↑` pula, segurar `↓` abaixa, `Enter` recomeça, `D` painel da câmera, `V` miniatura da câmera,
  `C` recalibra, `L` baixa o log, `M` som, `Esc` menu.

## Imagens

Todo o visual funciona sem imagens: é feito com formas do Three.js e texturas desenhadas em canvas.
As imagens em `assets/` são opcionais e trocam esse visual. `src/assets.js` procura cada nome da lista `ASSETS`
(com `HEAD`); o que existir é usado e o que faltar continua com o visual em código. Um 404 no console para
imagem que não existe é normal. Para desfazer uma troca, basta apagar o arquivo.

### Como trocar uma imagem

1. Gere a imagem no mesmo estilo das outras (prompt de estilo e prompts abaixo; gere todas na mesma conversa
   do gerador de imagens para manter o traço).
2. Salve em `assets/` com o **nome exato** da tabela (minúsculo, sem acento, com hífen) e no formato indicado.
3. Commit e push. Depois de cerca de um minuto, abra o site com **Cmd+Shift+R** e procure no console a linha
   `[Sombrinha] imagens encontradas em assets/: …`.

Imagem nova (que ainda não existe na lista): registre o nome em `ASSETS` (`src/assets.js`), use-a em
`src/game.js` mantendo o visual em código como alternativa, e acrescente-a na tabela e nos prompts abaixo.

### Arquivos

| Arquivo | Onde aparece | Formato e tamanho |
|---|---|---|
| `ceu-dia.jpg` | céu do começo (entardecer) | JPG panorâmico **2:1**, ex. 2048×1024 |
| `ceu-noite.jpg` | céu do fim (noite) | JPG panorâmico **2:1**, ex. 2048×1024 |
| `sol.png` | sol se pondo no horizonte | PNG transparente, quadrado, 512×512 |
| `caminho.png` | chão do caminho (repete) | PNG/JPG quadrado **sem emenda**, 512×512 |
| `grama.png` | grama dos lados (repete) | PNG/JPG quadrado **sem emenda**, 512×512 |
| `arvore-1.png`, `arvore-2.png`, `arvore-3.png` | árvores na beira do caminho | PNG transparente, retrato, ex. 768×1024 |
| `flores.png` | canteirinhos de flores | PNG transparente, paisagem, ex. 1024×512 |
| `poca.png` | poça d'água (obstáculo: pular) | PNG transparente, **vista de cima**, 1024×512 |
| `morcego.png` | morcego (obstáculo: abaixar) | PNG transparente, de frente, 1024×512 |
| `vagalume.png` | vaga-lumes pra coletar | PNG transparente, quadrado, 256×256 |
| `estrela.png` | estrela em que a sombra vira no final | PNG transparente, quadrado, 512×512 |
| `farol.png` | Farol do Fim do Dia, no fim do caminho | PNG transparente, **bem alto**, ex. 512×1536 |
| `logo.png` | título "Sombrinha" no menu | PNG transparente, paisagem, ex. 1200×400 |

### Prompt de estilo (enviar antes dos prompts de cada imagem)

```
Você vai criar um conjunto de imagens para um jogo infantil de navegador chamado "Sombrinha".
História: a sombra de uma criança ganha vida e corre por um caminho de terra até um farol,
enquanto o dia vira noite (pôr do sol → anoitecer → noite estrelada).

Estilo para TODAS as imagens (mantenha igual entre elas):
- ilustração de livro infantil, fofa e acolhedora, traço suave e arredondado, formas simples
- pintura digital com textura leve de guache/aquarela, sem contornos pretos grossos
- paleta de pôr do sol: pêssego, coral, rosa, lilás e azul-noite, com verdes suaves na natureza
- nada assustador: até os morcegos são fofinhos
- sem texto, sem letras, sem marca d'água, sem moldura
- quando eu pedir "fundo transparente", entregue PNG com fundo realmente transparente (canal alfa),
  o objeto inteiro dentro da imagem, centralizado, sem sombra no chão e sem cenário atrás

Vou pedir uma imagem por vez. Confirme que entendeu.
```

### Prompts de cada imagem

#### ceu-dia.jpg
```
Céu panorâmico 360° em projeção equiretangular (proporção 2:1, 2048x1024) para usar como fundo de jogo.
Entardecer: sol baixo, céu em degradê de pêssego e coral perto do horizonte subindo para rosa e lilás no alto,
nuvens fofas e arredondadas tingidas de rosa. A linha do horizonte fica exatamente no meio da altura da imagem;
a metade de baixo pode ser só um tom liso de pêssego. As bordas esquerda e direita precisam se encaixar sem emenda.
Sem sol desenhado (o sol é outra imagem), sem chão, sem árvores, sem texto.
```

#### ceu-noite.jpg
```
Mesmo céu panorâmico equiretangular 2:1 (2048x1024), agora de noite: azul-noite profundo no alto, lilás
escuro perto do horizonte, muitas estrelinhas brilhando de tamanhos variados, algumas nuvens finas iluminadas
pela lua, clima calmo e acolhedor (nada assustador). Horizonte no meio da altura, metade de baixo em tom liso
lilás escuro. Bordas esquerda e direita sem emenda. Sem lua grande, sem chão, sem texto.
```

#### sol.png
```
Sol de entardecer, círculo laranja-dourado com brilho suave em volta, estilo do conjunto. Fundo transparente, 512x512.
```

#### caminho.png
```
Textura quadrada 512x512 que repete sem emenda nos quatro lados (seamless tile), vista de cima:
caminho de terra batida clarinha, cor de areia/pêssego, com pedrinhas pequenas e algumas folhinhas,
estilo pintado do conjunto. Sem sombras fortes e sem objetos grandes.
```

#### grama.png
```
Textura quadrada 512x512 que repete sem emenda nos quatro lados (seamless tile), vista de cima:
grama verde suave com tufinhos e algumas florzinhas minúsculas, estilo pintado do conjunto, sem sombras fortes.
```

#### arvore-1.png / arvore-2.png / arvore-3.png  (gere três variações)
```
Árvore fofa e arredondada vista de frente, copa grande e macia, tronco curto, estilo livro infantil.
Variação 1: copa verde redonda. Variação 2: copa mais alta em formato de gota. Variação 3: copa com algumas
flores rosadas. Fundo transparente, a árvore inteira na imagem com a base do tronco encostando na borda de baixo, 768x1024.
```

#### flores.png
```
Canteirinho de flores baixinhas (rosa, amarelo, branco e lilás) com folhinhas, visto de frente, bem baixinho e
largo. Fundo transparente, as flores encostando na borda de baixo, 1024x512.
```

#### poca.png
```
Poça d'água vista exatamente de cima (top-down), formato oval irregular e arredondado, azul-claro com reflexo
do céu rosado e brilho branco, borda de terra molhada bem fininha. Fundo transparente, 1024x512, ocupando quase
toda a largura.
```

#### morcego.png
```
Morcego bebê fofinho, de frente, asas abertas, corpinho redondo lilás-escuro, olhos grandes brilhantes,
bochechas rosadas, sorrisinho. Nada assustador. Fundo transparente, 1024x512, asas ocupando a largura.
```

#### vagalume.png
```
Vaga-lume fofinho e pequeno com o bumbum brilhando amarelo-esverdeado e um halo de luz suave em volta.
Fundo transparente, 256x256, centralizado.
```

#### estrela.png
```
Estrela de cinco pontas gordinha e arredondada, dourada e brilhante, com um rostinho sorridente e brilho em
volta (é a sombra da criança que virou estrela). Fundo transparente, 512x512.
```

#### farol.png
```
Farol fofo e alto, listrado de branco e coral, com uma lanterna amarela acesa no topo e telhadinho coral,
vista de frente, estilo livro infantil. Fundo transparente, o farol inteiro na imagem com a base encostando
na borda de baixo, imagem bem alta e estreita (512x1536). A lanterna acesa fica perto do topo.
```

#### logo.png
```
Logotipo com a palavra "Sombrinha" em letras arredondadas e fofas, em degradê de pêssego, rosa e lilás,
com uma pequena silhueta de criança-sombra sorrindo ao lado e algumas estrelinhas. Fundo transparente, 1200x400.
```
(Aqui o texto é desejado: confira se o gerador escreveu "Sombrinha" certinho.)

### Cuidados

- **Fundo transparente de verdade:** se a imagem vier com fundo xadrez desenhado ou branco, peça
  "refaça com fundo transparente real (PNG com canal alfa)". Fundo branco vira um retângulo branco no jogo.
- **Objeto encostado embaixo:** árvores, flores e farol são posicionados pela borda de baixo da imagem. Se
  tiver espaço vazio embaixo, eles vão parecer flutuar: recorte a imagem.
- **Céu:** se aparecer uma "costura" vertical atrás, a imagem não fecha nas bordas. Peça de novo reforçando
  "bordas esquerda e direita sem emenda". O centro da imagem é o que aparece na frente do jogador.
- **Texturas do chão:** se aparecerem "quadradinhos" repetidos, a textura não é seamless. Peça de novo.
- O jogo escurece todas as imagens sozinho conforme anoitece, então desenhe tudo com cores de dia.

### Tamanhos em código (`src/game.js`)

Se alguma imagem ficar grande ou pequena demais, os tamanhos estão em `src/game.js`:

| O quê | Onde procurar | Valor atual |
|---|---|---|
| Altura das árvores | `imageSprite(treeImgs[...], 4.5 + Math.random() * 2)` | 4,5 a 6,5 m |
| Altura das flores | `imageSprite(this.assets.flores, 0.9)` | 0,9 m |
| Largura da poça | `const w = 3.8;` em `makePuddle` | 3,8 m (o caminho tem 4,4) |
| Altura do morcego | `const h = 0.95;` em `makeBats` | 0,95 m |
| Altura do farol | `const H = 11;` em `makeLighthouse` | 11 m |
| Brilho da lanterna do farol | `glow.position.y = H * 0.82` | 82% da altura |
| Tamanho do sol | `new THREE.PlaneGeometry(20, …)` em `_buildSky` | 20 |
| Quanto escurece à noite | `NIGHT_TINT` no começo do arquivo | 0,42 / 0,42 / 0,66 |

A personagem Sombrinha continua 3D de propósito: ela imita a pose da criança pela câmera, e uma imagem parada
não mexeria braços e pernas. A cor dela fica em `SHADOW_COLOR`, no começo de `src/game.js`.

## Como verificar

- Sintaxe: `node --check src/<arquivo>.js` (só checagem; não há etapa de build).
- No navegador: depois do push, abra https://tatsumibruno.github.io/sombrinha/ com **Cmd+Shift+R**, jogue pelo
  teclado e confira que o console não tem erros. O modo câmera precisa de uma pessoa de verdade na frente da webcam.

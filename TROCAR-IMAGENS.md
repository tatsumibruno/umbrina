# Como trocar as imagens da Sombrinha

O jogo já está pronto pra usar imagens. **Não precisa mexer em código:** salve a imagem na pasta `assets/` com
o **nome exato** da tabela e recarregue a página. O que tiver arquivo usa a imagem; o que não tiver continua
com o visual atual, desenhado em código. Pra desfazer uma troca, é só apagar o arquivo.

```
runner-gestos/
  assets/          ← coloque as imagens aqui
    ceu-dia.jpg
    morcego.png
    ...
```

## Passo a passo

1. Abra uma conversa nova no ChatGPT e cole o **prompt de estilo** (logo abaixo). Gere todas as imagens nessa
   mesma conversa, pra manter o mesmo traço.
2. Peça uma imagem por vez, colando o prompt dela da tabela.
3. Baixe a imagem e salve em `assets/` com o nome da tabela (tudo minúsculo, sem acento, com o hífen).
4. Faça commit e push. Depois de cerca de um minuto, abra https://tatsumibruno.github.io/sombrinha/ e recarregue
   com **Cmd+Shift+R** (ignora o cache).
5. Pra conferir o que o jogo encontrou: abra o console do navegador (Cmd+Option+J no Chrome) e procure a linha
   `[Sombrinha] imagens encontradas em assets/: …`.

> Pode aparecer "404 (File not found)" no console para as imagens que ainda não existem. É normal: o jogo
> procura cada uma e, se não acha, usa o visual padrão.

## Prompt de estilo (cole primeiro no ChatGPT)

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

## As imagens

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

### Prompts de cada imagem

**ceu-dia.jpg**
```
Céu panorâmico 360° em projeção equiretangular (proporção 2:1, 2048x1024) para usar como fundo de jogo.
Entardecer: sol baixo, céu em degradê de pêssego e coral perto do horizonte subindo para rosa e lilás no alto,
nuvens fofas e arredondadas tingidas de rosa. A linha do horizonte fica exatamente no meio da altura da imagem;
a metade de baixo pode ser só um tom liso de pêssego. As bordas esquerda e direita precisam se encaixar sem emenda.
Sem sol desenhado (o sol é outra imagem), sem chão, sem árvores, sem texto.
```

**ceu-noite.jpg**
```
Mesmo céu panorâmico equiretangular 2:1 (2048x1024), agora de noite: azul-noite profundo no alto, lilás
escuro perto do horizonte, muitas estrelinhas brilhando de tamanhos variados, algumas nuvens finas iluminadas
pela lua, clima calmo e acolhedor (nada assustador). Horizonte no meio da altura, metade de baixo em tom liso
lilás escuro. Bordas esquerda e direita sem emenda. Sem lua grande, sem chão, sem texto.
```

**sol.png**
```
Sol de entardecer, círculo laranja-dourado com brilho suave em volta, estilo do conjunto. Fundo transparente, 512x512.
```

**caminho.png**
```
Textura quadrada 512x512 que repete sem emenda nos quatro lados (seamless tile), vista de cima:
caminho de terra batida clarinha, cor de areia/pêssego, com pedrinhas pequenas e algumas folhinhas,
estilo pintado do conjunto. Sem sombras fortes e sem objetos grandes.
```

**grama.png**
```
Textura quadrada 512x512 que repete sem emenda nos quatro lados (seamless tile), vista de cima:
grama verde suave com tufinhos e algumas florzinhas minúsculas, estilo pintado do conjunto, sem sombras fortes.
```

**arvore-1.png / arvore-2.png / arvore-3.png** (gere três variações)
```
Árvore fofa e arredondada vista de frente, copa grande e macia, tronco curto, estilo livro infantil.
Variação 1: copa verde redonda. Variação 2: copa mais alta em formato de gota. Variação 3: copa com algumas
flores rosadas. Fundo transparente, a árvore inteira na imagem com a base do tronco encostando na borda de baixo, 768x1024.
```

**flores.png**
```
Canteirinho de flores baixinhas (rosa, amarelo, branco e lilás) com folhinhas, visto de frente, bem baixinho e
largo. Fundo transparente, as flores encostando na borda de baixo, 1024x512.
```

**poca.png**
```
Poça d'água vista exatamente de cima (top-down), formato oval irregular e arredondado, azul-claro com reflexo
do céu rosado e brilho branco, borda de terra molhada bem fininha. Fundo transparente, 1024x512, ocupando quase
toda a largura.
```

**morcego.png**
```
Morcego bebê fofinho, de frente, asas abertas, corpinho redondo lilás-escuro, olhos grandes brilhantes,
bochechas rosadas, sorrisinho. Nada assustador. Fundo transparente, 1024x512, asas ocupando a largura.
```

**vagalume.png**
```
Vaga-lume fofinho e pequeno com o bumbum brilhando amarelo-esverdeado e um halo de luz suave em volta.
Fundo transparente, 256x256, centralizado.
```

**estrela.png**
```
Estrela de cinco pontas gordinha e arredondada, dourada e brilhante, com um rostinho sorridente e brilho em
volta (é a sombra da criança que virou estrela). Fundo transparente, 512x512.
```

**farol.png**
```
Farol fofo e alto, listrado de branco e coral, com uma lanterna amarela acesa no topo e telhadinho coral,
vista de frente, estilo livro infantil. Fundo transparente, o farol inteiro na imagem com a base encostando
na borda de baixo, imagem bem alta e estreita (512x1536). A lanterna acesa fica perto do topo.
```

**logo.png**
```
Logotipo com a palavra "Sombrinha" em letras arredondadas e fofas, em degradê de pêssego, rosa e lilás,
com uma pequena silhueta de criança-sombra sorrindo ao lado e algumas estrelinhas. Fundo transparente, 1200x400.
```
(Aqui o texto é desejado: confira se o ChatGPT escreveu "Sombrinha" certinho.)

## Dicas pra ficar bonito

- **Fundo transparente de verdade:** se a imagem vier com fundo xadrez desenhado ou branco, peça
  "refaça com fundo transparente real (PNG com canal alfa)". Fundo branco vira um retângulo branco no jogo.
- **Objeto encostado embaixo:** árvores, flores e farol são posicionados pela borda de baixo da imagem. Se
  tiver espaço vazio embaixo, eles vão parecer flutuar: recorte a imagem.
- **Céu:** se aparecer uma "costura" vertical atrás, a imagem não fecha nas bordas. Peça de novo reforçando
  "bordas esquerda e direita sem emenda". O centro da imagem é o que aparece na frente do jogador.
- **Texturas do chão:** se aparecerem "quadradinhos" repetidos, a textura não é seamless. Peça de novo.
- O jogo escurece todas as imagens sozinho conforme anoitece, então desenhe tudo com cores de dia.

## Ajustes finos (opcional, em código)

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

**A Sombrinha (personagem) continua 3D de propósito:** é ela que imita a pose da criança pela câmera, e uma
imagem parada não conseguiria mexer braços e pernas. Dá pra mudar a cor dela em `SHADOW_COLOR`, no começo
de `src/game.js`.

A lista de nomes que o jogo procura fica em `src/assets.js`, se um dia quiser adicionar mais.

# 🌗 Umbrina

*E se a sua sombra criasse vida e fugisse pra viver uma aventura?*

*Umbrina* é "sombrinha" em latim.

A noite está chegando, e sombra não vive no escuro. A Umbrina precisa correr até o **Farol do Fim do Dia**
antes do sol se pôr: pular **poças** 💧, abaixar dos **morcegos** 🦇 e juntar **vaga-lumes** ✨. O céu vai do
entardecer à noite conforme ela avança, e no farol ela descobre que no escuro não some: **vira estrela**.

O jogo roda só no navegador. A câmera vê a criança, e a sombra na tela **imita a pose dela** (braços, pernas,
inclinação) enquanto pula e agacha junto. Também dá pra jogar com o teclado.
Não tem "game over": batidas só tiram estrelas do final (⭐⭐⭐ = no máximo 1 batida).

## Onde jogar

O jogo é um site estático publicado no GitHub Pages: **https://tatsumibruno.github.io/umbrina/**

Abra no Chrome ou no Safari. A câmera exige HTTPS, que o GitHub Pages já fornece. Precisa de internet pra baixar
Three.js, MediaPipe e o modelo pelo CDN.

**Publicar uma mudança:** faça commit e push no `main`. O GitHub Pages publica sozinho em cerca de um minuto.
Não tem build nem servidor: a pasta é servida como está.

## Como jogar

No menu escolha **quem joga** (1 ou 2 crianças) e o **ritmo**. Depois, jogue com a câmera (corpo) ou com o teclado.

**Ver câmera** (desligado por padrão): mostra no canto de baixo, à esquerda, uma miniatura da câmera com o esqueleto
que o jogo está vendo (J1 em azul, J2 em rosa, quem está na imagem mas não joga em cinza) e as linhas de pulo,
base e abaixar de cada jogador. Ajuda a ver se a detecção está funcionando. A tecla `V` liga/desliga durante o jogo.

### Corpo (padrão)

1. Clique em **Jogar com a câmera** e permita o acesso.
2. Fique a uns **2 m** da câmera (criança: ~1,5 m), com cabeça e ombros aparecendo.
3. Preparação em 3 passos: **fique parado** 2 s, **pule 2 vezes** e **abaixe** um pouquinho. O jogo aprende o
   tamanho do pulo e do agachamento de quem está jogando e começa sozinho.
4. Pule de verdade pras poças, agache pros morcegos. A sombra copia seus braços e pernas.

### 2 crianças

Fiquem lado a lado na frente da câmera: quem está à esquerda é a sombra da esquerda. Cada uma controla a sua.
Quando ficam **pertinho uma da outra**, as sombras **dão as mãos** (aparece um fio de luz) e ganham **superpulo**:
quando uma pula, as duas pulam mais alto juntas. O jogo recompensa ficar junto, não ganhar do outro.

### Som

Música de fundo e efeitos são gerados na hora com Web Audio (melodia original, sem arquivos).
Botão 🔊 no canto inferior direito ou tecla `M` liga/desliga.

Teclado (fallback e testes): `Espaço`/`↑` pula · segure `↓` abaixa · `Enter` recomeça.
`D` mostra/esconde o painel da câmera · `V` mostra/esconde a miniatura da câmera · `C` recalibra · `L` baixa o log de debug · `M` liga/desliga o som · `Esc` volta pro menu.

## Ajuste automático

Não tem slider: a detecção se ajusta sozinha.
- Na calibração mede o ruído da câmera parado, o tamanho dos 2 pulos de exemplo e a profundidade do agachamento.
  O limiar de pulo fica em 40% do pulo típico e o de agachar em 50% do agachamento típico (nunca abaixo do ruído).
- Durante o jogo, cada pulo e agachamento detectado atualiza essas medidas, a posição de referência
  acompanha a pessoa quando ela está parada e a escala acompanha se ela chega mais perto ou mais longe.
- O sinal é a média do deslocamento dos ombros e do nariz, pra ser mais estável.
- Pulo vale também como subida rápida a partir de um agachadinho (criança costuma flexionar antes de pular),
  e a flexão ao aterrissar não conta como agachar.

O botão **Ritmo** (Calminho/Rapidinho) só muda a velocidade e o tamanho do caminho.

## Se ainda não pegar direito

Aperte **L** durante o jogo: baixa um arquivo `umbrina-log-….json` em Downloads com os últimos ~60 s do sinal
(posição, limiares, quando detectou). Mande esse arquivo que dá pra ver exatamente o que aconteceu.
O painel da câmera (`D`) mostra as linhas de pulo/abaixar e os valores aprendidos.

## Estrutura

```
index.html        página, HUD e telas
src/main.js       menu, câmera/teclado, 1 ou 2 jogadores, HUD, log de debug
src/pose.js       câmera + MediaPipe Pose Landmarker (até 2 pessoas) + desenho do esqueleto
src/pose-worker.js  roda o MediaPipe num Worker, pra não travar o jogo ao carregar nem a cada quadro
src/gestures.js   controle pelo corpo: pulo/agachar com calibração e ajuste automático (sem DOM)
src/audio.js      música e efeitos com Web Audio
src/game.js       cena Three.js: céu do entardecer à noite, farol, sombras (com pose), poças, morcegos, vaga-lumes
src/style.css     estilos
src/assets.js     lista das imagens opcionais da pasta assets/
assets/           imagens opcionais (ver AGENTS.md)
```

Por padrão, todo o visual é feito com formas do Three.js e texturas desenhadas em canvas. Pra deixar mais
bonito com imagens (geradas no ChatGPT, por exemplo), é só colocar os arquivos em `assets/` com os nomes certos:
veja a seção **Imagens** do **[AGENTS.md](AGENTS.md)**, que tem os nomes, tamanhos e os prompts de cada imagem.

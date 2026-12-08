# 🌗 Sombrinha

*E se a sua sombra criasse vida e fugisse pra viver uma aventura?*

A noite está chegando, e sombra não vive no escuro. A Sombrinha precisa correr até o **Farol do Fim do Dia**
antes do sol se pôr: pular **poças** 💧, abaixar dos **morcegos** 🦇 e juntar **vaga-lumes** ✨. O céu vai do
entardecer à noite conforme ela avança, e no farol ela descobre que no escuro não some: **vira estrela**.

O jogo roda só no navegador. A câmera vê a criança, e a sombra na tela **imita a pose dela** (braços, pernas,
inclinação) enquanto pula e agacha junto. Também dá pra jogar com a mão, com a voz ou com o teclado.
Não tem "game over": batidas só tiram estrelas do final (⭐⭐⭐ = no máximo 1 batida).

## Como rodar

Na pasta do projeto:

```bash
python3 -m http.server 8000
# ou: npx serve .
```

Abra **http://localhost:8000** no Chrome ou no Safari. (A câmera exige `localhost` ou HTTPS; abrir o
`index.html` direto do Finder não funciona.) Precisa de internet pra baixar Three.js, MediaPipe e o modelo pelo CDN.

**Publicar:** é um site estático. Qualquer hospedagem com HTTPS serve (GitHub Pages, Netlify, Vercel, Cloudflare
Pages): suba a pasta inteira como está.

## Como jogar

No menu escolha **quem joga** (1 ou 2 crianças), **como joga** (corpo, mão ou voz) e o **ritmo**.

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

### Controle pela mão

No menu (ou no painel da câmera), escolha **✋ Mão**. Não precisa calibrar: as zonas vêm do próprio corpo.
- **Normal:** mão na frente do peito.
- **Pular:** erga a mão acima da cabeça (acima do nariz).
- **Abaixar:** solte o braço pra baixo (pulso perto do quadril). Se a mão sair da imagem por baixo, também conta.

Vale a mão mais alta, então dá pra jogar com uma mão só. Um medidor ✋ na lateral da tela (um por jogador) mostra em que
zona a mão está. Pra começar, erga a mão acima da cabeça.

### Controle por voz

Escolha **🎤 Voz** no menu e clique em **Jogar com a voz**. Funciona de dois jeitos ao mesmo tempo:
- **Pelo som (não precisa entender a palavra):** som **curto** (tipo "PULA!", "hop", palma) faz pular quando
  termina; som **longo** (tipo "abaaaaaixa", "aaaaa") faz abaixar enquanto durar. O nível de ruído do ambiente é
  medido o tempo todo, então se ajusta sozinho. Funciona mesmo quando o navegador não transcreve a voz (criança).
- **Pelas palavras:** "pula" (e parecidas: pola, bula, pura, puxa, pulo, salta, sobe, upa...) e "abaixa"
  (abaixar, baixa, agacha, desce), pelo reconhecimento de fala do navegador. Chrome e Safari; precisa de internet.

Na tela aparece um medidor do microfone (o risco branco é o limiar) e o que o navegador entendeu.
No modo voz a música fica desligada, porque o microfone ouviria a batida como comando; os efeitos do jogo são
ignorados pelo microfone. Com fone de ouvido funciona melhor.

### Som

Música de fundo e efeitos são gerados na hora com Web Audio (melodia original, sem arquivos).
Botão 🔊 no canto inferior direito ou tecla `M` liga/desliga.

Teclado (fallback e testes): `Espaço`/`↑` pula · segure `↓` abaixa · `Enter` recomeça.
`D` mostra/esconde o painel da câmera · `C` recalibra · `L` baixa o log de debug · `M` liga/desliga o som · `Esc` volta pro menu.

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

Aperte **L** durante o jogo: baixa um arquivo `sombrinha-log-….json` em Downloads com os últimos ~60 s do sinal
(posição, limiares, quando detectou). Mande esse arquivo que dá pra ver exatamente o que aconteceu.
O painel da câmera (`D`) mostra as linhas de pulo/abaixar e os valores aprendidos.

## Estrutura

```
index.html        página, HUD e telas
src/main.js       menu, câmera/voz/teclado, 1 ou 2 jogadores, HUD, log de debug
src/pose.js       câmera + MediaPipe Pose Landmarker (até 2 pessoas) + desenho do esqueleto
src/gestures.js   controle pelo corpo: pulo/agachar com calibração e ajuste automático (sem DOM)
src/hands.js      controle pela mão: zonas cabeça/peito/quadril, sem calibração (sem DOM)
src/audio.js      música e efeitos com Web Audio
src/voice.js      controle por voz (Web Speech API, pt-BR)
src/game.js       cena Three.js: céu do entardecer à noite, farol, sombras (com pose), poças, morcegos, vaga-lumes
src/style.css     estilos
src/assets.js     lista das imagens opcionais da pasta assets/
assets/           imagens opcionais (ver TROCAR-IMAGENS.md)
```

Por padrão, todo o visual é feito com formas do Three.js e texturas desenhadas em canvas. Pra deixar mais
bonito com imagens (geradas no ChatGPT, por exemplo), é só colocar os arquivos em `assets/` com os nomes certos:
veja o guia **[TROCAR-IMAGENS.md](TROCAR-IMAGENS.md)**, que tem os nomes, tamanhos e os prompts de cada imagem.

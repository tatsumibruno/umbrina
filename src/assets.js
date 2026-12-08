// Imagens opcionais do jogo. Coloque os arquivos na pasta assets/ com estes
// nomes exatos. O que existir é usado; o que faltar continua com o visual
// desenhado em código. O guia completo está na seção Imagens do AGENTS.md.
import * as THREE from 'three';

export const ASSETS = {
  exploradora: ['exploradora-costas.png'],       // cabelo, capa e lenço da versão ilustrada
  ceuDia:   ['ceu-dia.jpg', 'ceu-dia.png'],     // céu do entardecer (panorama 2:1)
  ceuNoite: ['ceu-noite.jpg', 'ceu-noite.png'], // céu da noite (panorama 2:1)
  sol:      ['sol.png'],
  caminho:  ['caminho.png', 'caminho.jpg'],     // textura que repete do caminho
  grama:    ['grama.png', 'grama.jpg'],         // textura que repete da grama
  arvore1:  ['arvore-1.png'],
  arvore2:  ['arvore-2.png'],
  arvore3:  ['arvore-3.png'],
  flores:   ['flores.png'],
  poca:     ['poca.png'],
  morcego:  ['morcego.png'],
  vagalume: ['vagalume.png'],
  estrela:  ['estrela.png'],
  farol:    ['farol.png'],
  logo:     ['logo.png'],                       // título do menu (não é textura 3D)
};

const loader = new THREE.TextureLoader();

async function tryLoad(files) {
  for (const f of files) {
    try {
      const url = 'assets/' + f;
      // HEAD primeiro: evita baixar à toa e não gera erro de textura
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok) continue;
      const tex = await loader.loadAsync(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return { tex, url, aspect: tex.image.width / tex.image.height };
    } catch { /* tenta o próximo nome */ }
  }
  return null;
}

/** Carrega todas as imagens que existirem. Retorna { nome: {tex, url, aspect} | null }. */
export async function loadAssets() {
  const entries = await Promise.all(Object.entries(ASSETS).map(async ([k, files]) => [k, await tryLoad(files)]));
  const out = Object.fromEntries(entries);
  const found = entries.filter(([, v]) => v).map(([k]) => k);
  console.info('[Sombrinha] imagens encontradas em assets/:', found.length ? found.join(', ') : 'nenhuma (usando o visual desenhado em código)');
  return out;
}

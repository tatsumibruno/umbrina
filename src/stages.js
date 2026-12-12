// Place-specific presentation. Gameplay values are shared by every place.
export const DEFAULT_STAGE = 'path';
const sky = (rows) => rows.map(([p, top, bottom, sun, light]) => ({ p, top, bottom, sun, light }));
export const STAGES = {
  path: { sky: sky([[0,0x78a6e8,0xffd9a0,0xfff1b8,1],[.35,0xe58aa0,0xffb36b,0xffc46b,.8],[.7,0x5a3f8f,0xf08a6c,0xff7a59,.5],[1,0x0d1238,0x2f2a5c,0xff6a4d,.28]]), tint:[.42,.42,.66], ground:['#e8c79a','#dcb886','#f3d9b1'], sides:0x7cc46a, lighthouse:[0xfdf6ec,0xe76f6f] },
  beach: { sky: sky([[0,0x585c9f,0xffbd99,0xffdb9f,.82],[.35,0x454679,0xf3a0a5,0xffb786,.69],[.7,0x293154,0xb7799d,0xf58980,.5],[1,0x151e42,0x584e77,0xe27078,.34]]), tint:[.57,.53,.72], ground:['#f0cca1','#e7b88b','#ffe0ba'], sides:0xd49b82, lighthouse:[0xfff2dc,0x338e94] },
  rain: { sky: sky([[0,0x62768c,0xc69da4,0xe5b49b,.8],[1,0x1c2b44,0x46566f,0xc99c91,.4]]), tint:[.68,.72,.82], ground:['#687783','#758994','#8d9ea7'], sides:0x365f59, lighthouse:[0xfff0dc,0xa44f63] },
  snow: { sky: sky([[0,0x8b92c7,0xf3bcb7,0xfff3e5,.85],[1,0x222b57,0x646f9c,0xe8edff,.48]]), tint:[.75,.8,.9], ground:['#a4afce','#8698bb','#b8c4db'], sides:0xdce9f5, lighthouse:[0xfff3e5,0x6274af] },
  forest: { sky: sky([[0,0x20294d,0x565d88,0xe5ecff,.5],[.35,0x192343,0x484f7b,0xdde7ff,.45],[.7,0x131d3c,0x3b446d,0xd4e0ff,.4],[1,0x101831,0x303956,0xcbdcff,.36]]), tint:[.64,.68,.82], ground:['#9b776d','#8c6967','#c9a38b'], sides:0x395b53, lighthouse:[0xf2e9ed,0x806da8] },
};

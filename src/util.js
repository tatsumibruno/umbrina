// Small helpers shared by the scene modules.
import * as THREE from 'three';

/** Smoothstep: 0 before a, 1 after b, a soft S-curve in between. */
export const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

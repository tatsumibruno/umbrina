// Size and position of the camera thumbnail (pure, no DOM).
// All values are CSS pixels; x/y are the top-left corner of the thumbnail, border included.

export const THUMB = { width: 240, minWidth: 160, maxWidth: 640, maxViewportShare: 0.6, margin: 16, border: 2 };

/** Outer height for an outer width: the video keeps its aspect ratio inside the border. */
export const thumbHeight = (w, aspect) => (w - 2 * THUMB.border) / aspect + 2 * THUMB.border;
const widthForHeight = (h, aspect) => (h - 2 * THUMB.border) * aspect + 2 * THUMB.border;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Keeps the width within the size limits. Fitting on screen wins over the minimum size. */
function clampWidth(w, aspect, viewport) {
  const fit = Math.min(viewport.width, widthForHeight(viewport.height, aspect));
  const max = Math.min(THUMB.maxWidth, viewport.width * THUMB.maxViewportShare);
  return Math.min(fit, clamp(w, THUMB.minWidth, max));
}

/** The rect { x, y, w, h } closest to the wanted one that is fully on screen and within the size limits. */
export function clampThumb({ x, y, w }, aspect, viewport) {
  const width = clampWidth(w, aspect, viewport);
  const h = thumbHeight(width, aspect);
  return { x: clamp(x, 0, viewport.width - width), y: clamp(y, 0, viewport.height - h), w: width, h };
}

/** Where the thumbnail sits before anyone touches it: bottom-left corner. */
export function defaultThumb(aspect, viewport) {
  const w = clampWidth(THUMB.width, aspect, viewport);
  const y = viewport.height - thumbHeight(w, aspect) - THUMB.margin;
  return clampThumb({ x: THUMB.margin, y, w }, aspect, viewport);
}

/** New width for a rect being resized by its top-right corner: the bottom-left corner stays put. */
export function resizeThumb(start, width, aspect, viewport) {
  const bottom = start.y + thumbHeight(start.w, aspect);
  const room = Math.min(viewport.width - start.x, widthForHeight(bottom, aspect));
  const w = clampWidth(Math.min(width, room), aspect, viewport);
  return clampThumb({ x: start.x, y: bottom - thumbHeight(w, aspect), w }, aspect, viewport);
}

/** Reads a saved { x, y, w }. Returns null when there is none or it can't be used. */
export function parseThumb(text) {
  try {
    const { x, y, w } = JSON.parse(text);
    return [x, y, w].every(Number.isFinite) && w > 0 ? { x, y, w } : null;
  } catch {
    return null;
  }
}

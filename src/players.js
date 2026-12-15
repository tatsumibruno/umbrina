// Assign detected people by apparent size and their position in the mirrored view.
export function pickPlayers(list, count) {
  const width = (lm) => Math.abs(lm[11].x - lm[12].x);
  const center = (lm) => 1 - (lm[11].x + lm[12].x) / 2;
  const chosen = list.slice().sort((a, b) => width(b) - width(a)).slice(0, count)
    .sort((a, b) => center(a) - center(b));
  if (count === 2 && chosen.length === 1) {
    return center(chosen[0]) < 0.5 ? [chosen[0], null] : [null, chosen[0]];
  }
  return chosen;
}

// A wider release threshold prevents the holding-hands state flickering at the boundary.
export function areTogether(poses, wasTogether) {
  const [a, b] = poses;
  if (!a || !b) return false;
  const center = (lm) => (lm[11].x + lm[12].x) / 2;
  const width = (lm) => Math.abs(lm[11].x - lm[12].x);
  const averageWidth = (width(a) + width(b)) / 2;
  if (!averageWidth) return false;
  return Math.abs(center(a) - center(b)) / averageWidth < (wasTogether ? 2.9 : 2.2);
}

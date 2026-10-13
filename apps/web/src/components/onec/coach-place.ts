export interface CoachRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const GAP = 8;

export const buttonLabel = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** Button caption the step title is asking for, if one of the labels is it. */
export const pickLabel = (title: string, labels: string[]): string | null => {
  const quoted = title.match(/«([^»]+)»/g) ?? [];
  for (const raw of quoted) {
    const name = raw.slice(1, -1).trim();
    const hit = labels.find(
      (label) => label === name || (name.length >= 4 && label.includes(name)),
    );
    if (hit) return hit;
  }
  const contained = labels
    .filter((label) => label.length >= 4 && title.includes(label))
    .sort((a, b) => b.length - a.length);
  if (contained[0]) return contained[0];
  const hay = title.toLowerCase().replaceAll('ё', 'е');
  const stemmed = labels.filter((label) =>
    label
      .toLowerCase()
      .replaceAll('ё', 'е')
      .split(' ')
      .filter((word) => word.length >= 6)
      .some((word) => hay.includes(word.slice(0, -1))),
  );
  stemmed.sort((a, b) => b.length - a.length);
  return stemmed[0] ?? null;
};

/**
 * Top edge of a full-width hint bar. Prefer the bottom of the window, and
 * move the bar when that would cover the control the step is pointing at.
 */
/**
 * Top of the hint inside the stand, pinned to the part of the stand that is
 * actually on screen. A bar glued to the stand's own bottom scrolls away from
 * the control it describes.
 */
export const dockInView = (
  hostTop: number,
  hostHeight: number,
  viewportHeight: number,
  barHeight: number,
  box: CoachRect | null,
  bottomInset = GAP,
): number => {
  const visibleTop = Math.max(hostTop, 0);
  const visibleBottom = Math.min(hostTop + hostHeight, viewportHeight - bottomInset);
  if (visibleBottom - visibleTop < barHeight + GAP * 2) {
    return dockTop(hostHeight, barHeight, box);
  }
  const limit = Math.max(GAP, hostHeight - barHeight - GAP);
  let top = visibleBottom - hostTop - barHeight - GAP;
  top = Math.max(GAP, Math.min(top, limit));
  if (!box) return top;
  const overlaps = top < box.y + box.height + GAP && top + barHeight > box.y - GAP;
  if (!overlaps) return top;
  const above = box.y - barHeight - GAP;
  if (above >= GAP) return above;
  return top;
};

export const dockTop = (frameHeight: number, barHeight: number, box: CoachRect | null): number => {
  const limit = Math.max(GAP, frameHeight - barHeight - GAP);
  if (!box || barHeight <= 0) return limit;
  const overlaps = (top: number): boolean =>
    top < box.y + box.height + GAP && top + barHeight > box.y - GAP;
  if (!overlaps(limit)) return limit;
  const above = box.y - barHeight - GAP;
  if (above >= GAP) return above;
  const below = box.y + box.height + GAP;
  if (below + barHeight <= frameHeight - GAP) return below;
  return GAP;
};

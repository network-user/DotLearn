const SURFACE =
  '[data-glass], [data-onec-surface="tools"] button, [data-onec-surface="sections"] button, header nav a, nav[aria-label] button, summary';

const CONTROL = 'button, a, summary, [role="button"], [role="tab"]';

const eligible = (target: EventTarget | null): HTMLElement | null => {
  if (!(target instanceof Element)) return null;
  const item = target.closest<HTMLElement>(SURFACE);
  if (!item || item.matches(':disabled,[aria-disabled="true"],[inert]') || item.closest('[inert]'))
    return null;
  // Forms, code editors, prose and text selection remain inert even inside a glass panel.
  if (
    target.closest('input,textarea,select,[contenteditable="true"],pre,code') ||
    (item.closest('.prose') && !item.matches(CONTROL) && !item.hasAttribute('data-glass'))
  ) {
    return null;
  }
  return item;
};

type PointerPosition = { x: number; y: number; pressed: boolean; item: HTMLElement };

export const installGlassInteraction = (root: Document = document): (() => void) => {
  let active: HTMLElement | null = null;
  let pending: PointerPosition | null = null;
  let frame = 0;
  let pointer: number | null = null;
  const view = root.defaultView;
  if (!view) return () => undefined;
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');

  const clear = (): void => {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    pending = null;
    if (active) {
      delete active.dataset.glassActive;
      delete active.dataset.glassPressed;
      active = null;
    }
  };

  const paint = (): void => {
    frame = 0;
    const value = pending;
    if (!value || !value.item.isConnected) return;
    if (active !== value.item) {
      if (active) {
        delete active.dataset.glassActive;
        delete active.dataset.glassPressed;
      }
      active = value.item;
    }
    const rect = active.getBoundingClientRect();
    const cx = (100 * (value.x - rect.left)) / Math.max(1, rect.width);
    const cy = (100 * (value.y - rect.top)) / Math.max(1, rect.height);
    active.style.setProperty('--glow-x', `${Math.min(100, Math.max(0, cx)).toFixed(1)}%`);
    active.style.setProperty('--glow-y', `${Math.min(100, Math.max(0, cy)).toFixed(1)}%`);
    active.dataset.glassActive = '';
    if (value.pressed) active.dataset.glassPressed = '';
    else delete active.dataset.glassPressed;
  };

  const schedule = (event: PointerEvent, pressed: boolean): void => {
    if (media.matches) return;
    const item = eligible(event.target);
    if (!item) {
      clear();
      return;
    }
    pending = { x: event.clientX, y: event.clientY, item, pressed };
    if (!frame) frame = view.requestAnimationFrame(paint);
  };

  const move = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    schedule(event, pointer === event.pointerId);
  };

  const down = (event: PointerEvent): void => {
    if (event.button !== 0 || !event.isPrimary) return;
    pointer = event.pointerId;
    schedule(event, true);
  };

  const up = (event: PointerEvent): void => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    if (event.pointerType === 'touch') clear();
    else schedule(event, false);
  };

  const out = (event: PointerEvent): void => {
    if (!active && !pending) return;
    const next = eligible(event.relatedTarget);
    if (next !== active && next !== pending?.item) clear();
  };

  const stop = (): void => {
    pointer = null;
    clear();
  };

  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerdown', down, { passive: true });
  root.addEventListener('pointerup', up, { passive: true });
  root.addEventListener('pointerout', out, { passive: true });
  root.addEventListener('pointercancel', stop, { passive: true });
  view.addEventListener('blur', stop);
  media.addEventListener('change', stop);
  return () => {
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerdown', down);
    root.removeEventListener('pointerup', up);
    root.removeEventListener('pointerout', out);
    root.removeEventListener('pointercancel', stop);
    view.removeEventListener('blur', stop);
    media.removeEventListener('change', stop);
    stop();
  };
};

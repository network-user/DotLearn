/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installGlassInteraction } from './glass-interaction';

const pointer = (node: Element, name: string, values: Partial<PointerEvent> = {}) => {
  const event = new MouseEvent(name, {
    bubbles: true,
    clientX: values.clientX ?? 135,
    clientY: values.clientY ?? 72,
    button: values.button ?? 0,
    relatedTarget: values.relatedTarget ?? null,
  });
  Object.defineProperties(event, {
    pointerId: { value: values.pointerId ?? 1 },
    isPrimary: { value: values.isPrimary ?? true },
    pointerType: { value: values.pointerType ?? 'mouse' },
  });
  node.dispatchEvent(event);
};

const size = (item: HTMLElement) => {
  vi.spyOn(item, 'getBoundingClientRect').mockReturnValue({
    x: 100,
    y: 42,
    width: 100,
    height: 60,
    left: 100,
    right: 200,
    top: 42,
    bottom: 102,
    toJSON: () => ({}),
  });
};

describe('delegated glass optics', () => {
  let nextFrame = 0;
  let frames: Map<number, FrameRequestCallback>;
  let cleanup: () => void;
  let reduced: { matches: boolean; addEventListener: () => void; removeEventListener: () => void };

  beforeEach(() => {
    frames = new Map();
    nextFrame = 0;
    reduced = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => reduced),
    );
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((cb: FrameRequestCallback) => {
        frames.set(++nextFrame, cb);
        return nextFrame;
      }),
    );
    vi.stubGlobal(
      'cancelAnimationFrame',
      vi.fn((id: number) => frames.delete(id)),
    );
    document.body.innerHTML =
      '<div data-glass><button data-glass id="a">A</button><button data-glass id="b">B</button>' +
      '<pre><code id="code">baz</code></pre><input id="query"><button data-glass disabled id="off">off</button></div>';
    for (const id of ['a', 'b', 'off']) size(document.querySelector<HTMLElement>('#' + id)!);
    cleanup = installGlassInteraction();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  const el = (id: string) => document.querySelector<HTMLElement>('#' + id)!;
  const flush = () => {
    const all = [...frames.values()];
    frames.clear();
    for (const cb of all) cb(20);
  };

  it('uses the latest pointer intent and schedules once per frame', () => {
    pointer(el('a'), 'pointermove');
    pointer(el('a'), 'pointermove', { clientX: 185, clientY: 72 });
    expect(frames.size).toBe(1);
    flush();
    expect(el('a').dataset.glassActive).toBe('');
    expect(el('a').style.getPropertyValue('--glow-x')).toBe('85.0%');
    pointer(el('b'), 'pointermove');
    flush();
    expect(el('a').dataset.glassActive).toBeUndefined();
    expect(el('b').dataset.glassActive).toBe('');
  });

  it('gives a touch press without tracking scrolling or holding after cancellation', () => {
    pointer(el('a'), 'pointerdown', { pointerType: 'touch' });
    flush();
    expect(el('a').dataset.glassPressed).toBe('');
    pointer(el('a'), 'pointermove', { pointerType: 'touch', clientX: 190 });
    expect(frames.size).toBe(0);
    pointer(el('a'), 'pointercancel', { pointerType: 'touch' });
    expect(el('a').dataset.glassPressed).toBeUndefined();
    expect(el('a').dataset.glassActive).toBeUndefined();
  });

  it('leaves text, fields, disabled controls and reduced motion alone', () => {
    for (const id of ['code', 'query', 'off']) pointer(el(id), 'pointermove');
    expect(frames.size).toBe(0);
    reduced.matches = true;
    pointer(el('a'), 'pointermove');
    expect(frames.size).toBe(0);
  });
});

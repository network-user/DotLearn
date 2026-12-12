import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NavigationPanel } from './NavigationPanel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

let root: Root;
let rail: HTMLDivElement;
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const trigger = () => rail.querySelector('button')!;
const focused = () => document.activeElement?.textContent;
const press = (key: string) =>
  act(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
  });

const render = (placement: 'header' | 'bottom') => {
  act(() => {
    root.render(
      h(NavigationPanel, {
        title: 'Interface language',
        placement,
        trigger: h('button', { type: 'button' }, 'Open'),
        children: (close) =>
          ['RU', 'AR', 'DE'].map((lang) =>
            h(
              'button',
              {
                key: lang,
                type: 'button',
                'aria-pressed': lang === 'AR',
                'data-nav-choice': lang,
                onClick: close,
              },
              lang,
            ),
          ),
      }),
    );
  });
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  rail = document.createElement('div');
  rail.style.cssText = 'height:56px; overflow:auto';
  document.body.appendChild(rail);
  root = createRoot(rail);
});
afterEach(() => {
  act(() => root.unmount());
  rail.remove();
  vi.unstubAllGlobals();
});

describe('navigation panels', () => {
  it.each(['header', 'bottom'] as const)(
    'portals outside the %s scroll rail and restores focus on Escape',
    async (placement) => {
      render(placement);
      const button = trigger();
      expect(button.getAttribute('aria-expanded')).toBe('false');
      act(() => button.click());
      expect(dialog()).not.toBeNull();
      expect(rail.contains(dialog())).toBe(false);
      expect(button.getAttribute('aria-controls')).toBe(dialog()?.id);
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(focused()).toBe('AR');
      press('End');
      expect(focused()).toBe('DE');
      press('ArrowDown');
      expect(focused()).toBe('RU');
      press('ArrowUp');
      expect(focused()).toBe('DE');
      press('Home');
      expect(focused()).toBe('RU');
      press('Escape');
      expect(dialog()).toBeNull();
      expect(button.getAttribute('aria-expanded')).toBe('false');
      await vi.waitFor(() => expect(document.activeElement).toBe(button));
    },
  );

  it('opens at the last option with ArrowUp and closes after activation', async () => {
    render('header');
    trigger().focus();
    press('ArrowUp');
    expect(focused()).toBe('DE');
    act(() => dialog()?.querySelector<HTMLButtonElement>('[data-nav-choice=DE]')?.click());
    expect(dialog()).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger()));
    act(() => trigger().click());
    expect(focused()).toBe('AR');
  });
});

import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { OnecCommand, OnecSeed } from '@dotlearn/contracts';
import { afterEach, expect, it, vi } from 'vitest';
import { OnecStand } from './OnecStand';

const seed: OnecSeed = {
  today: '2026-03-20',
  counterparties: [{ name: 'Мастерская' }],
  products: [{ name: 'Фильтр' }],
  warehouses: [{ name: 'Основной' }],
  receipts: [
    {
      posted: true,
      deletionMark: false,
      counterparty: 'Мастерская',
      warehouse: 'Основной',
      lines: [{ product: 'Фильтр', qty: 10, price: 250 }],
    },
  ],
  sales: [
    {
      posted: true,
      deletionMark: false,
      counterparty: 'Мастерская',
      warehouse: 'Основной',
      lines: [{ product: 'Фильтр', qty: 8, price: 250 }],
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('edits a real receipt form, keeps the old register through refusal, and runs an audit by keyboard', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  function Stand() {
    const [commands, onChange] = useState<OnecCommand[]>([]);
    return createElement(OnecStand, { seed, commands, onChange });
  }
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const click = (label: string) => {
    const target = [...host.querySelectorAll('button')].find(
      (btn) => btn.textContent?.trim() === label,
    );
    if (!target) throw new Error('Missing button ' + label);
    act(() => {
      target.click();
    });
  };
  const enter = (label: string, value: string) => {
    const field = host.querySelector<HTMLInputElement>('input[aria-label="' + label + '"]');
    if (!field) throw new Error('Missing field ' + label);
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, value);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  const surface = (name: string) =>
    host.querySelector('[data-onec-surface="' + name + '"]')?.textContent;
  try {
    act(() => root.render(createElement(Stand)));
    click('Конфигурация');
    enter('Минимальный остаток', '3');
    click('Применить правило');
    click('К реализациям');
    click('000001');
    click('Проверить проведение');
    expect(surface('posting')).toContain('Уменьшите расход на 1');
    click('Перепровести');
    expect(host.querySelector('[role=alert]')?.textContent).toContain('минимум 3');
    click('Изменить');
    enter('Количество в строке 1', '7');
    click('Применить');
    click('Проверить проведение');
    expect(surface('posting')).toContain('Проверка пройдена. Нажмите «Перепровести»');
    expect(surface('workspace')).toContain('Правки не записаны');
    click('Движения');
    expect(surface('register')).toContain('Расход -8');
    click('Перепровести');
    click('Движения');
    expect(surface('register')).toContain('Расход -7');
    expect(surface('workspace')).not.toContain('Правки не записаны');
    click('К остаткам');
    click('Шаблон движений');
    act(() => {
      host
        .querySelector('textarea')
        ?.dispatchEvent(
          new KeyboardEvent('keydown', { bubbles: true, key: 'Enter', ctrlKey: true }),
        );
    });
    expect(surface('query')).toContain('Реализация 000001');
    expect(surface('query')).toContain('-7');
    expect(surface('query')).not.toContain('-8');
  } finally {
    act(() => root.unmount());
  }
});

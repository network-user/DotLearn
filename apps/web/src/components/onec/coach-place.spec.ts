import { describe, expect, it } from 'vitest';

import { dockInView, dockTop, pickLabel } from './coach-place';

describe('pickLabel', () => {
  const sections = ['Главное', 'Справочники', 'Документы', 'Отчёты', 'Конфигурация'];

  it('picks the quoted section button instead of the whole panel', () => {
    expect(pickLabel('Откройте «Справочники»', sections)).toBe('Справочники');
  });

  it('keeps the whole panel when the title names no button', () => {
    expect(pickLabel('Откройте список контрагентов', sections)).toBeNull();
  });

  it('matches the command even when the title inflects it', () => {
    expect(
      pickLabel('Откройте список контрагентов', ['Номенклатура', 'Контрагенты', 'Склады']),
    ).toBe('Контрагенты');
  });

  it('does not treat a name the user must type as a button', () => {
    expect(pickLabel('Создайте «ООО Ромашка»', ['Создать', 'Записать и закрыть'])).toBeNull();
  });
});

describe('dockTop', () => {
  it('sits on the bottom when the target is the top rail', () => {
    expect(dockTop(640, 120, { x: 0, y: 8, width: 180, height: 48 })).toBe(512);
  });

  it('moves above a target that occupies the bottom', () => {
    expect(dockTop(640, 120, { x: 40, y: 520, width: 200, height: 44 })).toBe(392);
  });
});

describe('dockInView', () => {
  it('keeps the hint in the visible part of a tall stand', () => {
    expect(dockInView(200, 900, 800, 100, { x: 0, y: 8, width: 120, height: 44 })).toBe(484);
  });

  it('stays at the bottom of the screen when the stand starts higher up', () => {
    expect(dockInView(80, 700, 800, 100, { x: 0, y: 8, width: 120, height: 44 }, 16)).toBe(592);
  });
});

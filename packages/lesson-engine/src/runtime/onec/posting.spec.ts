import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { OnecCommand, OnecLabExercise, OnecSeed } from '@dotlearn/contracts';
import { applyOnecCommand, onecBalances, onecMovements, replayOnec } from './state';
import { gradeOnecSession } from './grade';

const seed = OnecSeed.parse({
  today: '2026-03-20',
  counterparties: [{ name: 'Мастерская' }],
  products: [{ name: 'Фильтр' }, { name: 'Лампа' }],
  warehouses: [{ name: 'Основной' }, { name: 'Запасной' }],
  receipts: [
    {
      posted: true,
      counterparty: 'Мастерская',
      warehouse: 'Основной',
      lines: [{ product: 'Фильтр', qty: 10, price: 250 }],
    },
  ],
  sales: [
    {
      posted: true,
      counterparty: 'Мастерская',
      warehouse: 'Основной',
      lines: [{ product: 'Фильтр', qty: 8, price: 250 }],
    },
  ],
});
const base: OnecCommand[] = [
  { op: 'set-stock-floor', qty: 3 },
  { op: 'open-sale', id: 'sale-1' },
];
const query: OnecCommand = {
  op: 'run-query',
  text: 'ВЫБРАТЬ Регистратор, Количество ИЗ Движения ГДЕ Вид = "Расход"',
};
const run = (...commands: OnecCommand[]) => replayOnec(seed, commands);

describe('posting desk', () => {
  it('uses the saved recorder, not the current edit, and refuses an unsafe change atomically', () => {
    const failed = run(...base, { op: 'check-posting' });
    expect(failed.postingCheck).toMatchObject({
      code: 'stock-floor',
      impact: [{ before: 2, previous: -8, proposed: -8, after: 2, minimum: 3 }],
    });
    expect(() => applyOnecCommand(failed, { op: 'post-sale' })).toThrow('Уменьшите расход на 1');
    expect(onecBalances(failed)[0]?.qty).toBe(2);
    const proposed = applyOnecCommand(failed, { op: 'set-line-qty', index: 0, qty: 7 });
    expect(proposed.postingCheck).toBeNull();
    expect(onecMovements(proposed).map((r) => r.qty)).toEqual([10, -8]);
    const preview = applyOnecCommand(proposed, { op: 'check-posting' });
    expect(preview.postingCheck).toMatchObject({
      code: 'ok',
      impact: [{ before: 2, previous: -8, proposed: -7, after: 3 }],
    });
    expect(preview.sales).toBe(proposed.sales);
    expect(applyOnecCommand(preview, query).lastQuery?.rows).toEqual([
      { Регистратор: 'Реализация 000001', Количество: -8 },
    ]);
    const posted = applyOnecCommand(preview, { op: 'post-sale' });
    expect(onecBalances(posted)).toEqual([
      { warehouseName: 'Основной', productName: 'Фильтр', qty: 3, sum: 750 },
    ]);
    expect(onecMovements(posted)).toEqual(
      onecMovements(applyOnecCommand(posted, { op: 'post-sale' })),
    );
    expect(applyOnecCommand(posted, query).lastQuery?.rows).toEqual([
      { Регистратор: 'Реализация 000001', Количество: -7 },
    ]);
    const cleared = applyOnecCommand(posted, { op: 'unpost-sale' });
    expect(onecMovements(cleared)).toHaveLength(1);
    expect(onecBalances(cleared)[0]?.qty).toBe(10);
  });

  it('protects the old dimension on changing warehouse, removing or reducing a receipt', () => {
    const receipt = run({ op: 'open-receipt', id: 'receipt-1' });
    expect(() => applyOnecCommand(receipt, { op: 'unpost-receipt' })).toThrow('Не хватает 8');
    const changed = applyOnecCommand(receipt, {
      op: 'set-receipt-field',
      field: 'warehouse',
      value: 'Запасной',
    });
    const preview = applyOnecCommand(changed, { op: 'check-posting' });
    expect(preview.postingCheck).toMatchObject({
      code: 'negative-stock',
      impact: [
        { warehouseName: 'Основной', before: 2, previous: 10, proposed: 0, after: -8 },
        { warehouseName: 'Запасной', before: 0, previous: 0, proposed: 10, after: 10 },
      ],
    });
    expect(() => applyOnecCommand(changed, { op: 'post-receipt' })).toThrow('Основной');
    const less = applyOnecCommand(receipt, { op: 'set-line-qty', index: 0, qty: 7 });
    expect(() => applyOnecCommand(less, { op: 'post-receipt' })).toThrow('Не хватает 1');
    expect(onecMovements(less).map((r) => r.qty)).toEqual([10, -8]);
  });
  it('groups repeat lines, allows equality with the lower bound and keeps their numbers', () => {
    const packed = run(
      ...base,
      { op: 'set-line-qty', index: 0, qty: 4 },
      { op: 'add-sale-line', product: 'Фильтр', qty: 3, price: 100 },
      { op: 'post-sale' },
    );
    expect(onecBalances(packed)[0]?.qty).toBe(3);
    expect(
      onecMovements(packed)
        .filter((r) => r.kind === 'sale')
        .map((r) => r.line),
    ).toEqual([1, 2]);
    const more = applyOnecCommand(packed, { op: 'set-line-qty', index: 1, qty: 4 });
    expect(() => applyOnecCommand(more, { op: 'post-sale' })).toThrow('минимум 3');
  });
  it('ignores a deletion mark until unposting, invalidates the query after a real change', () => {
    const marked = run({ op: 'open-sale', id: 'sale-1' }, { op: 'toggle-mark-doc' }, query);
    expect(marked.lastQuery?.rows).toHaveLength(1);
    const cleared = applyOnecCommand(marked, { op: 'unpost-sale' });
    expect(cleared.lastQuery).toBeNull();
    expect(applyOnecCommand(cleared, query).lastQuery?.rows).toEqual([]);
  });
  it('validates input on empty rows and excludes any scripting dialect', () => {
    const blank = OnecSeed.parse({ today: seed.today });
    for (const text of [
      'ВЫБРАТЬ * ИЗ Движения ГДЕ Ошибка = Да',
      'ВЫБРАТЬ * ИЗ Движения;ОДИН',
      'Выполнить("x")',
    ]) {
      expect(() => replayOnec(blank, [{ op: 'run-query', text }])).toThrow();
    }
    for (const qty of [-1, 0.5, Infinity, 1_000_001]) {
      expect(OnecCommand.safeParse({ op: 'set-stock-floor', qty }).success).toBe(false);
      expect(() => run({ op: 'set-stock-floor', qty })).toThrow();
    }
    expect(OnecCommand.safeParse({ op: 'set-stock-floor', qty: 1, script: 'x' }).success).toBe(
      false,
    );
    expect(() => run(...base, { op: 'set-line-qty', index: 1, qty: 9 })).toThrow('Нет строки');
  });
  it('requires both failed and successful rehearsals in the actual graded scenario', () => {
    const data = parse(
      readFileSync(
        new URL(
          '../../../../../topics/onec-workbench/exercises/04-posting.ru.yaml',
          import.meta.url,
        ),
        'utf8',
      ),
    ) as { exercises: unknown[] };
    const labs = data.exercises.map((row) => OnecLabExercise.parse(row));
    expect(labs).toHaveLength(3);
    for (const lab of labs) expect(gradeOnecSession(lab, lab.solution).ok).toBe(true);
    const test = labs.find((item) => item.id === 'onec-reserve-rule');
    if (!test) throw new Error('Expected stock floor exercise');
    const skipped = gradeOnecSession(
      test,
      test.solution.filter((cmd) => cmd.op !== 'check-posting'),
    );
    expect(skipped.ok).toBe(false);
    expect(skipped.goals.every((item) => item.ok)).toBe(true);
    expect(skipped.steps.filter((item) => !item.ok).map((step) => step.id)).toEqual([
      'refusal',
      'dry-run',
    ]);
  });
});

import { useEffect, useId, useRef, useState } from 'react';
import type { PostingCheck, StockMovement } from '@dotlearn/lesson-engine';
import { onecCmdClass, onecCmdPrimary, onecFieldClass } from './stand-layout';

const units = (qty: number) => qty.toLocaleString('ru-RU', { maximumFractionDigits: 9 });
const signed = (qty: number) => (qty > 0 ? '+' : '') + units(qty);

export const StockRule = ({
  minimum,
  onApply,
  onSales,
}: {
  minimum: number;
  onApply: (qty: number) => boolean;
  onSales: () => void;
}) => {
  const minimumId = useId();
  const [value, setValue] = useState(String(minimum));
  const parsed = Number(value.trim());
  const valid = /^\d+$/.test(value.trim()) && parsed <= 1_000_000;
  const changed = !valid || parsed !== minimum;
  return (
    <form
      data-onec-surface="designer"
      className="m-3 grid min-w-0 gap-3 rounded-xl border border-[#d6ded9] bg-[#f5faf7] p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && onApply(parsed)) setValue(String(parsed));
      }}
    >
      <div>
        <h3 className="font-semibold text-[#214d47]">Учебный конфигуратор · Реализация товаров</h3>
        <p className="mt-1 text-[13px] text-[#425451]">
          После продажи каждого товара на его складе должно остаться не меньше заданного количества.
          Новое правило действует при следующем проведении. Старые движения не изменятся.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={minimumId} className="grid min-w-0 flex-1 basis-36 gap-1">
          <span className="font-medium">Минимальный остаток</span>
          <input
            id={minimumId}
            aria-label="Минимальный остаток"
            aria-invalid={!valid}
            className={onecFieldClass + ' focus-visible:ring-2 focus-visible:ring-[#087769]'}
            value={value}
            maxLength={7}
            inputMode="numeric"
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className={onecCmdPrimary + ' disabled:opacity-60'}
          disabled={!changed || !valid}
        >
          Применить правило
        </button>
      </div>
      {!valid ? (
        <p role="alert" className="text-[#8a341c]">
          Введите целое число от 0 до 1 000 000.
        </p>
      ) : null}
      <p
        className="rounded-lg bg-[#183a37] px-3 py-2 font-mono text-[13px] text-[#f4fff5]"
        role="status"
      >
        Если остаток после расхода &lt; {units(minimum)}, отказать в проведении.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-[#425451]">Модель условия без выполнения кода 1С.</span>
        <button type="button" className={onecCmdClass} onClick={onSales} disabled={changed}>
          К реализациям
        </button>
      </div>
    </form>
  );
};

export const PostingPreview = ({ check }: { check: PostingCheck }) => (
  <section
    className={
      'm-3 space-y-2 rounded-xl border p-3 ' +
      (check.code === 'ok'
        ? 'border-[#94c5ad] bg-[#effbf3] text-[#164932]'
        : 'border-[#f2b89e] bg-[#fff4ee] text-[#7b351c]')
    }
    data-onec-surface="posting"
    aria-live="polite"
  >
    <h3 className="font-semibold">Пробное проведение · без записи</h3>
    <p>{check.message}</p>
    {check.impact.map((row, index) => (
      <div key={index} className="grid gap-1 rounded-lg bg-white/70 px-3 py-2 text-[#243739]">
        <p className="break-words font-medium">
          {row.productName} · {row.warehouseName}
        </p>
        <div className="grid grid-cols-2 gap-2 text-[13px] tabular-nums group-data-[tier=wide]/stand:grid-cols-4">
          <span>
            Сейчас <b>{units(row.before)}</b>
          </span>
          <span>
            Старое движение <b>{signed(row.previous)}</b>
          </span>
          <span>
            Новое движение <b>{signed(row.proposed)}</b>
          </span>
          <span>
            Будет <b>{units(row.after)}</b>
          </span>
        </div>
        {row.previous !== 0 ? (
          <p className="text-[12px]">Предыдущее движение заменится новым, а не сложится с ним.</p>
        ) : null}
      </div>
    ))}
  </section>
);

export const RegisterRows = ({
  moves,
  onOpen,
}: {
  moves: StockMovement[];
  onOpen?: (row: StockMovement) => void;
}) => (
  <section className="min-w-0 border-y border-[#e4e4e4] p-3" data-onec-surface="register">
    <h3 className="font-semibold">Движения · Товары на складах</h3>
    <p className="mt-1 text-[13px] text-[#526365]">
      {onOpen
        ? 'Откройте регистратор, чтобы проверить документ.'
        : 'Здесь только проведённые строки. Правки черновика не попадают в регистр.'}
    </p>
    {moves.length === 0 ? (
      <p className="mt-2 text-[#555]">Движений нет. Документ нужно провести.</p>
    ) : (
      <ul className="mt-2 divide-y divide-[#e4e4e4]">
        {moves.map((row) => (
          <li
            key={row.recorderId + '-' + row.line}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2"
          >
            <div className="min-w-0 flex-1 basis-36">
              {onOpen ? (
                <button
                  type="button"
                  className="min-h-10 text-left font-semibold text-[#085e64] underline underline-offset-2"
                  onClick={() => onOpen(row)}
                >
                  {row.registrar}
                </button>
              ) : (
                <span className="font-semibold">{row.registrar}</span>
              )}
              <p className="break-words text-[13px] text-[#526365]">
                Строка {row.line} · {row.productName} · {row.warehouseName}
              </p>
            </div>
            <div className="tabular-nums">
              <strong className={row.kind === 'sale' ? 'text-[#8a341c]' : 'text-[#14694c]'}>
                {row.kind === 'sale' ? 'Расход' : 'Приход'} {signed(row.qty)}
              </strong>
              <p className="text-[13px] text-[#526365]">Сумма {signed(row.sum)}</p>
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export const DocLines = ({
  lines,
  onChange,
  onRemove,
  onEditing,
}: {
  lines: { productName: string; qty: number; price: number }[];
  onEditing: (active: boolean) => void;
  onChange: (index: number, qty: number) => boolean;
  onRemove: (index: number) => void;
}) => {
  const quantityId = useId();
  const editField = useRef<HTMLInputElement>(null);
  const [editing, update] = useState<{ index: number; value: string } | null>(null);
  useEffect(() => {
    if (editing?.index !== undefined) {
      editField.current?.focus();
      editField.current?.select();
    }
  }, [editing?.index]);
  const setEditing = (next: typeof editing) => {
    update(next);
    onEditing(next !== null);
  };
  const number = Number(editing?.value.trim().replace(',', '.'));
  const valid = Number.isFinite(number) && number > 0;
  return (
    <ol className="divide-y divide-[#e4e4e4]">
      {lines.map((line, index) => (
        <li key={index} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
          <div className="min-w-0 flex-1 basis-36">
            <p className="break-words font-semibold">{line.productName}</p>
            <p className="text-[13px] tabular-nums text-[#405456]">
              {units(line.qty)} × {units(line.price)} = {units(line.qty * line.price)}
            </p>
          </div>
          {editing?.index === index ? (
            <form
              className="flex max-w-full flex-wrap items-end gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                if (valid && onChange(index, number)) setEditing(null);
              }}
            >
              <label htmlFor={quantityId} className="grid w-32 gap-1 text-[13px]">
                Количество
                <input
                  id={quantityId}
                  ref={editField}
                  aria-label={'Количество в строке ' + (index + 1)}
                  inputMode="decimal"
                  aria-invalid={!valid}
                  className={onecFieldClass + ' focus-visible:ring-2 focus-visible:ring-[#087769]'}
                  value={editing.value}
                  onChange={(event) => setEditing({ index, value: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setEditing(null);
                  }}
                />
              </label>
              <button type="submit" disabled={!valid} className={onecCmdPrimary}>
                Применить
              </button>
              <button type="button" className={onecCmdClass} onClick={() => setEditing(null)}>
                Отмена
              </button>
              {!valid ? (
                <p role="alert" className="basis-full text-[#8a341c]">
                  Нужно количество больше нуля.
                </p>
              ) : null}
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={onecCmdClass}
                onClick={() => setEditing({ index, value: String(line.qty) })}
                aria-label={'Изменить количество в строке ' + (index + 1)}
              >
                Изменить
              </button>
              <button
                type="button"
                className="min-h-11 text-[#8a341c] group-data-[tier=wide]/stand:min-h-8"
                onClick={() => {
                  setEditing(null);
                  onRemove(index);
                }}
              >
                Удалить
              </button>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
};

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

import { buttonLabel, dockInView, pickLabel, type CoachRect } from './coach-place';

interface OnecCoachProps {
  rootRef: RefObject<HTMLElement | null>;
  title: string;
  body: string;
  index: number;
  total: number;
  revision: string;
  onClose?: (() => void) | undefined;
  closeLabel?: string | undefined;
}

const pickTarget = (root: HTMLElement, title: string): Element | null => {
  const focus = root.querySelector('[data-onec-focus]');
  if (!focus) return null;
  const buttons = [...focus.querySelectorAll('button')];
  const labels = buttons.map((button) => buttonLabel(button.textContent ?? ''));
  const wanted = pickLabel(title, labels);
  if (!wanted) return focus;
  return buttons[labels.indexOf(wanted)] ?? focus;
};

export const OnecCoach = ({
  rootRef,
  title,
  body,
  index,
  total,
  revision,
  onClose,
  closeLabel,
}: OnecCoachProps) => {
  const [open, setOpen] = useState(true);
  const [box, setBox] = useState<CoachRect | null>(null);
  const [frameHeight, setFrameHeight] = useState(0);
  const [barHeight, setBarHeight] = useState(120);
  const [view, setView] = useState({ top: 0, height: 0, inset: 8 });
  const barRef = useRef<HTMLDivElement>(null);
  const seenTarget = useRef<Element | null>(null);

  useEffect(() => {
    setOpen(true);
  }, [index, title]);

  useLayoutEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    if (!root) return;

    const measure = (): void => {
      const host = root.getBoundingClientRect();
      setFrameHeight((prev) => (prev === host.height ? prev : host.height));
      const bar = barRef.current?.offsetHeight ?? 0;
      if (bar > 0) setBarHeight((prev) => (prev === bar ? prev : bar));
      const inset = window.innerWidth < 768 ? 88 : 8;
      const nextView = { top: host.top, height: window.innerHeight, inset };
      setView((prev) =>
        prev.top === nextView.top &&
        prev.height === nextView.height &&
        prev.inset === nextView.inset
          ? prev
          : nextView,
      );
      const node = pickTarget(root, title);
      if (!node) {
        seenTarget.current = null;
        setBox((prev) => (prev === null ? prev : null));
        return;
      }
      const rect = node.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) {
        setBox((prev) => (prev === null ? prev : null));
        return;
      }
      const next = {
        x: rect.left - host.left,
        y: rect.top - host.top,
        width: rect.width,
        height: rect.height,
      };
      setBox((prev) =>
        prev &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
      const hostOnScreen = host.bottom > 80 && host.top < window.innerHeight - 80;
      const targetOnScreen = rect.top >= 72 && rect.bottom <= window.innerHeight - 96;
      if (hostOnScreen && node !== seenTarget.current && !targetOnScreen) {
        seenTarget.current = node;
        node.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(root);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-onec-focus'],
    });
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    root.addEventListener('scroll', measure, true);
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      root.removeEventListener('scroll', measure, true);
    };
  }, [rootRef, revision, title, index, open]);

  const barTop = dockInView(view.top, frameHeight, view.height, barHeight, box, view.inset);
  const stepLabel = `Шаг ${index + 1} из ${total}`;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {open ? (
        <>
          {box ? (
            <div
              className="absolute rounded-sm"
              style={{
                left: box.x - 4,
                top: box.y - 4,
                width: box.width + 8,
                height: box.height + 8,
                boxShadow: '0 0 0 3px #c65c12, 0 0 0 9999px rgba(32, 26, 12, 0.78)',
              }}
            />
          ) : (
            <div className="absolute inset-0 bg-[rgba(32,26,12,0.78)]" />
          )}
          <div
            ref={barRef}
            role="note"
            className="pointer-events-auto absolute overflow-auto rounded-md border border-[#e4d48a] bg-white text-[#1f1f1f] shadow-float"
            style={{ left: 8, right: 8, top: barTop, maxHeight: '9rem' }}
          >
            <div className="border-l-4 border-[#f8d20a] px-3 py-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-[11px] text-[#6b5a28]">{stepLabel}</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-11 items-center text-sm text-[#6b5a28] underline-offset-2 hover:underline"
                >
                  Скрыть
                </button>
                {onClose ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-11 items-center text-sm text-[#6b5a28] underline-offset-2 hover:underline"
                  >
                    {closeLabel ?? 'Закрыть'}
                  </button>
                ) : null}
              </div>
              <p className="text-sm font-semibold leading-snug">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-[#3a3a3a]">{body}</p>
            </div>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto absolute bottom-2 left-1/2 inline-flex min-h-11 -translate-x-1/2 items-center rounded-full border border-[#e4d48a] bg-white px-4 text-sm font-medium text-[#1f1f1f] shadow-float"
        >
          Подсказка · {stepLabel}
        </button>
      )}
    </div>
  );
};

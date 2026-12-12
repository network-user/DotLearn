import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import './navigation-panel.css';

type NavigationPanelProps = {
  title: string;
  trigger: ReactElement;
  children: (close: () => void) => ReactNode;
  placement?: 'header' | 'bottom';
};

const choices = (panel: HTMLElement) =>
  Array.from(panel.querySelectorAll<HTMLElement>('[data-nav-choice]:not(:disabled)'));

const moveFocus = (event: KeyboardEvent<HTMLDivElement>): void => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const { key } = event;
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
  const items = choices(event.currentTarget);
  if (!items.length) return;
  event.preventDefault();
  const current = items.findIndex((item) => item === document.activeElement);
  const next =
    key === 'Home'
      ? 0
      : key === 'End'
        ? items.length - 1
        : key === 'ArrowDown'
          ? (current + 1) % items.length
          : current <= 0
            ? items.length - 1
            : current - 1;
  items[next]?.focus();
};

// The header is both a sticky glass stacking context and a horizontal scroll rail.
// Keep only the trigger inside it. Radix owns dismissal, outside interactions and
// focus restoration; the panel itself is clipped only by the viewport.
export const NavigationPanel = ({
  title,
  trigger,
  children,
  placement = 'header',
}: NavigationPanelProps) => {
  const { t } = useTranslation('topic');
  const [open, setOpen] = useState(false);
  const [center, setCenter] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const startAtEnd = useRef(false);
  const bottom = placement === 'bottom';

  const position = () => {
    const rect = button.current?.getBoundingClientRect();
    if (rect) setCenter(Math.round(rect.left + rect.width / 2));
  };
  const change = (next: boolean) => {
    if (next) position();
    else startAtEnd.current = false;
    setOpen(next);
  };
  useEffect(() => {
    if (!open) return;
    const resize = () => {
      if (!button.current?.getClientRects().length) setOpen(false);
      else position();
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [open]);

  return (
    <Dialog.Root modal={bottom} open={open} onOpenChange={change}>
      <Dialog.Trigger
        ref={button}
        asChild
        onKeyDown={(event) => {
          if (open || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          startAtEnd.current = event.key === 'ArrowUp';
          change(true);
        }}
      >
        {trigger}
      </Dialog.Trigger>
      <Dialog.Portal>
        {bottom && <Dialog.Overlay className="dl-nav-shade" />}
        <Dialog.Content
          ref={panel}
          className="dl-nav-panel"
          data-placement={placement}
          style={{
            left:
              'clamp(var(--dl-left), calc(' +
              center +
              'px - var(--dl-width) / 2), calc(100% - var(--dl-right) - var(--dl-width)))',
          }}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            if (!panel.current) return;
            const items = choices(panel.current);
            const first = startAtEnd.current
              ? items.at(-1)
              : (items.find((item) => item.getAttribute('aria-pressed') === 'true') ?? items[0]);
            if (first) {
              event.preventDefault();
              first.focus();
            }
          }}
          onKeyDown={moveFocus}
        >
          <div className="dl-nav-panel-title">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label={t('highlight.close')} type="button">
              <X size={18} aria-hidden />
            </Dialog.Close>
          </div>
          <div className="dl-nav-choices">{children(() => change(false))}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

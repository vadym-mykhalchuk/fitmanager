import { type ReactNode, useEffect, useRef } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { CoachScheduleSlotPayload } from '../../shared/types';
import { cardClass, weekdayLabelsShort } from './utils';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const getFocusableElements = (element: HTMLElement | null): HTMLElement[] => {
  if (!element) {
    return [];
  }

  return Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (item) => !item.hasAttribute('disabled') && item.getAttribute('aria-hidden') !== 'true',
  );
};

export function Modal({
  children,
  onClose,
  closeOnBackdrop,
  label = 'Діалогове вікно',
}: {
  children: ReactNode;
  onClose?: () => void;
  closeOnBackdrop?: boolean;
  label?: string;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const dialog = dialogRef.current;
    const focusables = getFocusableElements(dialog);
    (focusables[0] ?? dialog)?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onClose) {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const elements = getFocusableElements(dialogRef.current);
      if (!elements.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const firstElement = elements[0];
      const lastElement = elements[elements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        const shouldClose = closeOnBackdrop ?? Boolean(onClose);
        if (shouldClose && onClose && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className="w-full max-w-full outline-none">
        {children}
      </div>
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-6 py-4">
        <h3 className="text-lg font-black uppercase tracking-tight text-white">{title}</h3>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = 'Підтвердити',
  cancelLabel = 'Скасувати',
  tone = 'danger',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <Modal onClose={onCancel} label={title}>
      <div className="mx-auto w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight text-white">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{message}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Закрити підтвердження" className="text-zinc-500 hover:text-white">
            <X size={22} />
          </button>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-zinc-700 px-4 py-3 text-xs font-black uppercase tracking-widest text-white"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={[
              'flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-widest',
              tone === 'danger' ? 'bg-red-500 text-white' : 'bg-lime-400 text-zinc-950',
            ].join(' ')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function CoachScheduleEditor({
  scheduleSlots,
  onUpdateSlot,
  onAddSlot,
  onRemoveSlot,
}: {
  scheduleSlots: CoachScheduleSlotPayload[];
  onUpdateSlot: (index: number, key: keyof CoachScheduleSlotPayload, value: string | number) => void;
  onAddSlot: () => void;
  onRemoveSlot: (index: number) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Розклад</p>
        <button type="button" onClick={onAddSlot} className="text-xs font-black uppercase tracking-widest text-lime-400">
          Додати слот
        </button>
      </div>

      {scheduleSlots.map((slot, index) => (
        <div key={`${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}-${index}`} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
          <select
            value={slot.dayOfWeek}
            onChange={(event) => onUpdateSlot(index, 'dayOfWeek', Number(event.target.value))}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
          >
            {Object.entries(weekdayLabelsShort).map(([day, label]) => (
              <option key={day} value={day}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="time"
            value={slot.startTime}
            onChange={(event) => onUpdateSlot(index, 'startTime', event.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
          />
          <input
            type="time"
            value={slot.endTime}
            onChange={(event) => onUpdateSlot(index, 'endTime', event.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
          />
          <button type="button" onClick={() => onRemoveSlot(index)} aria-label="Видалити слот розкладу" className="text-zinc-500 hover:text-red-400">
            <X size={18} />
          </button>
        </div>
      ))}

      {!scheduleSlots.length && (
        <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-950/60 px-4 py-4 text-sm font-bold text-zinc-500">
          Розклад порожній. Додай слот, якщо хочеш показати доступні години коуча.
        </div>
      )}
    </div>
  );
}

export function FullscreenLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-100">
      <div className="text-center">
        <p className="text-lg font-black uppercase tracking-widest text-white">Підключення до SQLite</p>
        <p className="mt-3 text-sm font-bold uppercase tracking-widest text-zinc-500">Завантажую дані з API...</p>
      </div>
    </div>
  );
}

export function FullscreenError({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
        <AlertCircle size={42} className="mx-auto mb-4 text-red-400" />
        <h1 className="text-2xl font-black uppercase tracking-tight text-white">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-zinc-400">{message}</p>
        {action}
      </div>
    </div>
  );
}

export function ContentError({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
      <AlertCircle size={38} className="mx-auto mb-4 text-red-400" />
      <h2 className="text-2xl font-black uppercase tracking-tight text-white">{title}</h2>
      <p className="mt-4 text-sm leading-6 text-zinc-400">{message}</p>
      {action}
    </div>
  );
}

export function MissingEntityModal({
  title,
  message,
  onClose,
}: {
  title: string;
  message: string;
  onClose: () => void;
}) {
  return (
    <Modal onClose={onClose} label={title}>
      <div className="mx-auto w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-black uppercase tracking-tight text-white">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{message}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Закрити картку" className="text-zinc-500 hover:text-white">
            <X size={24} />
          </button>
        </div>
      </div>
    </Modal>
  );
}

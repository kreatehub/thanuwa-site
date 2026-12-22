import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { useDialog } from './focus';

/** Centered dialog (welcome, settings) with focus trap, Escape and click-outside to close. */
export function Modal({
  id,
  open,
  onClose,
  labelledBy,
  boxId,
  closeOnBackdrop = false,
  children,
}: {
  id: string;
  open: boolean;
  onClose?: () => void;
  labelledBy: string;
  boxId?: string;
  closeOnBackdrop?: boolean;
  children: ComponentChildren;
}) {
  const box = useRef<HTMLDivElement>(null);
  useDialog(box, open, onClose);
  if (!open) return <div class="modal" id={id} />;
  return (
    <div
      class="modal on"
      id={id}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div class="mbox" id={boxId} ref={box} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}

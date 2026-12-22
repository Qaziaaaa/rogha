import {useEffect} from 'react';
import {Trash2, X} from 'lucide-react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  itemName: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  itemName,
  description,
  confirmLabel = 'Delete',
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!open || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="rogha-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#241309]/70 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        className="rogha-sheet-panel clay-surface w-full max-w-md rounded-b-none rounded-t-[24px] px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 sm:rounded-[18px] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag handle indicator */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D6C3A5] sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6BEB8] bg-[#FBF0EE] text-[#963322]">
            <Trash2 className="h-5 w-5" />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#755E4D] transition-colors hover:bg-[#EFE4D0] hover:text-[#3D2112] disabled:opacity-40"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        <h3
          id="confirm-delete-title"
          className="mt-4 font-serif text-xl font-bold text-[#3D2112]"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#5C3723]">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-[#2C170B]">"{itemName}"</span>? {description}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="clay-btn-secondary inline-flex min-h-[46px] items-center justify-center px-4 text-sm font-semibold disabled:opacity-50 sm:min-h-[42px] sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-[#963322] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#7D2819] disabled:opacity-60 sm:min-h-[42px] sm:text-xs"
          >
            <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span>{busy ? 'Deleting...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

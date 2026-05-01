import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export default function Modal({ isOpen, onClose, title, children }) {
  const { t } = useTranslation();
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      console.log('[Modal] Calling showModal() for title:', title);
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) {
        console.log('[Modal] Calling close()');
        dialog.close();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose?.();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="rounded-xl shadow-xl p-0 w-full max-w-md backdrop:bg-black/50"
    >
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-surface-900">{title}</h2>
          <button
            onClick={onClose}
            type="button"
            className="p-1 rounded-lg text-surface-500 hover:text-surface-700 hover:bg-surface-100
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500
                       transition-colors duration-200"
            aria-label={t('common.close')}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

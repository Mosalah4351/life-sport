import { useEffect } from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';

/**
 * Toast — lightweight inline success/error notification.
 * Auto-dismisses after `duration` ms. Pass `show=false` to hide.
 *
 * Usage:
 *   const [toast, setToast] = useState(null);
 *   // show:  setToast({ type: 'success', message: 'Saved!' });
 *   // clear: setToast(null);
 *
 *   <Toast toast={toast} onClose={() => setToast(null)} />
 */
export default function Toast({ toast, onClose, duration = 3000 }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex items-center gap-3 px-4 py-3 rounded-xl border shadow-sm text-sm font-medium',
        isSuccess
          ? 'bg-green-50 border-green-200 text-green-800'
          : 'bg-red-50 border-red-200 text-red-800',
      ].join(' ')}
    >
      {isSuccess
        ? <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
        : <XCircle className="w-4 h-4 text-red-600 shrink-0" />
      }
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        className="p-0.5 rounded hover:bg-black/10 transition-colors"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

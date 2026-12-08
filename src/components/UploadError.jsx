import { useEffect, useRef } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

const TITLES = {
  network: 'Connection problem',
  timeout: 'Upload timed out',
  not_configured: 'Upload service unavailable',
  http: 'Upload failed',
  invalid_response: 'Submission not confirmed',
  workflow: 'Document could not be stored',
};

export default function UploadError({ error, onRetry, onDismiss, retryLabel = 'Retry upload' }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
  }, [error]);

  const title = TITLES[error.type] || 'Upload failed';

  return (
    <div className="alert alert--error" role="alert" tabIndex={-1} ref={ref}>
      <AlertTriangle size={20} className="alert__icon" aria-hidden="true" />
      <div className="alert__body">
        <p className="alert__title">{title}</p>
        <p className="alert__message">{error.message}</p>
        <p className="alert__message alert__message--muted">
          {error.details?.partial
            ? 'Files marked "Uploaded" are saved and will not be sent again.'
            : 'Your files and details have been kept.'}
        </p>
        <div className="alert__actions">
          {error.retryable !== false && onRetry && (
            <button type="button" className="button button--secondary button--small" onClick={onRetry}>
              <RotateCcw size={16} aria-hidden="true" />
              {retryLabel}
            </button>
          )}
          {onDismiss && (
            <button type="button" className="text-button" onClick={onDismiss}>
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

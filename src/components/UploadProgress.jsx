import { Loader2 } from 'lucide-react';

/**
 * Shows upload status. A percentage is only displayed when the browser
 * reports measurable progress; otherwise an indeterminate bar is shown.
 */
export default function UploadProgress({ fileName, phase = 'uploading', percent = null, onCancel }) {
  const isProcessing = phase === 'processing';
  const hasPercent = !isProcessing && Number.isFinite(percent);
  const title = isProcessing ? 'Processing your submission...' : 'Uploading your document securely...';
  const detail = isProcessing
    ? 'Your file has been sent. Waiting for confirmation that it was stored.'
    : fileName;

  return (
    <div className="upload-progress" role="status" aria-live="polite">
      <div className="upload-progress__header">
        <Loader2 size={20} className="spin upload-progress__spinner" aria-hidden="true" />
        <div className="upload-progress__text">
          <p className="upload-progress__title">{title}</p>
          {detail && (
            <p className="upload-progress__detail" title={detail}>
              {detail}
            </p>
          )}
        </div>
        {hasPercent && <span className="upload-progress__percent">{percent}%</span>}
      </div>

      <div
        className={`progress ${hasPercent ? '' : 'progress--indeterminate'}`}
        role="progressbar"
        aria-label={title}
        aria-valuemin={hasPercent ? 0 : undefined}
        aria-valuemax={hasPercent ? 100 : undefined}
        aria-valuenow={hasPercent ? percent : undefined}
      >
        <div className="progress__bar" style={hasPercent ? { width: `${percent}%` } : undefined} />
      </div>

      {onCancel && !isProcessing && (
        <button type="button" className="text-button upload-progress__cancel" onClick={onCancel}>
          Cancel upload
        </button>
      )}
    </div>
  );
}

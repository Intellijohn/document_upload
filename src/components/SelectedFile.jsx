import { AlertCircle, CheckCircle2, Clock, Loader2, X } from 'lucide-react';
import { formatFileSize } from '../utils/format.js';
import { describeFile } from '../utils/fileType.js';

/** Status line under the file name, one per upload state. */
function FileStatus({ item }) {
  switch (item.status) {
    case 'uploading':
      return (
        <span className="selected-file__status is-active">
          <Loader2 size={14} className="spin" aria-hidden="true" />
          {Number.isFinite(item.percent) ? `Uploading ${item.percent}%` : 'Uploading...'}
        </span>
      );
    case 'processing':
      return (
        <span className="selected-file__status is-active">
          <Loader2 size={14} className="spin" aria-hidden="true" />
          Saving...
        </span>
      );
    case 'queued':
      return (
        <span className="selected-file__status">
          <Clock size={14} aria-hidden="true" />
          Waiting...
        </span>
      );
    case 'success':
      return (
        <span className="selected-file__status is-success">
          <CheckCircle2 size={14} aria-hidden="true" />
          Uploaded
        </span>
      );
    case 'error':
      return (
        <span className="selected-file__status is-error" title={item.error?.message}>
          <AlertCircle size={14} aria-hidden="true" />
          Not uploaded
        </span>
      );
    default:
      return (
        <span className="selected-file__status is-success">
          <CheckCircle2 size={14} aria-hidden="true" />
          Ready to upload
        </span>
      );
  }
}

export default function SelectedFile({ item, disabled = false, onRemove }) {
  const { file } = item;
  const { icon: Icon, tone, badge } = describeFile(file);
  const isActive = item.status === 'uploading' || item.status === 'processing';
  const isDone = item.status === 'success';
  const percent = item.status === 'uploading' && Number.isFinite(item.percent) ? item.percent : null;

  return (
    <div className={`selected-file selected-file--${item.status}`}>
      <span className={`selected-file__icon tone-${tone}`} aria-hidden="true">
        <Icon size={24} strokeWidth={1.75} />
        <span className="selected-file__badge">{badge}</span>
      </span>

      <div className="selected-file__info">
        <p className="selected-file__name" title={file.name}>
          {file.name}
        </p>
        <p className="selected-file__meta">
          <span>{formatFileSize(file.size)}</span>
          <FileStatus item={item} />
        </p>
        {item.status === 'error' && item.error?.message && (
          <p className="selected-file__error">{item.error.message}</p>
        )}
      </div>

      {!isDone && (
        <div className="selected-file__actions">
          <button
            type="button"
            className="icon-button icon-button--danger icon-button--square"
            onClick={onRemove}
            disabled={disabled || isActive}
            aria-label={`Remove ${file.name}`}
            title="Remove file"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {isActive && (
        <span
          className={`selected-file__progress ${percent === null ? 'is-indeterminate' : ''}`}
          style={percent === null ? undefined : { '--progress': `${percent}%` }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

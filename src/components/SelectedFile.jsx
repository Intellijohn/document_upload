import { CheckCircle2, RefreshCw, X } from 'lucide-react';
import { formatFileSize } from '../utils/format.js';
import { describeFile } from '../utils/fileType.js';

export default function SelectedFile({ file, disabled = false, onChange, onRemove }) {
  const { icon: Icon, tone, badge } = describeFile(file);

  return (
    <div className="selected-file">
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
          <span className="selected-file__ready">
            <CheckCircle2 size={14} aria-hidden="true" />
            Ready to upload
          </span>
        </p>
      </div>

      <div className="selected-file__actions">
        <button
          type="button"
          className="icon-button"
          onClick={onChange}
          disabled={disabled}
          aria-label={`Change file (currently ${file.name})`}
          title="Change file"
        >
          <RefreshCw size={18} aria-hidden="true" />
          <span className="icon-button__text">Change</span>
        </button>
        <button
          type="button"
          className="icon-button icon-button--danger"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${file.name}`}
          title="Remove file"
        >
          <X size={18} aria-hidden="true" />
          <span className="icon-button__text">Remove</span>
        </button>
      </div>
    </div>
  );
}

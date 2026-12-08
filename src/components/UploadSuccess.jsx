import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FlaskConical, Upload } from 'lucide-react';
import { formatDateTime, formatFileSize } from '../utils/format.js';

function AnimatedCheck() {
  return (
    <span className="success-mark" aria-hidden="true">
      <span className="success-mark__ripple" />
      <svg viewBox="0 0 52 52" className="success-mark__svg">
        <circle className="success-mark__circle" cx="26" cy="26" r="24" />
        <path className="success-mark__check" d="M15.5 27.5l7 7 14-15" />
      </svg>
    </span>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      // Clipboard API blocked (insecure context, embedded view): fall back to a hidden textarea.
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      area.remove();
    }
    if (!ok) return; // the ID stays visible so it can still be copied manually
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      className={`copy-button ${copied ? 'is-copied' : ''}`}
      onClick={copy}
      aria-label={copied ? 'Submission ID copied' : 'Copy submission ID'}
      title={copied ? 'Copied' : 'Copy'}
    >
      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
    </button>
  );
}

export default function UploadSuccess({ result, onReset }) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const { files } = result;
  const single = files.length === 1;
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const hasIds = files.some((file) => file.submissionId);

  const details = single
    ? [
        files[0].submissionId && { label: 'Submission ID', value: files[0].submissionId, mono: true, copy: true },
        { label: 'File name', value: files[0].name },
        { label: 'File size', value: formatFileSize(files[0].size) },
        { label: 'Submitted', value: formatDateTime(result.submittedAt) },
      ].filter(Boolean)
    : [
        { label: 'Files', value: String(files.length) },
        { label: 'Total size', value: formatFileSize(totalSize) },
        { label: 'Submitted', value: formatDateTime(result.submittedAt) },
      ];
  const afterDetails = 3 + details.length + (single ? 0 : 1);

  return (
    <div className="result">
      <AnimatedCheck />

      {result.demo && (
        <p className="demo-pill result__stagger" style={{ '--i': 0 }}>
          <FlaskConical size={14} aria-hidden="true" />
          Demo mode &ndash; nothing was uploaded
        </p>
      )}

      <h2 className="result__title result__stagger" style={{ '--i': 1 }} ref={headingRef} tabIndex={-1}>
        {single ? 'Document Submitted Successfully!' : 'Documents Submitted Successfully!'}
      </h2>
      <p className="result__description result__stagger" style={{ '--i': 2 }}>
        {single
          ? 'Your document has been successfully submitted and stored.'
          : `All ${files.length} documents have been successfully submitted and stored.`}
      </p>

      <dl className="summary">
        {details.map((item, index) => (
          <div className="summary__row result__stagger" style={{ '--i': 3 + index }} key={item.label}>
            <dt>{item.label}</dt>
            <dd className={item.mono ? 'mono' : undefined} title={item.value}>
              <span>{item.value}</span>
              {item.copy && <CopyButton value={item.value} />}
            </dd>
          </div>
        ))}
      </dl>

      {!single && (
        <ul className="result-files result__stagger" style={{ '--i': 3 + details.length }} aria-label="Uploaded files">
          {files.map((file, index) => (
            <li className="result-files__row" key={`${file.name}-${index}`}>
              <Check size={16} className="result-files__check" aria-hidden="true" />
              <span className="result-files__name" title={file.name}>
                {file.name}
              </span>
              <span className="result-files__size">{formatFileSize(file.size)}</span>
              {file.submissionId && (
                <span className="result-files__id mono" title={`Submission ID ${file.submissionId}`}>
                  {file.submissionId}
                  <CopyButton value={file.submissionId} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {hasIds && (
        <p className="result__note result__stagger" style={{ '--i': afterDetails }}>
          {single ? 'Please keep your submission ID for your records.' : 'Please keep your submission IDs for your records.'}
        </p>
      )}

      <button
        type="button"
        className="button button--primary button--block result__stagger"
        style={{ '--i': afterDetails + 1 }}
        onClick={onReset}
      >
        <Upload size={22} aria-hidden="true" />
        Upload More Documents
      </button>
    </div>
  );
}

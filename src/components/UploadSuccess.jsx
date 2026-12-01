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

  const details = [
    result.submissionId && { label: 'Submission ID', value: result.submissionId, mono: true, copy: true },
    { label: 'File name', value: result.fileName },
    { label: 'File size', value: formatFileSize(result.fileSize) },
    { label: 'Submitted', value: formatDateTime(result.submittedAt) },
  ].filter(Boolean);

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
        Document Submitted Successfully!
      </h2>
      <p className="result__description result__stagger" style={{ '--i': 2 }}>
        Your document has been successfully submitted and stored.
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

      {result.submissionId && (
        <p className="result__note result__stagger" style={{ '--i': 3 + details.length }}>
          Please keep your submission ID for your records.
        </p>
      )}

      <button
        type="button"
        className="button button--primary button--block result__stagger"
        style={{ '--i': 4 + details.length }}
        onClick={onReset}
      >
        <Upload size={22} aria-hidden="true" />
        Upload Another Document
      </button>
    </div>
  );
}

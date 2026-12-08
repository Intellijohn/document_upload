import { AlertCircle, PenLine } from 'lucide-react';

export default function RemarksInput({ value, maxLength, error, disabled = false, onChange, id = 'remarks' }) {
  const counterId = `${id}-counter`;
  const errorId = `${id}-error`;
  const remaining = maxLength - value.length;
  const nearLimit = remaining <= Math.max(20, Math.round(maxLength * 0.1));

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        Remarks <span className="field__optional">(Optional)</span>
      </label>

      <div className="textarea-wrap">
        <PenLine className="textarea-wrap__icon" size={20} strokeWidth={1.9} aria-hidden="true" />
        <textarea
          id={id}
          name="remarks"
          className={`input textarea ${error ? 'has-error' : ''}`}
          placeholder="Enter your remarks about these documents..."
          rows={4}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${counterId} ${errorId}` : counterId}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>

      <div className="field__footer">
        {error ? (
          <p className="field__error" id={errorId} role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : (
          <span />
        )}
        <span
          id={counterId}
          className={`field__counter ${nearLimit ? 'is-near-limit' : ''}`}
          aria-live={nearLimit ? 'polite' : 'off'}
        >
          {value.length.toLocaleString()} / {maxLength.toLocaleString()}
          <span className="visually-hidden"> characters used</span>
        </span>
      </div>
    </div>
  );
}

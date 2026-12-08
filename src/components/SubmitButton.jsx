import { Loader2, Send } from 'lucide-react';

/**
 * count:  files still to send (0 or 1 shows the singular label).
 * resume: some files were already uploaded, so this sends the rest.
 */
export default function SubmitButton({ disabled = false, loading = false, count = 0, resume = false }) {
  let label = count > 1 ? `Submit ${count} Documents` : 'Submit Document';
  if (resume && count > 0) label = count > 1 ? `Upload Remaining ${count} Files` : 'Upload Remaining File';

  return (
    <button
      type="submit"
      className="button button--primary button--block"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <>
          <Loader2 size={22} className="spin" aria-hidden="true" />
          Uploading...
        </>
      ) : (
        <>
          <Send size={22} strokeWidth={1.9} aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  );
}

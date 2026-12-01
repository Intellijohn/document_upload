import { Loader2, Send } from 'lucide-react';

export default function SubmitButton({ disabled = false, loading = false }) {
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
          Submit Document
        </>
      )}
    </button>
  );
}

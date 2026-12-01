/**
 * Upload service - the ONLY place that knows how submissions reach n8n.
 * UI components call `submitDocument()` and receive either a result object
 * or an `UploadError`, so the transport can change without touching the UI.
 *
 * Expected n8n contract (see README):
 *   Request : POST multipart/form-data with fields `file`, `remarks`
 *   Success : HTTP 2xx + JSON { "success": true, "submissionId": "...", "message": "..." }
 *   Failure : JSON { "success": false, "message": "Reason shown to the customer" }
 *             (any HTTP status), or any non-2xx status.
 *
 * XMLHttpRequest is used instead of fetch() because fetch cannot report upload
 * progress; progress is only shown when the browser can actually measure it.
 */

import { config } from '../config.js';

export class UploadError extends Error {
  /**
   * @param {'not_configured'|'network'|'timeout'|'http'|'invalid_response'|'workflow'|'aborted'} type
   */
  constructor(type, message, { status, details } = {}) {
    super(message);
    this.name = 'UploadError';
    this.type = type;
    this.status = status;
    this.details = details;
  }

  /** Errors where trying again with the same data may succeed. */
  get retryable() {
    return this.type !== 'not_configured' && this.type !== 'aborted';
  }
}

const MESSAGES = {
  not_configured:
    'The upload service has not been configured yet, so your document could not be sent. Please contact support.',
  network:
    'We could not reach the upload service. Please check your internet connection and try again.',
  timeout:
    'The upload service took too long to respond. Your document may not have been received - please try again.',
  invalid_response:
    'The upload service returned an unexpected response, so we cannot confirm your document was received. Please try again.',
  workflow:
    'Your document could not be stored. Please try again or contact support if the problem continues.',
  aborted: 'The upload was cancelled.',
};

function httpErrorMessage(status) {
  if (status === 413) return 'The file is too large for the upload service to accept.';
  if (status === 400 || status === 422)
    return 'The upload service rejected the submission. Please check your file and details, then try again.';
  if (status === 401 || status === 403)
    return 'The upload service refused the request. Please contact support.';
  if (status === 404 || status === 502 || status === 503 || status === 504)
    return 'The upload service is temporarily unavailable. Please try again in a few minutes.';
  if (status === 429) return 'Too many submissions in a short time. Please wait a moment and try again.';
  return 'Something went wrong while uploading your document. Please try again.';
}

/** Short, plain-text message supplied by the workflow, safe to show the customer. */
function workflowMessage(body) {
  const candidate =
    (typeof body?.message === 'string' && body.message) ||
    (typeof body?.error === 'string' && body.error) ||
    (typeof body?.error?.message === 'string' && body.error.message) ||
    '';
  const trimmed = candidate.trim();
  if (!trimmed) return '';
  return trimmed.length > 300 ? `${trimmed.slice(0, 297)}...` : trimmed;
}

function parseJson(text) {
  if (!text || !text.trim()) return { ok: false };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/** n8n's "Respond to Webhook" may return an object or a single-item array. */
function unwrap(body) {
  return Array.isArray(body) && body.length === 1 ? body[0] : body;
}

function isExplicitFailure(body) {
  return (
    body?.success === false ||
    String(body?.status).toLowerCase() === 'error' ||
    String(body?.status).toLowerCase() === 'failed'
  );
}

function isExplicitSuccess(body) {
  return body?.success === true || String(body?.status).toLowerCase() === 'success';
}

function interpretResponse(status, responseText) {
  const parsed = parseJson(responseText);
  const body = parsed.ok ? unwrap(parsed.value) : undefined;

  if (status < 200 || status >= 300) {
    // Prefer a deliberate message from the workflow; ignore n8n's internal errors
    // (e.g. "webhook not registered") which are not meant for customers.
    const message = isExplicitFailure(body) ? workflowMessage(body) : '';
    throw new UploadError(status ? 'http' : 'network', message || (status ? httpErrorMessage(status) : MESSAGES.network), {
      status,
      details: parsed.ok ? body : responseText?.slice(0, 500),
    });
  }

  if (!parsed.ok || typeof body !== 'object' || body === null) {
    throw new UploadError('invalid_response', MESSAGES.invalid_response, {
      status,
      details: responseText?.slice(0, 500),
    });
  }

  if (isExplicitFailure(body)) {
    throw new UploadError('workflow', workflowMessage(body) || MESSAGES.workflow, { status, details: body });
  }

  if (!isExplicitSuccess(body)) {
    // A 2xx without an explicit success flag (e.g. n8n's default
    // "Workflow was started") does not prove the document was stored.
    throw new UploadError('invalid_response', MESSAGES.invalid_response, { status, details: body });
  }

  const submissionId = body.submissionId ?? body.submission_id ?? body.id ?? null;

  return {
    submissionId: submissionId != null && submissionId !== '' ? String(submissionId) : null,
    message: workflowMessage(body),
    demo: false,
  };
}

function sendToWebhook(formData, { onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      fn(value);
    };

    function onAbort() {
      xhr.abort();
    }

    xhr.open('POST', config.webhookUrl);
    xhr.timeout = config.requestTimeoutMs;
    xhr.setRequestHeader('Accept', 'application/json');
    // Content-Type is intentionally NOT set: the browser adds the multipart boundary.

    xhr.upload.onprogress = (event) => {
      onProgress?.({
        phase: 'uploading',
        percent: event.lengthComputable && event.total > 0 ? Math.round((event.loaded / event.total) * 100) : null,
      });
    };
    xhr.upload.onload = () => onProgress?.({ phase: 'processing', percent: null });

    xhr.onload = () => {
      try {
        finish(resolve, interpretResponse(xhr.status, xhr.responseText));
      } catch (error) {
        finish(reject, error);
      }
    };
    xhr.onerror = () => finish(reject, new UploadError('network', MESSAGES.network));
    xhr.ontimeout = () => finish(reject, new UploadError('timeout', MESSAGES.timeout));
    xhr.onabort = () => finish(reject, new UploadError('aborted', MESSAGES.aborted));

    if (signal) {
      if (signal.aborted) {
        finish(reject, new UploadError('aborted', MESSAGES.aborted));
        return;
      }
      signal.addEventListener('abort', onAbort);
    }

    onProgress?.({ phase: 'uploading', percent: null });
    xhr.send(formData);
  });
}

/**
 * DEMO ONLY. Simulates a submission so the interface can be reviewed without n8n.
 * The UI labels every demo result clearly; nothing leaves the browser.
 */
function simulateSubmission({ file }, { onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const timers = [];
    const cleanup = () => timers.forEach(clearTimeout);

    const onAbort = () => {
      cleanup();
      reject(new UploadError('aborted', MESSAGES.aborted));
    };
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort', onAbort, { once: true });

    const steps = 10;
    for (let i = 0; i <= steps; i += 1) {
      timers.push(setTimeout(() => onProgress?.({ phase: 'uploading', percent: (i / steps) * 100 }), i * 150));
    }
    timers.push(setTimeout(() => onProgress?.({ phase: 'processing', percent: null }), steps * 150 + 100));

    timers.push(
      setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        if (config.mockOutcome === 'error') {
          reject(
            new UploadError(
              'workflow',
              'Demo mode: simulated failure. Set VITE_MOCK_OUTCOME=success to preview the success screen.',
            ),
          );
          return;
        }
        const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
        resolve({
          submissionId: `DEMO-${suffix}`,
          message: `Demo submission for "${file.name}". Nothing was uploaded.`,
          demo: true,
        });
      }, steps * 150 + 1400),
    );
  });
}

/**
 * Submits a document.
 * @param {{ file: File, remarks: string }} submission
 * @param {{ onProgress?: (p: {phase: 'uploading'|'processing', percent: number|null}) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<{ submissionId: string|null, message: string, demo: boolean }>}
 */
export async function submitDocument(submission, options = {}) {
  if (config.uploadMode === 'mock') {
    return simulateSubmission(submission, options);
  }

  if (config.uploadMode !== 'live') {
    throw new UploadError('not_configured', MESSAGES.not_configured);
  }

  const formData = new FormData();
  formData.append('file', submission.file, submission.file.name);
  formData.append('remarks', submission.remarks);

  try {
    return await sendToWebhook(formData, options);
  } catch (error) {
    if (error instanceof UploadError && error.type !== 'aborted') {
      console.error('[uploadService] Submission failed:', {
        type: error.type,
        status: error.status,
        details: error.details,
      });
    }
    throw error;
  }
}

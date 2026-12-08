import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, FlaskConical, Info } from 'lucide-react';
import FileDropzone from './FileDropzone.jsx';
import RemarksInput from './RemarksInput.jsx';
import SubmitButton from './SubmitButton.jsx';
import UploadProgress from './UploadProgress.jsx';
import UploadSuccess from './UploadSuccess.jsx';
import UploadErrorAlert from './UploadError.jsx';
import { config } from '../config.js';
import { submitDocument, UploadError } from '../services/uploadService.js';
import { validateFile, validateRemarks } from '../utils/validation.js';

/**
 * Each selected file is an item:
 *   { id, file, status, percent, error, result }
 * status: ready | queued | uploading | processing | success | error
 * Files are sent to n8n one request at a time, so every file gets its own
 * confirmation and a retry only re-sends the files that failed.
 */

function ModeBanner() {
  if (config.uploadMode === 'mock') {
    return (
      <div className="banner banner--demo" role="note">
        <FlaskConical size={18} aria-hidden="true" />
        <p>
          <strong>Demo mode.</strong> Submissions are simulated and no documents are uploaded.
        </p>
      </div>
    );
  }

  if (config.uploadMode === 'unconfigured') {
    return (
      <div className="banner banner--warning" role="note">
        <Info size={18} aria-hidden="true" />
        <p>
          <strong>Uploads are currently unavailable.</strong>{' '}
          {import.meta.env.DEV
            ? 'Set VITE_N8N_WEBHOOK_URL (or VITE_MOCK_MODE=true for a demo) in .env.local and restart the dev server.'
            : 'Please try again later or contact support.'}
        </p>
      </div>
    );
  }

  return null;
}

const fileKey = (file) => `${file.name}|${file.size}|${file.lastModified}`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export default function UploadCard() {
  const [items, setItems] = useState([]);
  const [fileError, setFileError] = useState('');
  const [isCheckingFiles, setIsCheckingFiles] = useState(false);

  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState('');

  const [status, setStatus] = useState('idle'); // idle | uploading | success | error
  const [current, setCurrent] = useState(null); // { index, total, name, phase, percent }
  const [uploadError, setUploadError] = useState(null);
  const [result, setResult] = useState(null);

  // Counter that replays a shake animation on the drop zone when a file is rejected.
  const [fileShake, setFileShake] = useState(0);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const nextIdRef = useRef(0);
  const inFlightRef = useRef(false);
  const abortRef = useRef(null);
  const formTopRef = useRef(null);

  const isUploading = status === 'uploading';

  // Abort any in-flight request if the component unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Warn before leaving the page while documents are uploading.
  useEffect(() => {
    if (!isUploading) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isUploading]);

  const updateItem = (id, patch) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const clearUploadError = () => {
    if (status === 'error') {
      setStatus('idle');
      setUploadError(null);
    }
  };

  const handleFilesAdd = async (files) => {
    if (inFlightRef.current) return;
    clearUploadError();

    const existing = new Set(itemsRef.current.map((item) => fileKey(item.file)));
    const problems = [];
    const accepted = [];
    let duplicates = 0;
    let overLimit = 0;

    setIsCheckingFiles(true);
    const checks = await Promise.all(files.map((file) => validateFile(file)));
    setIsCheckingFiles(false);

    files.forEach((file, index) => {
      if (checks[index]) {
        problems.push(checks[index]);
        return;
      }
      const key = fileKey(file);
      if (existing.has(key)) {
        duplicates += 1;
        return;
      }
      if (itemsRef.current.length + accepted.length >= config.maxFiles) {
        overLimit += 1;
        return;
      }
      existing.add(key);
      accepted.push({ id: ++nextIdRef.current, file, status: 'ready', percent: null, error: null, result: null });
    });

    if (duplicates) problems.push(`${plural(duplicates, 'file')} already in the list ${duplicates === 1 ? 'was' : 'were'} skipped.`);
    if (overLimit) {
      problems.push(
        `You can upload up to ${config.maxFiles} files at a time, so ${plural(overLimit, 'file')} ${
          overLimit === 1 ? 'was' : 'were'
        } not added.`,
      );
    }

    if (accepted.length) setItems((list) => [...list, ...accepted]);
    setFileError(problems.join(' '));
    if (problems.length) setFileShake((n) => n + 1);
  };

  const handleRemoveFile = (id) => {
    setItems((list) => list.filter((item) => item.id !== id));
    setFileError('');
    clearUploadError();
  };

  const handleRemarksChange = (value) => {
    setRemarks(value);
    setRemarksError(validateRemarks(value) || '');
    clearUploadError();
  };

  const finishWithSuccess = (list) => {
    setResult({
      files: list.map((item) => ({
        name: item.file.name,
        size: item.file.size,
        submissionId: item.result?.submissionId ?? null,
      })),
      demo: list.some((item) => item.result?.demo),
      submittedAt: new Date(),
    });
    setStatus('success');
  };

  const startUpload = useCallback(async () => {
    if (inFlightRef.current) return; // guard against double clicks / repeated submits

    const list = itemsRef.current;
    const fileProblem = list.length ? null : 'Please select at least one file to upload.';
    const remarksProblem = validateRemarks(remarks);

    setFileError(fileProblem || '');
    setRemarksError(remarksProblem || '');

    if (fileProblem) setFileShake((n) => n + 1);
    if (fileProblem || remarksProblem) return;

    // Files already confirmed are never sent twice.
    const toSend = list.filter((item) => item.status !== 'success');
    if (toSend.length === 0) {
      finishWithSuccess(list);
      return;
    }

    inFlightRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    const sendIds = new Set(toSend.map((item) => item.id));

    setUploadError(null);
    setItems((all) =>
      all.map((item) => (sendIds.has(item.id) ? { ...item, status: 'queued', percent: null, error: null } : item)),
    );
    setStatus('uploading');

    const failures = [];
    const responses = new Map(); // id -> response, for files confirmed in this run
    let cancelled = false;

    for (let index = 0; index < toSend.length; index += 1) {
      const item = toSend[index];
      if (controller.signal.aborted) {
        cancelled = true;
        break;
      }

      setCurrent({ index: index + 1, total: toSend.length, name: item.file.name, phase: 'uploading', percent: null });
      updateItem(item.id, { status: 'uploading', percent: null });

      try {
        const response = await submitDocument(
          { file: item.file, remarks: remarks.trim() },
          {
            signal: controller.signal,
            onProgress: ({ phase, percent }) => {
              if (controller.signal.aborted) return;
              setCurrent((c) => (c ? { ...c, phase, percent } : c));
              updateItem(item.id, { status: phase === 'processing' ? 'processing' : 'uploading', percent });
            },
          },
        );
        responses.set(item.id, response);
        updateItem(item.id, { status: 'success', percent: null, result: response });
      } catch (error) {
        if (error instanceof UploadError && error.type === 'aborted') {
          cancelled = true;
          updateItem(item.id, { status: 'ready', percent: null });
          break;
        }
        const uploadErr =
          error instanceof UploadError
            ? error
            : new UploadError('network', 'An unexpected error occurred. Please try again.');
        failures.push(uploadErr);
        updateItem(item.id, { status: 'error', percent: null, error: uploadErr });
      }
    }

    inFlightRef.current = false;
    abortRef.current = null;
    setCurrent(null);

    // Files still waiting after a cancel go back to "ready".
    setItems((all) => all.map((item) => (item.status === 'queued' ? { ...item, status: 'ready' } : item)));

    if (cancelled) {
      setStatus('idle');
      return;
    }

    if (failures.length === 0) {
      // The list cannot change during an upload (the form is locked), so the
      // snapshot taken at the start plus this run's responses is the final state.
      finishWithSuccess(list.map((item) => (responses.has(item.id) ? { ...item, result: responses.get(item.id) } : item)));
      return;
    }

    const sent = toSend.length - failures.length;
    const first = failures[0];
    const summary =
      toSend.length === 1
        ? first.message
        : `${plural(failures.length, 'file')} of ${toSend.length} could not be uploaded${
            sent ? ` (${sent} uploaded successfully)` : ''
          }. ${first.message}`;
    setUploadError(
      new UploadError(first.type, summary, { status: first.status, details: { partial: sent > 0 } }),
    );
    setStatus('error');
  }, [remarks]);

  const handleSubmit = (event) => {
    event.preventDefault();
    startUpload();
  };

  const handleCancel = () => abortRef.current?.abort();

  const handleReset = () => {
    setItems([]);
    setFileError('');
    setIsCheckingFiles(false);
    setRemarks('');
    setRemarksError('');
    setUploadError(null);
    setResult(null);
    setCurrent(null);
    setStatus('idle');
    requestAnimationFrame(() => formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  if (status === 'success' && result) {
    return (
      <section className="card card--success" ref={formTopRef} key="success" aria-label="Submission result">
        <UploadSuccess result={result} onReset={handleReset} />
      </section>
    );
  }

  const pendingCount = items.filter((item) => item.status !== 'success').length;
  const uploadedCount = items.length - pendingCount;

  return (
    <section className="card" ref={formTopRef} key="form" aria-labelledby="upload-card-title">
      <div className="card__header">
        <span className="card__icon" aria-hidden="true">
          <FileText size={34} strokeWidth={1.75} />
        </span>
        <div className="card__heading">
          <h2 className="card__title" id="upload-card-title">
            Document Submission
          </h2>
          <p className="card__subtitle">Upload one or more files and provide additional information.</p>
        </div>
      </div>

      <ModeBanner />

      <form className="upload-form" onSubmit={handleSubmit} noValidate aria-busy={isUploading || undefined}>
        <fieldset className="upload-form__fields" disabled={isUploading}>
          <legend className="visually-hidden">Document details</legend>

          <FileDropzone
            items={items}
            error={fileError}
            disabled={isUploading}
            maxFileSizeBytes={config.maxFileSizeBytes}
            maxFiles={config.maxFiles}
            shakeSignal={fileShake}
            onFilesAdd={handleFilesAdd}
            onRemove={handleRemoveFile}
          />

          <RemarksInput
            value={remarks}
            maxLength={config.remarksMaxLength}
            error={remarksError}
            disabled={isUploading}
            onChange={handleRemarksChange}
          />
        </fieldset>

        {isUploading && current && (
          <UploadProgress
            fileName={current.total > 1 ? `File ${current.index} of ${current.total}: ${current.name}` : current.name}
            phase={current.phase}
            percent={current.percent}
            onCancel={handleCancel}
          />
        )}

        {status === 'error' && uploadError && (
          <UploadErrorAlert
            error={uploadError}
            onRetry={startUpload}
            onDismiss={clearUploadError}
            retryLabel={uploadError.details?.partial ? 'Retry failed files' : 'Retry upload'}
          />
        )}

        <SubmitButton
          disabled={items.length === 0 || isCheckingFiles}
          loading={isUploading}
          count={pendingCount}
          resume={uploadedCount > 0}
        />
      </form>
    </section>
  );
}

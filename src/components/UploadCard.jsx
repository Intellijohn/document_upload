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

const INITIAL_PROGRESS = { phase: 'uploading', percent: null };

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

export default function UploadCard() {
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isCheckingFile, setIsCheckingFile] = useState(false);

  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState('');

  const [status, setStatus] = useState('idle'); // idle | uploading | success | error
  const [progress, setProgress] = useState(INITIAL_PROGRESS);
  const [uploadError, setUploadError] = useState(null);
  const [result, setResult] = useState(null);

  // Counter that replays a shake animation on the drop zone when a file is rejected.
  const [fileShake, setFileShake] = useState(0);

  const inFlightRef = useRef(false);
  const abortRef = useRef(null);
  const validationTokenRef = useRef(0);
  const formTopRef = useRef(null);

  const isUploading = status === 'uploading';

  // Abort any in-flight request if the component unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Warn before leaving the page while a document is uploading.
  useEffect(() => {
    if (!isUploading) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isUploading]);

  const clearUploadError = () => {
    if (status === 'error') {
      setStatus('idle');
      setUploadError(null);
    }
  };

  const handleFileSelect = async (files) => {
    if (inFlightRef.current) return;
    clearUploadError();

    if (files.length > 1) {
      setFile(null);
      setFileError('Please upload one file at a time.');
      setFileShake((n) => n + 1);
      return;
    }

    const candidate = files[0];
    const token = ++validationTokenRef.current;
    setIsCheckingFile(true);
    const error = await validateFile(candidate);
    if (token !== validationTokenRef.current) return; // a newer selection superseded this one
    setIsCheckingFile(false);

    if (error) {
      setFile(null);
      setFileError(error);
      setFileShake((n) => n + 1);
    } else {
      setFile(candidate);
      setFileError('');
    }
  };

  const handleRemoveFile = () => {
    validationTokenRef.current += 1;
    setIsCheckingFile(false);
    setFile(null);
    setFileError('');
    clearUploadError();
  };

  const handleRemarksChange = (value) => {
    setRemarks(value);
    setRemarksError(validateRemarks(value) || '');
    clearUploadError();
  };

  const startUpload = useCallback(async () => {
    if (inFlightRef.current) return; // guard against double clicks / repeated submits

    // Re-validate everything right before sending.
    const fileProblem = file ? null : 'Please select a file to upload.';
    const remarksProblem = validateRemarks(remarks);

    setFileError(fileProblem || '');
    setRemarksError(remarksProblem || '');

    if (fileProblem) setFileShake((n) => n + 1);
    if (fileProblem || remarksProblem) return;

    inFlightRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;

    const submission = { file, remarks: remarks.trim() };

    setUploadError(null);
    setProgress(INITIAL_PROGRESS);
    setStatus('uploading');

    try {
      const response = await submitDocument(submission, {
        signal: controller.signal,
        onProgress: (next) => {
          if (!controller.signal.aborted) setProgress(next);
        },
      });

      setResult({
        ...response,
        fileName: file.name,
        fileSize: file.size,
        submittedAt: new Date(),
      });
      setStatus('success');
    } catch (error) {
      if (error instanceof UploadError && error.type === 'aborted') {
        setStatus('idle');
      } else {
        setUploadError(
          error instanceof UploadError
            ? error
            : new UploadError('network', 'An unexpected error occurred. Please try again.'),
        );
        setStatus('error');
      }
    } finally {
      inFlightRef.current = false;
      abortRef.current = null;
    }
  }, [file, remarks]);

  const handleSubmit = (event) => {
    event.preventDefault();
    startUpload();
  };

  const handleCancel = () => abortRef.current?.abort();

  const handleReset = () => {
    validationTokenRef.current += 1;
    setFile(null);
    setFileError('');
    setIsCheckingFile(false);
    setRemarks('');
    setRemarksError('');
    setUploadError(null);
    setResult(null);
    setProgress(INITIAL_PROGRESS);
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
          <p className="card__subtitle">Upload a file and provide additional information.</p>
        </div>
      </div>

      <ModeBanner />

      <form className="upload-form" onSubmit={handleSubmit} noValidate aria-busy={isUploading || undefined}>
        <fieldset className="upload-form__fields" disabled={isUploading}>
          <legend className="visually-hidden">Document details</legend>

          <FileDropzone
            file={file}
            error={fileError}
            disabled={isUploading}
            maxFileSizeBytes={config.maxFileSizeBytes}
            shakeSignal={fileShake}
            onFileSelect={handleFileSelect}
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

        {isUploading && (
          <UploadProgress
            fileName={file?.name}
            phase={progress.phase}
            percent={progress.percent}
            onCancel={handleCancel}
          />
        )}

        {status === 'error' && uploadError && (
          <UploadErrorAlert error={uploadError} onRetry={startUpload} onDismiss={clearUploadError} />
        )}

        <SubmitButton disabled={!file || isCheckingFile} loading={isUploading} />
      </form>
    </section>
  );
}

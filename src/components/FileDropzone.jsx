import { useRef, useState } from 'react';
import { AlertCircle, CloudUpload, FileText, FolderOpen, Layers } from 'lucide-react';
import SelectedFile from './SelectedFile.jsx';
import { formatFileSize } from '../utils/format.js';
import useShake from '../hooks/useShake.js';

/**
 * Drag-and-drop / browse file picker. Shows the empty drop area, or the
 * selected file card (which can also receive a dropped replacement file).
 */
export default function FileDropzone({
  file,
  error,
  disabled = false,
  maxFileSizeBytes,
  onFileSelect,
  onRemove,
  inputId = 'document-file',
  shakeSignal,
}) {
  const inputRef = useRef(null);
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const shakeRef = useShake(shakeSignal);
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    onFileSelect(Array.from(fileList));
  };

  const handleInputChange = (event) => {
    handleFiles(event.target.files);
    // Reset so selecting the same file again still triggers onChange.
    event.target.value = '';
  };

  const isFileDrag = (event) => event.dataTransfer?.types?.includes('Files');

  const dragHandlers = disabled
    ? {}
    : {
        onDragEnter: (event) => {
          if (!isFileDrag(event)) return;
          event.preventDefault();
          dragDepth.current += 1;
          setIsDragging(true);
        },
        onDragOver: (event) => {
          if (!isFileDrag(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        },
        onDragLeave: (event) => {
          if (!isFileDrag(event)) return;
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setIsDragging(false);
        },
        onDrop: (event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setIsDragging(false);
          handleFiles(event.dataTransfer?.files);
        },
      };

  return (
    <div className="field">
      <span className="field__label" id={`${inputId}-label`}>
        Document <span className="field__required" aria-hidden="true">*</span>
      </span>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onChange={handleInputChange}
      />

      {file ? (
        <div className={`dropzone-replace ${isDragging ? 'is-dragging' : ''}`} {...dragHandlers}>
          <SelectedFile file={file} disabled={disabled} onChange={openPicker} onRemove={onRemove} />
          {isDragging && (
            <div className="dropzone-replace__overlay" aria-hidden="true">
              Drop to replace file
            </div>
          )}
        </div>
      ) : (
        <div
          ref={shakeRef}
          className={['dropzone', isDragging && 'is-dragging', error && 'has-error', disabled && 'is-disabled']
            .filter(Boolean)
            .join(' ')}
          // The whole area is a convenience click target; the Browse Files button is the accessible control.
          onClick={openPicker}
          {...dragHandlers}
        >
          <CloudUpload className="dropzone__icon" size={60} strokeWidth={1.6} aria-hidden="true" />

          <p className="dropzone__title">
            {isDragging ? (
              'Release to add your file'
            ) : (
              <>
                <span className="dropzone__title-pointer">Drag and drop your file here</span>
                <span className="dropzone__title-touch">Choose a file to upload</span>
              </>
            )}
          </p>
          <p className="dropzone__or" aria-hidden="true">
            or
          </p>

          <button
            type="button"
            className="browse-button"
            disabled={disabled}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            onClick={(event) => {
              event.stopPropagation();
              openPicker();
            }}
          >
            <FolderOpen size={20} strokeWidth={1.9} aria-hidden="true" />
            Browse Files
          </button>

          <div className="dropzone__meta" id={hintId}>
            <span className="meta-chip">
              <FileText size={16} aria-hidden="true" />
              Any file type
            </span>
            <span className="dropzone__meta-divider" aria-hidden="true" />
            <span className="meta-chip">
              <Layers size={16} aria-hidden="true" />
              Maximum size: {formatFileSize(maxFileSizeBytes)}
            </span>
          </div>
        </div>
      )}

      {error && (
        <p className="field__error" id={errorId} role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

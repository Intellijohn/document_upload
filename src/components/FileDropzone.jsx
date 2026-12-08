import { useRef, useState } from 'react';
import { AlertCircle, CloudUpload, Files, FileText, FolderOpen, Layers, Plus } from 'lucide-react';
import SelectedFile from './SelectedFile.jsx';
import { formatFileSize } from '../utils/format.js';
import useShake from '../hooks/useShake.js';

/**
 * Drag-and-drop / browse picker for one or more files. Shows the empty drop
 * area, or the list of chosen files with a smaller "add more" drop area.
 */
export default function FileDropzone({
  items,
  error,
  disabled = false,
  maxFileSizeBytes,
  maxFiles,
  onFilesAdd,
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

  const hasItems = items.length > 0;
  const canAddMore = items.length < maxFiles;

  const openPicker = () => {
    if (!disabled && canAddMore) inputRef.current?.click();
  };

  const handleFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    onFilesAdd(Array.from(fileList));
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

  const browseButtonProps = {
    type: 'button',
    disabled: disabled || !canAddMore,
    'aria-describedby': error ? `${hintId} ${errorId}` : hintId,
    onClick: (event) => {
      event.stopPropagation();
      openPicker();
    },
  };

  return (
    <div className="field">
      <span className="field__label" id={`${inputId}-label`}>
        Documents <span className="field__required" aria-hidden="true">*</span>
        {hasItems && (
          <span className="field__count">
            {items.length} of {maxFiles}
          </span>
        )}
      </span>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        multiple
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onChange={handleInputChange}
      />

      {hasItems ? (
        <div className={`file-list-zone ${isDragging ? 'is-dragging' : ''}`} {...dragHandlers}>
          <ul className="file-list" aria-label="Selected files">
            {items.map((item) => (
              <li key={item.id}>
                <SelectedFile item={item} disabled={disabled} onRemove={() => onRemove(item.id)} />
              </li>
            ))}
          </ul>

          {canAddMore ? (
            <div
              ref={shakeRef}
              className={['dropzone dropzone--compact', error && 'has-error', disabled && 'is-disabled']
                .filter(Boolean)
                .join(' ')}
              onClick={openPicker}
            >
              <button className="browse-button browse-button--compact" {...browseButtonProps}>
                <Plus size={18} strokeWidth={2} aria-hidden="true" />
                Add more files
              </button>
              <span className="dropzone__compact-hint" id={hintId}>
                <span className="dropzone__title-pointer">or drag them here &middot; </span>
                up to {maxFiles} files, {formatFileSize(maxFileSizeBytes)} each
              </span>
            </div>
          ) : (
            <p className="file-list__limit" id={hintId} ref={shakeRef}>
              You have added the maximum of {maxFiles} files. Remove one to add another.
            </p>
          )}

          {isDragging && (
            <div className="dropzone-replace__overlay" aria-hidden="true">
              {canAddMore ? 'Drop to add files' : `Maximum of ${maxFiles} files reached`}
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
              'Release to add your files'
            ) : (
              <>
                <span className="dropzone__title-pointer">Drag and drop your files here</span>
                <span className="dropzone__title-touch">Choose files to upload</span>
              </>
            )}
          </p>
          <p className="dropzone__or" aria-hidden="true">
            or
          </p>

          <button className="browse-button" {...browseButtonProps}>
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
              <Files size={16} aria-hidden="true" />
              Up to {maxFiles} files
            </span>
            <span className="dropzone__meta-divider" aria-hidden="true" />
            <span className="meta-chip">
              <Layers size={16} aria-hidden="true" />
              Maximum size: {formatFileSize(maxFileSizeBytes)} each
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

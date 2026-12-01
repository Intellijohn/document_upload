import { config } from '../config.js';
import { formatFileSize } from './format.js';

/**
 * Validates a selected file. Resolves to an error message, or null when valid.
 * Any file type is accepted; only emptiness and the size limit are checked here.
 * This is a usability check only: the n8n workflow must validate again.
 */
export async function validateFile(file) {
  if (!file) return 'Please select a file to upload.';

  const name = file.name || 'This file';

  if (file.size === 0) {
    return `"${name}" is empty. Please choose a different file.`;
  }

  if (file.size > config.maxFileSizeBytes) {
    return `"${name}" is ${formatFileSize(file.size)}. The maximum file size is ${formatFileSize(
      config.maxFileSizeBytes,
    )}.`;
  }

  return null;
}

export function validateRemarks(value) {
  if (value.length > config.remarksMaxLength) {
    return `Remarks must be ${config.remarksMaxLength.toLocaleString()} characters or fewer.`;
  }
  return null;
}

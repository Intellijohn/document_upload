/**
 * Central application configuration.
 * All values come from Vite environment variables (see .env.example)
 * with safe defaults, so components never read import.meta.env directly.
 */

const env = import.meta.env;

function positiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function validHttpUrl(value) {
  const url = (value || '').trim();
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return url;
  } catch {
    /* fall through */
  }
  console.warn('[config] VITE_N8N_WEBHOOK_URL is not a valid http(s) URL and will be ignored.');
  return '';
}

const webhookUrl = validHttpUrl(env.VITE_N8N_WEBHOOK_URL);
const mockMode = String(env.VITE_MOCK_MODE).toLowerCase() === 'true';

/**
 * 'mock'         -> clearly labelled demo, nothing is sent anywhere
 * 'live'         -> submissions are sent to the configured n8n webhook
 * 'unconfigured' -> no webhook configured; submissions fail with a clear message
 */
const uploadMode = mockMode ? 'mock' : webhookUrl ? 'live' : 'unconfigured';

export const config = Object.freeze({
  uploadMode,
  webhookUrl,
  mockOutcome: String(env.VITE_MOCK_OUTCOME).toLowerCase() === 'error' ? 'error' : 'success',

  maxFileSizeBytes: positiveNumber(env.VITE_MAX_FILE_SIZE_MB, 10) * 1024 * 1024,
  // How many files can be chosen for one submission. Each file is sent to n8n as its own request.
  maxFiles: Math.floor(positiveNumber(env.VITE_MAX_FILES, 10)),
  remarksMaxLength: Math.floor(positiveNumber(env.VITE_REMARKS_MAX_LENGTH, 1000)),

  requestTimeoutMs: positiveNumber(env.VITE_UPLOAD_TIMEOUT_SECONDS, 120) * 1000,

  companyName: (env.VITE_COMPANY_NAME || '').trim() || 'Syriac CPA',
  companySubtitle: (env.VITE_COMPANY_SUBTITLE || '').trim() || 'Tax & Accounting Services, Inc.',
  // Company banner shown on the left of the header.
  companyBannerUrl: (env.VITE_COMPANY_BANNER_URL || '').trim() || '/syriac-cpa-banner.png',
  // Name of the storage service shown to customers ("OneDrive", "Google Drive", ...).
  storageName: (env.VITE_STORAGE_NAME || '').trim() || 'OneDrive',
});

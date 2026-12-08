# Syriac CPA Document Portal

A responsive, single-page document submission portal for **Syriac CPA Tax & Accounting Services, Inc.**,
built with **React + Vite**.
Customers upload a file of any type, add optional remarks, and the portal
sends everything to a self-hosted **n8n** webhook. n8n then stores the document and
remarks in the customer's Microsoft OneDrive.

The frontend never talks to Microsoft Graph and holds no secrets. It calls exactly one
endpoint, the n8n upload webhook.

---

## Quick start

Requirements: **Node.js 20.19+** (or 22.12+) and npm.

```bash
npm install
```

```bash
cp .env.example .env.local
```

Edit `.env.local`. For a quick look without n8n, enable demo mode:

```ini
VITE_MOCK_MODE=true
```

Start the dev server and open http://localhost:5173:

```bash
npm run dev
```

### Production build

```bash
npm run build
```

The static site is written to `dist/`. Host it on any static web server (Nginx, IIS,
Azure Static Web Apps, Netlify, etc.). Environment variables are **baked in at build
time**, so set them before running `npm run build`. Preview the build locally with:

```bash
npm run preview
```

---

## Configuration

All settings live in environment variables (see [`.env.example`](.env.example)).
Only `VITE_`-prefixed variables are exposed to the browser, so **never put secrets here**.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_N8N_WEBHOOK_URL` | *(empty)* | Production URL of the n8n Webhook node. |
| `VITE_MOCK_MODE` | `false` | `true` = clearly labelled demo; nothing is uploaded. |
| `VITE_MOCK_OUTCOME` | `success` | Demo result to preview: `success` or `error`. |
| `VITE_MAX_FILE_SIZE_MB` | `10` | Maximum size of each file. |
| `VITE_MAX_FILES` | `10` | Maximum number of files in one submission. |
| `VITE_REMARKS_MAX_LENGTH` | `1000` | Maximum remarks length. |
| `VITE_UPLOAD_TIMEOUT_SECONDS` | `120` | How long to wait for n8n before showing a timeout error. |
| `VITE_COMPANY_NAME` | `Syriac CPA` | Company name (used in the banner's alt text). |
| `VITE_COMPANY_SUBTITLE` | `Tax & Accounting Services, Inc.` | Company subtitle (used in the banner's alt text). |
| `VITE_COMPANY_BANNER_URL` | `/syriac-cpa-banner.png` | Header banner image URL or `/public` path. |
| `VITE_STORAGE_NAME` | `OneDrive` | Storage name shown in the page copy (e.g. `Google Drive`). |

### Upload modes

| Mode | When | Behaviour |
| --- | --- | --- |
| **Demo** | `VITE_MOCK_MODE=true` | Navy "Demo mode" banner. Submission is simulated in the browser; the success screen says *"Demo mode – nothing was uploaded"*. |
| **Live** | `VITE_N8N_WEBHOOK_URL` set, demo off | Real `multipart/form-data` POST to n8n. |
| **Unconfigured** | Neither set | Warning banner; submitting shows an error. A successful upload is **never** simulated. |

---

## n8n integration contract

### Request

`POST {VITE_N8N_WEBHOOK_URL}` with `multipart/form-data`, **one request per file**. When a customer submits
several files, the portal sends them one after another, each with the same remarks:

| Field | Content |
| --- | --- |
| `file` | The uploaded file, any type (original filename and MIME type preserved) |
| `remarks` | Remarks text (trimmed, may be empty) |

The `Content-Type` header is not set manually; the browser adds the multipart boundary.

### Response

Configure the workflow to reply with a **Respond to Webhook** node only *after* the
OneDrive upload has finished:

```json
{ "success": true, "submissionId": "SUB-20261111-0007", "message": "Stored" }
```

`submissionId` is optional (`submission_id` or `id` are also accepted). When present, it is
shown to the customer.

To report a failure (for example, the OneDrive upload failed), respond with any status code and:

```json
{ "success": false, "message": "Your document could not be stored. Please try again." }
```

The `message` is shown to the customer, so keep it plain and non-technical.

The portal treats a response as successful **only** when it is JSON with `"success": true`
(or `"status": "success"`). Anything else, including n8n's default
`{"message":"Workflow was started"}`, an empty body, HTML, or a non-2xx status, is shown as an
error, because it does not prove the document was stored.

| Situation | What the customer sees |
| --- | --- |
| No network / n8n unreachable | "Connection problem" |
| No response within the timeout | "Upload timed out" |
| 404 / 502 / 503 / 504 (e.g. workflow inactive) | "The upload service is temporarily unavailable" |
| 413 | "The file is too large for the upload service to accept" |
| Other non-2xx | Generic upload failure |
| `success: false` | The workflow's `message` |
| Non-JSON or no `success: true` | "Submission not confirmed" |

All errors keep the selected file and remarks, and offer **Retry upload**.
Technical details are logged to the browser console for debugging only.

### Recommended n8n Webhook node settings

- **HTTP Method:** `POST`
- **Respond:** `Using 'Respond to Webhook' Node`
- **Options → Allowed Origins (CORS):** the portal's origin, e.g. `https://upload.example.com`
  (use `http://localhost:5173` during development). The browser sends a CORS preflight
  (`OPTIONS`) request because the portal tracks upload progress.
- **Options → Field Name for Binary Data:** keep the default; the file arrives as the `file` field.
- Raise n8n's payload limit (`N8N_PAYLOAD_SIZE_MAX`) if you allow files larger than its default.

### Server-side validation (required)

Frontend validation is a convenience, not security. The n8n workflow must independently:

- enforce the size limit and any file types you want to allow or block (the portal accepts every type),
- consider scanning uploads for malware before storing them,
- validate the length of `remarks`,
- sanitise the filename before writing to OneDrive,
- optionally protect the webhook (e.g. header auth via a reverse proxy, rate limiting).

Keep Microsoft client secrets, access tokens, OneDrive credentials and n8n editor
credentials inside n8n only. They must never appear in this project or its `.env` files.

---

## Features

- Syriac CPA branding: the company banner on the left of a navy header with a gold rule, and a navy-and-gold
  palette sampled from the company banner (see *Brand colours* below).
- Two-column layout: branding, features and illustration on the
  left, the submission card on the right; stacks into one column on tablets and phones.
- Drag-and-drop or a **Browse Files** button to select **one or more files** of any type ("Choose files to
  upload" on touch devices), up to `VITE_MAX_FILES` per submission. **Add more files** (or another drop) adds to the
  list.
- Validation of empty files, per-file size limit, duplicates, the file-count limit and remarks length. Valid files
  are added even when others in the same selection are rejected, with a message saying what was skipped.
- A list of selected files, each with an icon, colour and extension badge for the file type (PDF, Word, Excel,
  PowerPoint, image, archive, video, audio, code, other), name, size, its own status and a **Remove** button.
- **One request per file.** Files are sent to the webhook one after another, each as its own
  `multipart/form-data` POST with `file` and the shared `remarks`, so the n8n workflow handles one file per run.
  Each file shows *Waiting*, *Uploading n%*, *Saving*, *Uploaded* or *Not uploaded*.
- If some files fail, the ones already uploaded stay marked *Uploaded* and are never sent again;
  **Retry failed files** sends only the rest.
- Upload button disabled until a valid file is selected; repeated submissions are blocked.
- **Real** upload progress percentage when the browser can measure it, then an indeterminate
  "Processing your submission..." state while n8n stores the file. No percentages are invented.
- Cancel upload (stops the current file and any still waiting), plus a warning if the page is closed mid-upload.
- Success screen with the list of uploaded files (sizes, submission IDs with copy buttons when n8n returns them),
  total size and timestamp, and **Upload More Documents** to reset the form.
- Accessible: labelled fields, keyboard-operable drop zone, `aria-live` status updates, focus
  moved to errors and results, reduced-motion support, 16px inputs to avoid iOS zoom.
- Responsive from 320px phones to desktop without horizontal scrolling.

> **Note on `fetch` vs `XMLHttpRequest`:** `fetch()` cannot report upload progress, so
> `uploadService.js` uses `XMLHttpRequest` to show real progress. The request is otherwise
> identical: `POST`, `FormData` body, no manual `Content-Type`. The transport is isolated in
> that one file, so it can be swapped without touching any UI component.

---

## Brand colours

Sampled from the Syriac CPA banner and defined as CSS variables in `src/styles/global.css`:

| Token | Colour | Used for |
| --- | --- | --- |
| `--color-navy` | `#1E2F62` | Header bar, icons, borders on focus, card icon |
| `--color-navy-deep` | `#141F45` | Headings, body text, text on gold |
| `--color-navy-soft` | `#EEF1F8` | Light panels (upload progress, chips) |
| `--color-gold` / `--color-gold-light` | `#C49137` / `#E4BD56` | Main button, tagline strip, brand name, accents |
| `--color-gold-dark` | `#8F6A1C` | Gold text on light backgrounds (readable contrast) |
| `--color-gold-soft` | `#F8F0DC` | Gold-tinted badges and feature icons |
| `--color-bg` | `#F7F6F2` | Warm ivory page background |

Gold is never used for small text on white, because it fails contrast; small gold-coloured text
uses `--color-gold-dark`, and text on gold buttons is navy.

The header banner in `public/syriac-cpa-banner.png` was cropped from a screenshot. Replace it with a
high-resolution original (PNG or SVG, navy `#1E2F62` background) for the sharpest result.

---

## Project structure

```
src/
  components/
    Header.jsx              Company banner, Document Portal label, Secure Submission badge
    HeroSection.jsx         Left column: heading, description, features, illustration
    FeatureItem.jsx         One feature row (icon, title, description)
    BackgroundWaves.jsx     Decorative background wave shapes
    UploadCard.jsx          Form state machine (idle → uploading → success / error)
    FileDropzone.jsx        Drag-and-drop / Browse Files picker
    SelectedFile.jsx        Selected file card with change/remove
    RemarksInput.jsx        Remarks with character counter
    SubmitButton.jsx        Submit Document button with loading state
    UploadProgress.jsx      Real or indeterminate progress
    UploadSuccess.jsx       Confirmation screen
    UploadError.jsx         Error alert with Retry
  hooks/
    useShake.js             Shake feedback for rejected files
  services/
    uploadService.js        All n8n communication + response interpretation
  utils/
    validation.js           File size / remarks validation
    fileType.js             Icon and badge per file type
    format.js               File size and date formatting
  styles/
    global.css              Design tokens, base styles, animations, page layout
    header.css              Header
    hero.css                Left information column
    upload.css              Card, form, dropzone, states
    responsive.css          Laptop, tablet and mobile breakpoints
  config.js                 Reads and validates environment variables
  App.jsx
  main.jsx
.env.example
```

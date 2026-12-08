import { CloudUpload, Layers, ShieldCheck } from 'lucide-react';
import FeatureItem from './FeatureItem.jsx';

/** Decorative folder + document + cloud-upload illustration. */
function FolderIllustration() {
  return (
    <svg className="hero__illustration" viewBox="0 0 340 270" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="folder-front" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#2C4282" />
          <stop offset="1" stopColor="#16224B" />
        </linearGradient>
        <linearGradient id="folder-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E4BD56" />
          <stop offset="1" stopColor="#B07F28" />
        </linearGradient>
        <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#1E2F62" floodOpacity="0.25" />
        </filter>
      </defs>

      <ellipse cx="172" cy="248" rx="128" ry="12" fill="#1E2F62" opacity="0.14" />

      <g filter="url(#soft-shadow)">
        {/* Back panel with tab */}
        <path
          d="M52 72a14 14 0 0 1 14-14h62a12 12 0 0 1 9 4l14 15h112a14 14 0 0 1 14 14v124a14 14 0 0 1-14 14H66a14 14 0 0 1-14-14z"
          fill="url(#folder-back)"
        />

        {/* Document sheet */}
        <g transform="rotate(9 205 110)">
          <rect x="128" y="18" width="150" height="178" rx="10" fill="#FFFFFF" />
          <rect x="148" y="46" width="96" height="9" rx="4.5" fill="#D3D9E8" />
          <rect x="148" y="68" width="110" height="9" rx="4.5" fill="#D3D9E8" />
          <rect x="148" y="90" width="84" height="9" rx="4.5" fill="#D3D9E8" />
          <rect x="148" y="112" width="102" height="9" rx="4.5" fill="#E9D7A4" />
        </g>

        {/* Front panel */}
        <path
          d="M40 128a13 13 0 0 1 13-13h236a12 12 0 0 1 11.9 13.6l-13.2 104A14 14 0 0 1 273.8 245H64.6a14 14 0 0 1-13.9-12.3z"
          fill="url(#folder-front)"
        />
        <path d="M53 116h236a12 12 0 0 1 11 7" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" fill="none" />

        {/* Cloud upload icon */}
        <g
          transform="translate(132 142) scale(3.1)"
          fill="none"
          stroke="#E4BD56"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 13v8" />
          <path d="m8 17 4-4 4 4" />
          <path d="M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284" />
        </g>
      </g>
    </svg>
  );
}

export default function HeroSection({ storageName }) {
  const features = [
    { icon: CloudUpload, title: 'Simple Upload', description: 'Drag, drop or browse your files' },
    { icon: ShieldCheck, title: 'Safe & Secure', description: 'Your data is encrypted and protected' },
    { icon: Layers, title: 'Direct Storage', description: `Automatically saved to our ${storageName}` },
  ];

  return (
    <section className="hero" aria-labelledby="hero-title">
      <p className="hero__eyebrow">Document Submission</p>

      <h1 className="hero__title" id="hero-title">
        <span className="hero__line">Submit Your</span> <span className="hero__line">Documents</span>{' '}
        <span className="hero__line hero__accent">Effortlessly</span>
      </h1>
      <svg className="hero__underline" viewBox="0 0 170 14" aria-hidden="true" focusable="false">
        <path d="M3 11C40 4 104 1.5 167 4" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </svg>

      <p className="hero__text">
        Upload your documents and provide the necessary details. Your submission will be securely stored in our{' '}
        {storageName}.
      </p>

      <ul className="hero__features">
        {features.map((feature) => (
          <FeatureItem key={feature.title} {...feature} />
        ))}
      </ul>

      <FolderIllustration />
    </section>
  );
}

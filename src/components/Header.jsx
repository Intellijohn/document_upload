import { ShieldCheck } from 'lucide-react';

export default function Header({ companyName, companySubtitle, bannerUrl }) {
  return (
    <header className="header">
      <div className="header__inner">
        <div className="brand">
          <img
            className="brand__banner"
            src={bannerUrl}
            alt={[companyName, companySubtitle].filter(Boolean).join(' - ')}
            width="1219"
            height="208"
          />
          <span className="brand__divider" aria-hidden="true" />
          <span className="brand__portal">Document Portal</span>
        </div>

        <p className="secure-pill">
          <ShieldCheck size={20} strokeWidth={2} aria-hidden="true" />
          <span className="secure-pill__text">Secure Submission</span>
        </p>
      </div>
    </header>
  );
}

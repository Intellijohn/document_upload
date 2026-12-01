/** Decorative navy and gold wave shapes behind the page content. */
export default function BackgroundWaves() {
  return (
    <div className="bg-waves" aria-hidden="true">
      <svg className="bg-waves__right" viewBox="0 0 520 980" preserveAspectRatio="xMaxYMin meet" focusable="false">
        <defs>
          <linearGradient id="wave-r1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E3E8F3" />
            <stop offset="1" stopColor="#C3CCE2" />
          </linearGradient>
          <linearGradient id="wave-r2" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#E9D28F" />
            <stop offset="1" stopColor="#C49137" />
          </linearGradient>
          <linearGradient id="wave-r3" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#EEF1F8" />
            <stop offset="1" stopColor="#CED6E8" />
          </linearGradient>
        </defs>
        <path d="M520 30C430 90 350 190 352 320c2 140 92 230 168 300z" fill="url(#wave-r1)" opacity="0.55" />
        <path d="M520 150c-62 52-112 128-106 230 6 98 58 160 106 196z" fill="url(#wave-r2)" opacity="0.32" />
        <path d="M520 470c-90 40-150 120-140 230 8 92 64 170 140 230z" fill="url(#wave-r3)" opacity="0.7" />
        <path d="M520 620c-50 30-82 84-76 150 5 58 36 104 76 132z" fill="url(#wave-r2)" opacity="0.2" />
      </svg>

      <svg className="bg-waves__bottom" viewBox="0 0 900 260" preserveAspectRatio="xMinYMax meet" focusable="false">
        <defs>
          <linearGradient id="wave-b1" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#E8DDBF" />
            <stop offset="1" stopColor="#F3EEDF" />
          </linearGradient>
        </defs>
        <path d="M0 90c120-40 250-30 380 40s260 90 520 40v90H0z" fill="url(#wave-b1)" opacity="0.6" />
        <path d="M0 160c140-50 290-40 420 20 120 55 260 60 480 20v60H0z" fill="#E4E8F2" opacity="0.65" />
      </svg>
    </div>
  );
}

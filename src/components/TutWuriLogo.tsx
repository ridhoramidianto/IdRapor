import { useState } from 'react';
import { CoverLogoMode } from '../types/rapor';

export const OFFICIAL_TUT_WURI_LOGO_SRC = '/assets/aistudio/logotut_cf16eec3.png';

interface TutWuriLogoProps {
  className?: string;
  mode?: CoverLogoMode;
  customSrc?: string;
}

export function TutWuriLogo({
  className = 'w-24 h-24',
  mode = 'official',
  customSrc,
}: TutWuriLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (mode === 'custom' && customSrc) {
    return (
      <img
        src={customSrc}
        alt="Logo Sampul Rapor"
        className={`${className} object-contain`}
      />
    );
  }

  if (mode !== 'svg' && !imgError) {
    return (
      <img
        src={OFFICIAL_TUT_WURI_LOGO_SRC}
        alt="Logo Tut Wuri Handayani"
        onError={() => setImgError(true)}
        className={`${className} object-contain`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-label="Logo Tut Wuri Handayani"
      role="img"
    >
      <polygon
        points="60,6 112,42 92,108 28,108 8,42"
        fill="#0ea5e9"
        stroke="#0f172a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <polygon
        points="60,12 106,44 88,103 32,103 14,44"
        fill="#0284c7"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path id="tutwuriArc" d="M 24,44 A 40,40 0 0,1 96,44" fill="none" />
      <text
        fill="#0f172a"
        fontSize="7.2"
        fontWeight="700"
        letterSpacing="0.8"
        textAnchor="middle"
      >
        <textPath href="#tutwuriArc" startOffset="50%">
          TUT WURI HANDAYANI
        </textPath>
      </text>
      <path
        d="M60 36 C56 36 53 40 53 45 L51 64 C43 60 34 62 30 70 C36 74 44 74 52 72 C52 78 55 83 60 85 C65 83 68 78 68 72 C76 74 84 74 90 70 C86 62 77 60 69 64 L67 45 C67 40 64 36 60 36 Z"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M60 44 C64 51 66 57 60 65 C54 57 56 51 60 44 Z"
        fill="#facc15"
        stroke="#0f172a"
        strokeWidth="1.3"
      />
      <path
        d="M36 86 Q48 80 60 86 Q72 80 84 86 L82 96 Q71 91 60 96 Q49 91 38 96 Z"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line x1="60" y1="86" x2="60" y2="96" stroke="#0f172a" strokeWidth="1.3" />
    </svg>
  );
}

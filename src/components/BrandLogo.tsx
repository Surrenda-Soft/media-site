import type { CSSProperties } from 'react';

interface BrandLogoProps {
  variant?: 'horizontal' | 'square' | 'white';
  height?: number;
  style?: CSSProperties;
}

export function BrandLogo({ variant = 'horizontal', height = 48, style }: BrandLogoProps) {
  const isWhite = variant === 'white';
  const titleColor = isWhite ? '#FFFFFF' : '#073E48';
  const taglineColor = isWhite ? '#FFF0C6' : '#43575B';
  const waveColor = isWhite ? '#FFFFFF' : '#073E48';

  if (variant === 'square') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 220 220"
        height={height}
        width={height}
        role="img"
        aria-label="Good Deed Day — 14 December — Be the Light. Do Good."
        style={style}
      >
        <g stroke="#F5AE13" strokeWidth="4" strokeLinecap="round">
          <line x1="110" y1="22" x2="110" y2="38" />
          <line x1="68" y1="36" x2="79" y2="47" />
          <line x1="152" y1="36" x2="141" y2="47" />
          <line x1="48" y1="70" x2="64" y2="73" />
          <line x1="172" y1="70" x2="156" y2="73" />
        </g>
        <path d="M68 96C68 72.8 86.8 54 110 54C133.2 54 152 72.8 152 96H68Z" fill="#F5AE13" />
        <path
          d="M110 92.5C110 92.5 94.5 82 94.5 71.5C94.5 66.8 98.3 63 103 63C106.2 63 108.9 64.7 110 67C111.1 64.7 113.8 63 117 63C121.7 63 125.5 66.8 125.5 71.5C125.5 82 110 92.5 110 92.5Z"
          fill="#FFFFFF"
        />
        <path d="M52 102C82 91 138 91 168 102L163 111C135 101 85 101 57 111L52 102Z" fill={waveColor} />
        <path d="M62 116C90 107 130 107 158 116L153 123C128 115 92 115 67 123L62 116Z" fill={waveColor} opacity="0.82" />
        <text
          x="110"
          y="156"
          textAnchor="middle"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="700"
          fontSize="21"
          letterSpacing="0.8"
          fill={titleColor}
        >
          GOOD DEED DAY
        </text>
        <text
          x="110"
          y="178"
          textAnchor="middle"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="700"
          fontSize="13"
          letterSpacing="1.6"
          fill="#F5AE13"
        >
          14 DECEMBER
        </text>
        <text
          x="110"
          y="198"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontStyle="italic"
          fontSize="13"
          fill={taglineColor}
        >
          Be the Light. Do Good.
        </text>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 340 68"
      height={height}
      role="img"
      aria-label="Good Deed Day — 14 December — Be the Light. Do Good."
      style={{ width: 'auto', ...style }}
    >
      {/* Rising Sun & Heart Emblem */}
      <g>
        <g stroke="#F5AE13" strokeWidth="2.6" strokeLinecap="round">
          <line x1="34" y1="6" x2="34" y2="13" />
          <line x1="16" y1="13" x2="21" y2="18" />
          <line x1="52" y1="13" x2="47" y2="18" />
          <line x1="8" y1="30" x2="15" y2="30" />
          <line x1="60" y1="30" x2="53" y2="30" />
        </g>
        <path d="M16 40C16 30 24 22 34 22C44 22 52 30 52 40H16Z" fill="#F5AE13" />
        <path
          d="M34 38.5C34 38.5 27.2 34 27.2 29.4C27.2 27.4 28.8 25.8 30.8 25.8C32.2 25.8 33.4 26.5 34 27.6C34.6 26.5 35.8 25.8 37.2 25.8C39.2 25.8 40.8 27.4 40.8 29.4C40.8 34 34 38.5 34 38.5Z"
          fill="#FFFFFF"
        />
        <path d="M9 43C22 38 46 38 59 43L56.5 47.5C44.5 43.2 23.5 43.2 11.5 47.5L9 43Z" fill={waveColor} />
        <path d="M14 50C25 46.5 43 46.5 54 50L51.8 53.6C41.8 50.6 26.2 50.6 16.2 53.6L14 50Z" fill={waveColor} opacity="0.82" />
      </g>

      {/* Wordmark */}
      <text
        x="74"
        y="30"
        fontFamily="'Plus Jakarta Sans', sans-serif"
        fontWeight="700"
        fontSize="21"
        letterSpacing="0.8"
        fill={titleColor}
      >
        GOOD DEED DAY
      </text>
      <text
        x="74"
        y="50"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontStyle="italic"
        fontSize="14.5"
        fill={taglineColor}
      >
        Be the Light. Do Good.
      </text>
      <text
        x="232"
        y="50"
        fontFamily="'Plus Jakarta Sans', sans-serif"
        fontWeight="700"
        fontSize="11.5"
        letterSpacing="1.1"
        fill="#F5AE13"
      >
        • 14 DEC
      </text>
    </svg>
  );
}

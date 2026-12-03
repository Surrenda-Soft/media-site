export type SocialDesignId = 'teal' | 'cream' | 'bondi';
export type SocialFormatId = 'square' | 'story' | 'wide';

export interface SocialDesign {
  id: SocialDesignId;
  name: string;
  logo: string;
  cssBackground: string;
  ink: string;
  sub: string;
}

export interface SocialFormat {
  id: SocialFormatId;
  label: string;
  hint: string;
  name: string;
  previewW: number;
  previewH: number;
  exportW: number;
  exportH: number;
  logoPct: number;
  headPx: number;
  padPx: number;
  gapPx: number;
}

export interface SocialSharePlatform {
  name: string;
  href: string;
}

export const SOCIAL_DESIGNS: Record<SocialDesignId, SocialDesign> = {
  teal: {
    id: 'teal',
    name: 'Teal',
    logo: '/assets/logos/GoodDeedLogo-Transparent-White.png',
    cssBackground: 'radial-gradient(70% 60% at 50% 30%, #0E5A66 0%, #073E48 70%)',
    ink: '#FFFFFF',
    sub: '#FFD25E',
  },
  cream: {
    id: 'cream',
    name: 'Sunshine',
    logo: '/assets/logos/GoodDeedLogo-Transparent-Vertical.png',
    cssBackground: 'radial-gradient(70% 60% at 50% 30%, #FFFFFF 0%, #FFF1CC 80%)',
    ink: '#073E48',
    sub: '#9A5B00',
  },
  bondi: {
    id: 'bondi',
    name: 'Bondi',
    logo: '/assets/logos/GoodDeedLogo-Transparent-White.png',
    cssBackground:
      "linear-gradient(180deg, rgba(7,62,72,0.42), rgba(7,62,72,0.84)), url('/images/bondi-hero.jpg') center / cover no-repeat",
    ink: '#FFFFFF',
    sub: '#FFD25E',
  },
};

export const SOCIAL_FORMATS: Record<SocialFormatId, SocialFormat> = {
  square: {
    id: 'square',
    label: 'Feed post',
    hint: 'Square',
    name: 'Square 1080 × 1080',
    previewW: 440,
    previewH: 440,
    exportW: 1080,
    exportH: 1080,
    logoPct: 58,
    headPx: 32,
    padPx: 32,
    gapPx: 18,
  },
  story: {
    id: 'story',
    label: 'Story',
    hint: 'Instagram, Facebook, TikTok',
    name: 'Story 1080 × 1920',
    previewW: 320,
    previewH: 569,
    exportW: 1080,
    exportH: 1920,
    logoPct: 80,
    headPx: 30,
    padPx: 28,
    gapPx: 40,
  },
  wide: {
    id: 'wide',
    label: 'Link post',
    hint: 'Facebook, LinkedIn, X',
    name: 'Landscape 1200 × 630',
    previewW: 500,
    previewH: 262,
    exportW: 1200,
    exportH: 630,
    logoPct: 42,
    headPx: 24,
    padPx: 24,
    gapPx: 20,
  },
};

export const DEFAULT_SITE_ORIGIN = 'https://good-deed-day-au.web.app';

export const DEFAULT_SOCIAL_CAPTION =
  'I did a good deed today for Good Deed Day. Do one too and help light up Australia on 14 December. #GoodDeedDay gooddeed.day';

export function getSocialSharePageUrl(
  designId: SocialDesignId,
  siteOrigin?: string
): string {
  const envOrigin = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env?.VITE_SITE_URL?.trim();
  const base = (siteOrigin || envOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  return `${base}/share/${designId}.html`;
}

export function buildSocialShareLinks(
  caption = DEFAULT_SOCIAL_CAPTION,
  shareUrl = DEFAULT_SITE_ORIGIN
): SocialSharePlatform[] {
  const withUrl = caption.includes(shareUrl) ? caption : `${caption} ${shareUrl}`;
  const text = encodeURIComponent(caption);
  const textWithUrl = encodeURIComponent(withUrl);
  const url = encodeURIComponent(shareUrl);
  return [
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { name: 'X', href: `https://twitter.com/intent/tweet?text=${text}&url=${url}` },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
    { name: 'WhatsApp', href: `https://wa.me/?text=${textWithUrl}` },
    { name: 'Threads', href: `https://www.threads.net/intent/post?text=${textWithUrl}` },
    {
      name: 'Email',
      href: `mailto:?subject=${encodeURIComponent('I did a good deed today')}&body=${textWithUrl}`,
    },
  ];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): void {
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = targetW / targetH;
  let drawW: number;
  let drawH: number;
  let offsetX = 0;
  let offsetY = 0;

  if (srcRatio > dstRatio) {
    drawH = targetH;
    drawW = targetH * srcRatio;
    offsetX = (targetW - drawW) / 2;
  } else {
    drawW = targetW;
    drawH = targetW / srcRatio;
    offsetY = (targetH - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export async function renderSocialCardToPngDataUrl(
  designId: SocialDesignId,
  formatId: SocialFormatId
): Promise<string> {
  const design = SOCIAL_DESIGNS[designId];
  const format = SOCIAL_FORMATS[formatId];
  const w = format.exportW;
  const h = format.exportH;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to create 2D canvas context.');
  }

  // 1. Background
  if (designId === 'bondi') {
    try {
      const bgImg = await loadImage('/images/bondi-hero.jpg');
      drawCoverImage(ctx, bgImg, w, h);
    } catch {
      ctx.fillStyle = '#073E48';
      ctx.fillRect(0, 0, w, h);
    }
    const overlay = ctx.createLinearGradient(0, 0, 0, h);
    overlay.addColorStop(0, 'rgba(7, 62, 72, 0.42)');
    overlay.addColorStop(1, 'rgba(7, 62, 72, 0.84)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.3, w * 0.04, w * 0.5, h * 0.3, Math.max(w, h) * 0.72);
    if (designId === 'teal') {
      grad.addColorStop(0, '#0E5A66');
      grad.addColorStop(1, '#073E48');
    } else {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(1, '#FFF1CC');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Foreground layout (Logo + Headline + Bar + Tag)
  const scale = w / format.previewW;
  const pad = format.padPx * scale;
  const gap = format.gapPx * scale;
  const headSize = Math.round(format.headPx * scale);
  const tagSize = Math.round(Math.max(12, Math.round(format.headPx * 0.45)) * scale);
  const isWide = formatId === 'wide';

  let logoImg: HTMLImageElement | null;
  try {
    logoImg = await loadImage(design.logo);
  } catch {
    logoImg = null;
  }

  const drawTextBlock = (centerX: number, topY: number) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = design.ink;
    ctx.font = `800 ${headSize}px "Plus Jakarta Sans", "DM Sans", sans-serif`;

    const lines = ['I did a good', 'deed today'];
    const lineHeight = headSize * 1.1;
    lines.forEach((line, idx) => {
      ctx.fillText(line, centerX, topY + idx * lineHeight);
    });

    const barY = topY + lines.length * lineHeight + 18 * scale * 0.5;
    const barW = 64 * scale;
    const barH = Math.max(4, 4 * scale);
    ctx.fillStyle = '#F5A623';
    ctx.fillRect(centerX - barW / 2, barY, barW, barH);

    ctx.fillStyle = design.sub;
    ctx.font = `700 ${tagSize}px "DM Sans", sans-serif`;
    ctx.fillText('#GoodDeedDay · gooddeed.day', centerX, barY + barH + 14 * scale * 0.6);
  };

  if (isWide) {
    const logoW = w * (format.logoPct / 100);
    const logoH = logoImg ? logoW * (logoImg.naturalHeight / logoImg.naturalWidth) : logoW * 0.45;
    const textColX = pad + logoW + gap + (w - pad * 2 - logoW - gap) / 2;
    if (logoImg) {
      ctx.drawImage(logoImg, pad, (h - logoH) / 2, logoW, logoH);
    }
    const totalTextH = headSize * 2.2 + 28 * scale + tagSize;
    drawTextBlock(textColX, (h - totalTextH) / 2);
  } else {
    const logoW = w * (format.logoPct / 100);
    const logoH = logoImg ? logoW * (logoImg.naturalHeight / logoImg.naturalWidth) : logoW * 0.45;
    const totalTextH = headSize * 2.2 + 28 * scale + tagSize;
    const totalH = logoH + gap + totalTextH;
    const startY = Math.max(pad, (h - totalH) / 2);
    if (logoImg) {
      ctx.drawImage(logoImg, (w - logoW) / 2, startY, logoW, logoH);
    }
    drawTextBlock(w / 2, startY + logoH + gap);
  }

  return canvas.toDataURL('image/png');
}

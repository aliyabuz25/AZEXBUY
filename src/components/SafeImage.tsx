import React, { useState, useRef, useEffect } from 'react';

/**
 * Optimizes external image URLs (Unsplash, Google UserContent, Pexels, Cloudinary)
 * by dynamically requesting next-gen WebP/AVIF formats, optimal dimensions, and compression.
 */
export function optimizeImageUrl(url: string | undefined | null, targetWidth: number = 800): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Unsplash CDN optimization: WebP auto-format, quality 75, target width
  if (trimmed.includes('images.unsplash.com')) {
    try {
      const u = new URL(trimmed);
      u.searchParams.set('auto', 'format');
      u.searchParams.set('fm', 'webp');
      if (!u.searchParams.has('q') || Number(u.searchParams.get('q')) > 75) {
        u.searchParams.set('q', '75');
      }
      const currentW = Number(u.searchParams.get('w'));
      if (!currentW || currentW > targetWidth) {
        u.searchParams.set('w', String(targetWidth));
      }
      return u.toString();
    } catch {
      return trimmed;
    }
  }

  // Local uploaded images -> backend WebP resizer & 1-year disk cache
  if (trimmed.startsWith('/uploads/') && !trimmed.endsWith('.svg')) {
    return `/api/img?url=${encodeURIComponent(trimmed)}&w=${targetWidth}`;
  }

  // Google aida-public images (large raw PNG/JPGs) -> backend WebP resizer & disk cache (also avoids ORB)
  if (trimmed.includes('lh3.googleusercontent.com/aida-public')) {
    return `/api/img?url=${encodeURIComponent(trimmed)}&w=${targetWidth}`;
  }

  // Pexels CDN optimization
  if (trimmed.includes('images.pexels.com')) {
    try {
      const u = new URL(trimmed);
      u.searchParams.set('auto', 'compress');
      u.searchParams.set('cs', 'tinysrgb');
      const currentW = Number(u.searchParams.get('w'));
      if (!currentW || currentW > targetWidth) {
        u.searchParams.set('w', String(targetWidth));
      }
      return u.toString();
    } catch {
      return trimmed;
    }
  }

  // Cloudinary optimization
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/image/upload/') && !trimmed.includes('f_auto')) {
    return trimmed.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${targetWidth},c_limit/`);
  }

  // Standard Google lh3 UserContent optimization
  if (trimmed.includes('lh3.googleusercontent.com') && !trimmed.includes('aida-public') && !trimmed.includes('=w')) {
    return `${trimmed}=w${targetWidth}-rw`;
  }

  return trimmed;
}

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackIcon?: string;
  fallbackText?: string;
  containerClassName?: string;
  targetWidth?: number;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt = '',
  className = '',
  fallbackIcon = 'fa-regular fa-image',
  fallbackText = 'Şəkil yoxdur',
  containerClassName = '',
  targetWidth = 600,
  loading = 'lazy',
  decoding = 'async',
  ...props
}) => {
  const [error, setError] = useState(false);
  const [usedFallbackSrc, setUsedFallbackSrc] = useState(false);
  const [loadingState, setLoadingState] = useState(Boolean(src));
  const imgRef = useRef<HTMLImageElement>(null);

  const optimizedSrc = optimizeImageUrl(src, targetWidth);
  const activeSrc = usedFallbackSrc ? (src || '') : optimizedSrc;
  const isInvalid = !src || typeof src !== 'string' || !src.trim() || src.includes('1542838132-92c53300491e');

  useEffect(() => {
    setError(false);
    setUsedFallbackSrc(false);
    setLoadingState(Boolean(src));
  }, [src]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoadingState(false);
    }
  }, [activeSrc]);

  if (isInvalid || error) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-slate-100/90 text-slate-400 p-3 select-none ${containerClassName}`}
        title={alt || fallbackText}
      >
        <div className="w-11 h-11 rounded-full bg-slate-200/80 border border-slate-300/60 flex items-center justify-center mb-1.5 text-slate-400 shadow-2xs">
          <i className={`${fallbackIcon} text-lg opacity-75`}></i>
        </div>
        {fallbackText ? (
          <span className="text-[11px] font-semibold text-slate-400 tracking-tight text-center px-1">
            {fallbackText}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${containerClassName}`}>
      {loadingState && (
        <div className="absolute inset-0 ghost-shimmer" aria-hidden="true" />
      )}
      <img
        ref={imgRef}
        src={activeSrc}
        alt={alt}
        loading={loading}
        decoding={decoding}
        referrerPolicy="no-referrer"
        onLoad={() => setLoadingState(false)}
        onError={() => {
          if (!usedFallbackSrc && optimizedSrc.startsWith('/api/img') && src) {
            setUsedFallbackSrc(true);
            return;
          }
          setError(true);
          setLoadingState(false);
        }}
        className={`${className} transition-opacity duration-300 ease-out ${loadingState ? 'opacity-0' : 'opacity-100'}`}
        {...props}
      />
    </div>
  );
};

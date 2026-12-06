import React, { useState } from 'react';
import { Film } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-[#101726] via-[#0D1320] to-[#080B11] border border-slate-800/80 flex flex-col items-center justify-center p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Film className="w-5 h-5 text-[#0070F3] mb-1.5 shrink-0" />
        <span className="text-xs font-medium text-slate-300 line-clamp-1">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

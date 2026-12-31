import React, { useState } from 'react';
import { BookOpen, Film, Image as ImageIcon } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackType?: 'photo' | 'book' | 'video';
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackType = 'photo',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`flex flex-col items-center justify-center bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 p-4 text-center ${className}`}>
        {fallbackType === 'book' ? (
          <BookOpen className="w-7 h-7 opacity-70 mb-2" />
        ) : fallbackType === 'video' ? (
          <Film className="w-7 h-7 opacity-70 mb-2" />
        ) : (
          <ImageIcon className="w-7 h-7 opacity-70 mb-2" />
        )}
        {fallbackTitle && (
          <span className="text-xs font-medium line-clamp-2 max-w-[160px]">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

import { useState } from 'react';
import { CupSoda, Salad } from 'lucide-react';
import { ProductCategory } from '../types';

interface ProductImageProps {
  src: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

export function ProductImage({ src, alt, category, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3EFE8] text-zinc-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        {category === 'jus' ? (
          <CupSoda className="h-8 w-8 text-emerald-700/70" />
        ) : (
          <Salad className="h-8 w-8 text-rose-700/70" />
        )}
        <span className="mt-2 px-3 text-center text-xs font-medium text-zinc-600">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

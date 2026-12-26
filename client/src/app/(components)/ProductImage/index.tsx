"use client";

import { useState } from "react";
import { Sprout } from "lucide-react";

type ProductImageProps = {
  src: string | null | undefined;
  alt: string;
  /** Tailwind size classes, e.g. "w-16 h-16". */
  className?: string;
};

/** A product's image, or a placeholder when it has none or it fails to load. */
const ProductImage = ({
  src,
  alt,
  className = "w-16 h-16",
}: ProductImageProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src && failedSrc !== src;

  return (
    <div
      className={`${className} shrink-0 overflow-hidden rounded-md bg-green-50 flex items-center justify-center`}
    >
      {showImage ? (
        // Image URLs can point at any host, which next/image would need
        // configured in advance, so use a plain <img>.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="w-full h-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <Sprout className="w-1/2 h-1/2 text-green-600" aria-label={alt} />
      )}
    </div>
  );
};

export default ProductImage;

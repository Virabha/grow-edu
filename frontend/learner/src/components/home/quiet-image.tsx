"use client";

import Image from "next/image";
import { useCallback, useState } from "react";

export function QuietImage({
  src,
  alt = "",
  sizes,
  priority = false,
  optimized = false,
  className,
  overlayClassName,
}: {
  src: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  optimized?: boolean;
  className?: string;
  overlayClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState("");
  const fail = useCallback(() => setFailedSrc(src), [src]);
  const checkLoaded = useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth === 0) fail();
    },
    [fail],
  );

  if (failedSrc === src) return null;
  const overlay = overlayClassName ? <span className={overlayClassName} aria-hidden /> : null;
  if (optimized) {
    return (
      <>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} onError={fail} />
        {overlay}
      </>
    );
  }
  return (
    <>
      <img
        ref={checkLoaded}
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={className}
        onError={fail}
      />
      {overlay}
    </>
  );
}

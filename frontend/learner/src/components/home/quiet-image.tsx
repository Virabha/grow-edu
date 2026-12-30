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
  const [loadedSrc, setLoadedSrc] = useState("");
  const fail = useCallback(() => setFailedSrc(src), [src]);
  const markLoaded = useCallback(() => setLoadedSrc(src), [src]);
  const checkLoaded = useCallback(
    (node: HTMLImageElement | null) => {
      if (!node?.complete) return;
      if (node.naturalWidth === 0) fail();
      else markLoaded();
    },
    [fail, markLoaded],
  );

  if (failedSrc === src) return null;
  const overlay = overlayClassName && loadedSrc === src ? <span className={overlayClassName} aria-hidden /> : null;
  if (optimized) {
    return (
      <>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} onLoad={markLoaded} onError={fail} />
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
        onLoad={markLoaded}
        onError={fail}
      />
      {overlay}
    </>
  );
}

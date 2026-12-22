import { fallbackSrc, imageInfo, srcSet } from "@/lib/media";

type Props = {
  name: string;
  alt: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  /** the LCP candidate: loads first, never lazily */
  priority?: boolean;
};

export function ResponsiveImage({ name, alt, sizes, className, imgClassName, priority }: Props) {
  const { width, height } = imageInfo(name);
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(name, "avif")} sizes={sizes} />
      <img
        src={fallbackSrc(name)}
        srcSet={srcSet(name, "webp")}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        className={imgClassName}
        decoding="async"
        {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      />
    </picture>
  );
}

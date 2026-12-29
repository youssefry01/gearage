import Image from "next/image";

/**
 * Two to four photos of a bundle's parts, side by side in one frame. Nobody photographs a bundle the store puts together
 * itself, and its parts say more than a drawing. The photos are shown as they are, only smaller. Fills its positioned
 * parent; with three, the first takes the full width.
 */
export function PartPictures({
  urls,
  label,
  sizes,
  priority = false,
  className = "",
}: {
  urls: readonly string[];
  label: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      data-testid="part-pictures"
      className={`absolute inset-0 grid grid-cols-2 gap-px bg-white ${className}`}
    >
      {urls.map((url, i) => (
        <span
          key={url}
          className={`relative min-h-0 ${i === 0 && urls.length === 3 ? "col-span-2" : ""}`}
        >
          <Image
            src={url}
            alt=""
            fill
            sizes={sizes}
            priority={priority && i < 2}
            className="product-picture object-contain p-2"
          />
        </span>
      ))}
    </div>
  );
}

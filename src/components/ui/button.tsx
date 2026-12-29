import type { ButtonHTMLAttributes, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "link";
export type ButtonSize = "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium select-none " +
  "transition-[background-color,color,border-color,box-shadow,transform] duration-base ease-standard " +
  "active:scale-[0.97] motion-reduce:active:scale-100 " +
  // No pointer-events-none on :disabled, so the global not-allowed cursor shows; a disabled <button> receives no click.
  // aria-disabled (a link styled as a button) is still not clickable: the component that renders it removes href.
  "disabled:opacity-50 disabled:active:scale-100 aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  /** One per view: the thing most people came to do. */
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover hover:shadow-md",
  /** Every other action: a quiet tone, no frame. */
  secondary: "bg-secondary text-secondary-foreground hover:bg-accent",
  /** On a picture or a colored area, where a tone would disappear. */
  outline: "border border-input text-foreground hover:border-foreground hover:bg-accent",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
  link: "text-link underline underline-offset-4 hover:text-link-hover",
};

// Every size keeps a 44px touch target (min-h-11 = 2.75rem); with a mouse the page is one step smaller (globals.css).
const sizes: Record<ButtonSize, string> = {
  md: "min-h-11 min-w-11 px-5 py-2",
  lg: "min-h-12 min-w-12 px-7 py-2.5",
  icon: "size-11",
};

/** Class string for anything that should look like a button (links included). */
export function buttonStyles({
  variant = "primary",
  size = "md",
}: { variant?: ButtonVariant; size?: ButtonSize } = {}) {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({ variant, size, className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={`${buttonStyles({ variant, size })} ${className ?? ""}`}
      {...props}
    />
  );
}

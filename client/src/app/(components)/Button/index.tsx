import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "border-brand bg-brand text-on-brand hover:bg-brand-strong",
  secondary: "border-line bg-surface text-ink hover:bg-canvas",
  ghost: "border-transparent text-muted hover:bg-sunken hover:text-ink",
  danger: "border-danger bg-danger text-on-brand hover:bg-danger/90",
};

export type ButtonVariant = keyof typeof variants;

/** The button look on its own, for links that should look like buttons. */
export const buttonClass = (variant: ButtonVariant = "secondary") =>
  `inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-control border px-3.5 font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 ${variants[variant]}`;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

const Button = ({
  variant,
  className = "",
  type = "button",
  ...props
}: ButtonProps) => (
  <button
    type={type}
    className={`${buttonClass(variant)} ${className}`}
    {...props}
  />
);

export default Button;

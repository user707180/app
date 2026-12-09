import { Link, type LinkProps } from "react-router";
import { buttonClasses, type ButtonVariant } from "./buttonStyles";

export function ButtonLink({
  variant = "primary",
  className = "",
  ...rest
}: LinkProps & { variant?: ButtonVariant }) {
  return (
    <Link className={`${buttonClasses(variant)} ${className}`} {...rest} />
  );
}

import { useId } from "react";
import type { ElementType, HTMLAttributes, ReactNode } from "react";

export interface BoxProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Look of the panel. Only "board" has components in wave 1. */
  variant?: "board" | "noir";
  as?: "section" | "div" | "article" | "aside";
  title: string;
  /** Level of the title's heading; 2 unless the box sits inside another box. */
  headingLevel?: 2 | 3 | 4;
  children?: ReactNode;
}

/** A framed panel: cardboard with a hard shadow, and a heading. Place it inside `.jc-root`. */
export function Box({ variant = "board", as = "section", title, headingLevel = 2, className, children, ...rest }: BoxProps) {
  const headingId = useId();
  const Tag: ElementType = as;
  const Heading: ElementType = `h${headingLevel}`;
  const classes = ["jc-box", `jc-box--${variant}`, className].filter(Boolean).join(" ");
  return (
    <Tag className={classes} aria-labelledby={as === "div" ? undefined : headingId} {...rest}>
      <Heading id={headingId} className="jc-heading jc-box-title">
        {title}
      </Heading>
      {children}
    </Tag>
  );
}

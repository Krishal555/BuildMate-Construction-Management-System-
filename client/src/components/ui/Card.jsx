import React from "react";

/**
 * Premium Card Component for BuildMate Construction Management System.
 * Enforces unified typography, spacing tokens, light/dark modes, and interactive hover mechanics.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card content.
 * @param {string} [props.className] - Additional utility classes.
 * @param {string|React.ComponentType} [props.as="section"] - Element tag type.
 * @param {"default"|"static"|"metric"|"blueprint"} [props.variant="default"] - Card style preset.
 * @param {"none"|"sm"|"md"|"lg"|"xl"} [props.padding="md"] - Padding standard (sm=p-4, md=p-6, lg=p-8).
 * @param {"none"|"sm"|"md"|"lg"|"xl"|"2xl"|"3xl"} [props.radius="2xl"] - Standardized border radius.
 * @param {"none"|"primary"|"success"|"warning"|"danger"|"info"} [props.accent="none"] - Optional left accent border.
 * @param {boolean} [props.glass=false] - Enables premium glassmorphism background.
 */
export default function Card({
  children,
  className = "",
  as: Tag = "section",
  variant = "default",
  padding = "md",
  radius = "2xl",
  accent = "none",
  glass = false,
  ...props
}) {
  // Spacing / Padding tokens
  const paddings = {
    none: "p-0",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
    xl: "p-10",
  };

  // Radius tokens matching our design system
  const radii = {
    none: "rounded-none",
    xs: "rounded-sm",
    sm: "rounded-md",
    md: "rounded-lg",
    lg: "rounded-xl",
    xl: "rounded-2xl",
    "2xl": "rounded-3xl",
  };

  // Left Border Accents
  const accents = {
    none: "",
    primary: "border-l-4 border-l-primary",
    success: "border-l-4 border-l-emerald-500",
    warning: "border-l-4 border-l-amber-500",
    danger: "border-l-4 border-l-rose-500",
    info: "border-l-4 border-l-blue-500",
  };

  // Choose base styling variant class
  let variantClass = "card";
  if (variant === "static") {
    variantClass = "card card-static";
  } else if (variant === "metric") {
    variantClass = "card-metric";
  } else if (variant === "blueprint") {
    variantClass = "card-blueprint";
  }

  // Premium Glassmorphism overlays
  const glassClass = glass
    ? "backdrop-blur-md bg-white/70 dark:bg-slate-900/60"
    : "";

  // Combine styles with Tailwind class validation
  const classes = [
    variantClass,
    paddings[padding],
    radii[radius],
    accents[accent],
    glassClass,
    "transition-all duration-300 ease-out border border-border/80 dark:border-border/30",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag className={classes} {...props}>
      {children}
    </Tag>
  );
}

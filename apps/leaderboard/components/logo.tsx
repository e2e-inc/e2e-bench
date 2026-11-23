// The e2e logo, copied from e2e-site/apps/design-system/components/primitives.tsx.

export const logos = {
  logotype: {
    viewBox: "0 0 710.544 247.35",
    rects: [
      [272.275, 0, 157.615, 33.3111],
      [47.0224, 42.8102, 143.965, 33.311],
      [253.797, 42.8102, 62.572, 33.311],
      [385.796, 42.8102, 62.572, 33.311],
      [520.093, 42.8102, 143.964, 33.311],
      [18.4779, 85.6203, 57.0888, 33.3107],
      [162.017, 85.6203, 57.939, 33.3107],
      [367.318, 85.6203, 62.572, 33.3107],
      [491.548, 85.6203, 57.089, 33.3107],
      [635.088, 85.6203, 57.939, 33.3107],
      [0, 128.43, 237.473, 33.312],
      [323.224, 128.43, 62.572, 33.312],
      [473.071, 128.43, 237.473, 33.312],
      [276.045, 171.229, 62.572, 33.311],
      [7.1852, 171.241, 57.0889, 33.311],
      [480.256, 171.241, 57.089, 33.311],
      [47.0248, 214.039, 143.961, 33.311],
      [253.797, 214.039, 197.925, 33.311],
      [520.096, 214.039, 143.961, 33.311],
    ],
  },
  sign: {
    viewBox: "0 0 549.663 869.795",
    rects: [
      [108.84, 0, 333.224, 77.103],
      [42.7695, 99.0899, 132.139, 77.1031],
      [375.011, 99.0899, 134.106, 77.1031],
      [0, 198.18, 549.663, 77.103],
      [16.6312, 297.27, 132.14, 77.103],
      [108.845, 396.333, 333.219, 77.103],
      [16.6312, 495.422, 132.14, 77.103],
      [0, 594.512, 549.663, 77.103],
      [42.7695, 693.602, 132.139, 77.103],
      [375.011, 693.602, 134.106, 77.103],
      [108.84, 792.692, 333.224, 77.103],
    ],
  },
} as const;
export type LogoVariant = keyof typeof logos;

/** The official e2e mark. It fills with `currentColor`; size it by width or height. */
export function Logo({
  variant = "logotype",
  label = "e2e",
  className = "",
}: {
  variant?: LogoVariant;
  /** Accessible name. Pass "" when visible text beside the logo already names it. */
  label?: string;
  className?: string;
}) {
  const logo = logos[variant];
  return (
    <svg
      viewBox={logo.viewBox}
      fill="currentColor"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      {logo.rects.map(([x, y, width, height]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} />
      ))}
    </svg>
  );
}

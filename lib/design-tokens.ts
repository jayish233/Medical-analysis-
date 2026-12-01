/**
 * Mirror of the colour tokens in app/globals.css, for renderers that can't read
 * CSS variables (PDF, ImageResponse). Keep in sync with globals.css.
 */
export const tokens = {
  paper: "#f7f5f0",
  surface: "#ffffff",
  ink: "#0f1b2d",
  inkMuted: "#5b6575",
  line: "#e2ded5",
  critical: "#d93025",
} as const;

/**
 * Modern design system for "Whatever, Laugh."
 *
 * Design language: dark glassmorphism with warm gold accents,
 * generous spacing, refined typography, and smooth micro-interactions.
 */

export const colors = {
  // Backgrounds — deeper, richer darks
  background: "#060810",
  surface: "rgba(255, 255, 255, 0.04)",
  surfaceElevated: "rgba(255, 255, 255, 0.07)",
  surfaceHover: "rgba(255, 255, 255, 0.10)",

  // Glass — refined frosted layers
  glass: "rgba(255, 255, 255, 0.05)",
  glassBorder: "rgba(255, 255, 255, 0.08)",
  glassLight: "rgba(255, 255, 255, 0.07)",

  // Legacy panel aliases (for backward compat)
  panel: "rgba(255, 255, 255, 0.05)",
  panelLight: "rgba(255, 255, 255, 0.08)",

  // Primary accent — warm gold with more depth
  gold: "#f5c842",
  goldLight: "#ffe07a",
  goldDark: "#c9a020",
  goldMuted: "rgba(245, 200, 66, 0.12)",
  goldGlow: "rgba(245, 200, 66, 0.20)",

  // Secondary accent — warm orange
  accent: "#ff9f43",
  accentLight: "#ffbe76",
  accentMuted: "rgba(255, 159, 67, 0.12)",

  // Text — improved contrast hierarchy
  text: "#f4f4f6",
  textSecondary: "#9ca0ab",
  muted: "#5d6170",

  // Semantic
  danger: "#ff6b6b",
  dangerMuted: "rgba(255, 107, 107, 0.12)",
  success: "#51cf66",
  successMuted: "rgba(81, 207, 102, 0.12)",

  // Gradients (as arrays for LinearGradient)
  gradientBackground: ["#060810", "#0a0e18", "#0f1422"] as const,
  gradientGold: ["#f5c842", "#f0a030"] as const,
  gradientGoldSubtle: [
    "rgba(245,200,66,0.12)",
    "rgba(255,159,67,0.06)",
  ] as const,
  gradientCard: [
    "rgba(255,255,255,0.06)",
    "rgba(255,255,255,0.02)",
  ] as const,
  gradientAccent: ["#ff9f43", "#f5c842"] as const,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  massive: 64,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 50,
  round: 999,
} as const;

export const typography = {
  hero: {
    fontSize: 38,
    fontWeight: "800" as const,
    color: colors.text,
    letterSpacing: -0.8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700" as const,
    color: colors.text,
    letterSpacing: -0.4,
  },
  heading: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: colors.text,
    letterSpacing: -0.1,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    letterSpacing: 0.1,
  },
  body: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  label: {
    fontSize: 12,
    color: colors.muted,
    letterSpacing: 0.6,
    textTransform: "uppercase" as const,
  },
  caption: {
    fontSize: 11,
    color: colors.muted,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
  },
};

/** Shared shadow for elevated elements */
export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  md: {
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  lg: {
    shadowColor: "#000",
    shadowOpacity: 0.38,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  gold: {
    shadowColor: colors.gold,
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
} as const;

/** Glass card style mixin — refined borders and softer fill */
export const glassCard = {
  backgroundColor: colors.glass,
  borderRadius: radii.xxl,
  borderWidth: 1,
  borderColor: colors.glassBorder,
} as const;

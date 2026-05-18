import {
  BrandVariants,
  createLightTheme,
  Theme,
} from "@fluentui/react-components";

// Highpar brand palette (exact hex provided by the brand guidelines).
export const palette = {
  azulHigh: "#1b365d",
  azul2: "#3c617a",
  azul3: "#6d899c",
  cinza1: "#a3b6bf",
  cinza2: "#ced8de",
  amareloOuro: "#ce8b42",
  amareloSunset: "#f2d0a4",
  verdigris: "#566b6b",
  cinzaPalha: "#e8e3d6",
} as const;

// Fluent brand ramp anchored on Azul High (#1b365d) at slot 80 — the slot
// Fluent uses for the primary background (buttons, active accents). Lighter
// slots reuse Azul 2/3 and the brand grays; darker slots are derived.
const highparBrand: BrandVariants = {
  10: "#040810",
  20: "#0a1322",
  30: "#0f1f38",
  40: "#132949",
  50: "#163055",
  60: "#193459",
  70: "#1a355b",
  80: "#1b365d", // Azul High — primary
  90: "#2c4c6b",
  100: "#3c617a", // Azul 2
  110: "#557489",
  120: "#6d899c", // Azul 3
  130: "#88a0af",
  140: "#a3b6bf", // Cinza 1
  150: "#bccad2",
  160: "#ced8de", // Cinza 2
};

const base = createLightTheme(highparBrand);

// Semantic overrides so neutrals/strokes also follow the brand grays.
export const highparTheme: Theme = {
  ...base,
  colorNeutralStroke1: palette.cinza1,
  colorNeutralStroke2: palette.cinza2,
  colorNeutralStroke3: palette.cinza2,
  colorNeutralBackground2: palette.cinzaPalha,
  colorNeutralForeground2: palette.azul2,
  colorNeutralForeground3: palette.azul3,
  colorBrandForeground1: palette.azulHigh,
  colorBrandForeground2: palette.azul2,
};

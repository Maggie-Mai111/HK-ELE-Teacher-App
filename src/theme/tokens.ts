export const colors = {
  canvas: "#F5F7F4",
  surface: "#FFFFFF",
  ink: "#17231B",
  muted: "#52615A",
  border: "#CCD6CF",
  primary: "#176B45",
  primarySoft: "#DCEFE5",
  accent: "#B75D16",
  focus: "#0A65C0",
  danger: "#A52A2A",
  dangerSoft: "#FCE8E6",
  warningSoft: "#FFF2D8",
  subdued: "#EEF2EF",
  cpb: "#6D3BB5",
  cpbSoft: "#EEE5FA",
  hkTop: "#006D77",
  hkTopSoft: "#D8F1F0",
  hkNext: "#9A4D00",
  hkNextSoft: "#FFF0D6",
  hkLater: "#4F5D75",
  hkLaterSoft: "#E9EDF4",
  custom: "#8A1C5A",
  customSoft: "#F8E1EF",
  morphologyPrefix: "#6D3BB5",
  morphologyRoot: "#176B45",
  morphologySuffix: "#B75D16",
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const typeScale = {
  pageTitle: { fontSize: 24, lineHeight: 30 },
  wordTitle: { fontSize: 26, lineHeight: 32 },
  section: { fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 23 },
  reading: { fontSize: 17, lineHeight: 27 },
  support: { fontSize: 14, lineHeight: 20 },
  control: { fontSize: 15, lineHeight: 21 },
  nav: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 17 },
} as const;

export const touchTarget = 44;

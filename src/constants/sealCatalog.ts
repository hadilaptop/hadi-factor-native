import type { ImageSourcePropType } from "react-native";

export type SealTemplate = {
  id: string;
  title: string;
  kind: "vector" | "image";
  source?: ImageSourcePropType;
};

export const SEAL_TEMPLATES: SealTemplate[] = [
  { id: "round", title: "دایره‌ای رسمی", kind: "vector" },
  { id: "rect", title: "مستطیلی", kind: "vector" },
  { id: "oval", title: "بیضی", kind: "vector" },
  { id: "badge", title: "نشان‌دار", kind: "vector" },
  { id: "hexagon", title: "شش‌ضلعی", kind: "vector" },
  { id: "shield", title: "سپر", kind: "vector" },
  { id: "diamond", title: "لوزی", kind: "vector" },
  { id: "ornate", title: "دایره تزئینی", kind: "vector" },
];

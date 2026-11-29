import type { ImageSourcePropType } from "react-native";

/**
 * برای افزودن مهر تصویری AI:
 * 1) فایل PNG/JPG را در assets/seals بگذار.
 * 2) یک گزینه با kind: "image" و source: require(...) به این فهرست اضافه کن.
 * نام شرکت به‌صورت متن روی قسمت خالی تصویر قرار می‌گیرد.
 */
export type SealTemplate = {
  id: string;
  title: string;
  kind: "vector" | "image";
  source?: ImageSourcePropType;
};

export const SEAL_TEMPLATES: SealTemplate[] = [
  {
    id: "company-png",
    title: "مهر رسمی شرکت",
    kind: "image",
    source: require("../../assets/seals/company-seal.png"),
  },
  { id: "round", title: "دایره‌ای رسمی", kind: "vector" },
  { id: "rect", title: "مستطیلی", kind: "vector" },
  { id: "oval", title: "بیضی", kind: "vector" },
  { id: "badge", title: "نشان‌دار", kind: "vector" },
  { id: "hexagon", title: "شش‌ضلعی", kind: "vector" },
  { id: "shield", title: "سپر", kind: "vector" },
  { id: "diamond", title: "لوزی", kind: "vector" },
  { id: "ornate", title: "دایره تزئینی", kind: "vector" },
];

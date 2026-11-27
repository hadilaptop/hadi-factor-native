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
  { id: "round", title: "دایره‌ای رسمی", kind: "vector" },
  { id: "rect", title: "مستطیلی", kind: "vector" },
  { id: "oval", title: "بیضی", kind: "vector" },
  { id: "badge", title: "نشان‌دار", kind: "vector" },
];

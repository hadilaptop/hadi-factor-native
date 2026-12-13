import React from "react";
import { LinearGradient } from "expo-linear-gradient";
import CompanySeal from "../components/CompanySeal";
import { SEAL_TEMPLATES } from "../constants/sealCatalog";
import {
  View,
  Text,
  StyleSheet,
  Image,
  useWindowDimensions,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

// --- توابع کمکی ---
const toPersianDigits = (str: string | number) => {
  if (str === null || str === undefined) return "";
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return str.toString().replace(/\d/g, (x) => persianDigits[parseInt(x, 10)]);
};

const formatNumber = (num: number | string) => {
  if (!num) return "";
  const cleanNum = num
    .toString()
    .replace(/,/g, "")
    .replace(/[۰-۹]/g, (c) => "0123456789"[c.charCodeAt(0) - 1776]);
  if (isNaN(Number(cleanNum)) || cleanNum === "") return "";
  return toPersianDigits(Number(cleanNum).toLocaleString("en-US"));
};

const parseNumber = (str: string | number) => {
  if (!str) return 0;
  if (typeof str === "number") return str;
  const englishStr = str
    .toString()
    .replace(/[۰-۹]/g, (c) => "0123456789"[c.charCodeAt(0) - 1776])
    .replace(/,/g, "");
  return parseInt(englishStr, 10) || 0;
};

interface InvoicePreviewProps {
  invoiceType: string;
  invoiceTheme?: string;
  sellerName: string;
  sellerAddress: string;
  sellerPhone: string;
  sellerLandline: string;
  sellerEconomicCode: string;
  sellerLogo: string | null;
  sellerSeal: string | null;
  sellerSealTemplateId?: string | null;
  sellerSignature: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  buyerName: string;
  buyerPhone: string;
  buyerEconomicCode: string;
  buyerAddress: string;
  rows: any[];
  grandTotal: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  finalTotal: number;
  amountInWords: string;
  noteText: string;
  captureTargetRef?: React.RefObject<React.ComponentRef<typeof View> | null>;
  isCapturing?: boolean;
}

const CARD_WIDTH = 1100;
const CARD_MIN_HEIGHT = 1250;

export default function InvoicePreview({
  invoiceType,
  invoiceTheme = "blue",
  sellerName,
  sellerAddress,
  sellerPhone,
  sellerLandline,
  sellerEconomicCode,
  sellerLogo,
  sellerSeal,
  sellerSealTemplateId,
  sellerSignature,
  invoiceNumber,
  invoiceDate,
  buyerName,
  buyerPhone,
  buyerEconomicCode,
  buyerAddress,
  rows,
  grandTotal,
  discountAmount,
  taxPercent,
  taxAmount,
  finalTotal,
  amountInWords,
  noteText,
  captureTargetRef,
  isCapturing = false,
}: InvoicePreviewProps) {
  const { width, height } = useWindowDimensions();
  const themes: Record<
    string,
    {
      primary: string;
      secondary: string;
      light: string;
      border: string;
      buyer: string;
      buyerGradient: [string, string];
      finalTotalGradient: [string, string];
      tableHeader: string;
      meta: string | [string, string];
    }
  > = {
    gold: {
      primary: "#bf9758",
      secondary: "#c69c3f",
      light: "#fff5d9",
      border: "#4b4229",
      buyer: "#efd69d",
      buyerGradient: ["#fff5d9", "#efd69d"],
      finalTotalGradient: ["#ffe9ad", "#e8c77d"],
      tableHeader: "#efd69d",
      meta: ["#fff5d9", "#efd69d"],
    },
    blue: {
      primary: "#0f4c75",
      secondary: "#3282b8",
      light: "#cff0ff",
      border: "#244961",
      buyer: "#9addff",
      buyerGradient: ["#cff0ff", "#9addff"],
      finalTotalGradient: ["#b9dae9", "#8ac8eb"],
      tableHeader: "#9addff",
      meta: ["#cff0ff","#9addff"]
    },
    red: {
      primary: "#a10000",
      secondary: "#d64545",
      light: "#fee4e4",
      border: "#592626",
      buyer: "#feb8b8",
      buyerGradient: ["#fff0f0", "#feb8b8"],
      finalTotalGradient: ["#f5c4c4", "#efaaaa"],
      tableHeader: "#feb8b8",
      meta: ["#fff0f0", "#feb8b8"],
    },
    green: {
      primary: "#127547",
      secondary: "#2c9a68",
      light: "#def3e7",
      border: "#185335",
      buyer: "#8ed9a8",
      buyerGradient: ["#edf7f0", "#8ed9a8"],
      finalTotalGradient: ["#c1ebcc", "#a9d8b8"],
      tableHeader: "#8ed9a8",
      meta: ["#edf7f0", "#8ed9a8"],
    },
    teal: {
      primary: "#13899d",
      secondary: "#32aabd",
      light: "#d5edf0",
      border: "#18454a",
      buyer: "#91c5cb",
      buyerGradient: ["#e7f5f6", "#91c5cb"],
      finalTotalGradient: ["#b3d9db", "#9bd5dc"],
      tableHeader: "#91c5cb",
      meta: ["#e7f5f6", "#91c5cb"],
    },
  };
  const themeColors = themes[invoiceTheme] || themes.blue;
  const viewportHeight = Math.max(height - 260, 300);
  const initialScale = Math.min(Math.max((width - 30) / CARD_WIDTH, 0.1), 1);
  const initialTranslateY = 0;
  const scale = useSharedValue(initialScale);
  const savedScale = useSharedValue(initialScale);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(initialTranslateY);
  const cardHeight = useSharedValue(CARD_MIN_HEIGHT + 48);
  const centeredTranslateY = useSharedValue(initialTranslateY);
  const lastPanTranslationX = useSharedValue(0);
  const lastPanTranslationY = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      const nextScale = Math.max(
        0.1,
        Math.min(4, savedScale.value * event.scale),
      );
      const scaleRatio = nextScale / scale.value;

      translateX.value +=
        (event.focalX - (CARD_WIDTH + 48) / 2 - translateX.value) *
        (1 - scaleRatio);
      translateY.value += (event.focalY - translateY.value) * (1 - scaleRatio);
      scale.value = nextScale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const pan = Gesture.Pan()
    .minPointers(1)
    .maxPointers(1)
    .onBegin(() => {
      lastPanTranslationX.value = 0;
      lastPanTranslationY.value = 0;
    })
    .onUpdate((event) => {
      if (event.numberOfPointers > 1) {
        lastPanTranslationX.value = event.translationX;
        lastPanTranslationY.value = event.translationY;
        return;
      }
      translateX.value += event.translationX - lastPanTranslationX.value;
      translateY.value += event.translationY - lastPanTranslationY.value;
      lastPanTranslationX.value = event.translationX;
      lastPanTranslationY.value = event.translationY;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(250)
    .maxDistance(10)
    .onEnd(() => {
      scale.value = withTiming(initialScale, { duration: 250 });
      savedScale.value = initialScale;
      translateX.value = withTiming(0, { duration: 250 });
      translateY.value = withTiming(centeredTranslateY.value, {
        duration: 250,
      });
    });

  const gestures = Gesture.Simultaneous(pinch, pan, doubleTap);
  const animatedCardStyle = useAnimatedStyle(() => ({
    transformOrigin: "top center",
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
      <View
        style={[styles.previewViewport, { height: viewportHeight }]}
        onLayout={(event) => {
          centeredTranslateY.value = 0;
          translateY.value = centeredTranslateY.value;
        }}
      >
        <GestureDetector gesture={gestures}>
          <Animated.View style={styles.previewCardContent}>
            <Animated.View
              ref={captureTargetRef}
              collapsable={false}
              onLayout={(event) => {
                cardHeight.value = event.nativeEvent.layout.height;
                centeredTranslateY.value = 0;
                translateY.value = centeredTranslateY.value;
              }}
              style={[
                styles.previewCard,
                { backgroundColor: isCapturing ? "#ffffff" : "transparent" },
                animatedCardStyle,
              ]}
            >
              <View
                collapsable={false}
                style={[
                  styles.invoiceInner,
                  { borderColor: themeColors.primary },
                ]}
              >
                <View
                  style={[
                    styles.previewHeader,
                    { borderBottomColor: themeColors.secondary },
                  ]}
                >
                  <View style={styles.companyHeaderRow}>
                    <View style={styles.companyHeaderDetails}>
                      <View style={styles.companyNameRow}>
                        {sellerLogo ? (
                          <Image
                            source={{ uri: sellerLogo }}
                            style={styles.sellerLogo}
                          />
                        ) : null}
                        <Text
                          style={[
                            styles.previewSubBrand,
                            { color: themeColors.primary, paddingHorizontal: sellerLogo ? 0 : 28 },
                          ]}
                        >
                          {sellerName || "نام شرکت"}
                        </Text>
                      </View>
                      {sellerAddress ? (
                        <Text
                          style={[
                            styles.companyHeaderText,
                            styles.companyAddressText,
                          ]}
                        >
                          آدرس: {sellerAddress}
                        </Text>
                      ) : null}
                      {sellerPhone || sellerLandline ? (
                        <Text style={styles.companyHeaderText}>
                          تلفن:{" "}
                          {[sellerLandline, sellerPhone]
                            .filter(Boolean)
                            .map((number) => toPersianDigits(number))
                            .join(" - ")}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.headerLeftInfo}>
                      <Text style={[styles.previewTitle, { color: themeColors.primary }]}>{invoiceType}</Text>
                      {sellerEconomicCode ? (
                        <Text
                          style={[
                            styles.sellerEconomicCodeBadge,
                            {
                              backgroundColor: themeColors.light,
                              borderColor: themeColors.border,
                            },
                          ]}
                        >
                          کد اقتصادی: {toPersianDigits(sellerEconomicCode)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>

                <LinearGradient
                  colors={
                    Array.isArray(themeColors.meta)
                      ? themeColors.meta
                      : [themeColors.meta, themeColors.meta]
                  }
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={[
                    styles.previewMeta,
                    { borderColor: themeColors.border },
                  ]}
                >
                  <View
                    style={styles.metaItem}
                  >
                    <Text style={styles.previewMetaLabel}>تاریخ فاکتور:</Text>
                    <Text
                      style={[
                        styles.previewMetaValue,
                        { borderColor: themeColors.secondary },
                      ]}
                    >
                      {toPersianDigits(invoiceDate)}
                    </Text>
                  </View>
                  <View
                    style={styles.metaItem}
                  >
                    <Text style={styles.previewMetaLabel}>شماره فاکتور:</Text>
                    <Text
                      style={[
                        styles.previewMetaValue,
                        { borderColor: themeColors.secondary },
                      ]}
                      numberOfLines={1}
                    >
                      {toPersianDigits(invoiceNumber)}
                    </Text>
                  </View>
                </LinearGradient>

                <View style={styles.previewParties}>
                  <View
                    style={[
                      styles.buyerLabelBox,
                      {
                        backgroundColor: themeColors.buyer,
                        borderColor: themeColors.border,
                      },
                    ]}
                  >
                    <Text style={styles.buyerLabel}>خریدار</Text>
                  </View>
                  <LinearGradient
                    colors={themeColors.buyerGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[
                      styles.previewBuyerBox,
                      {
                        borderColor: themeColors.border,
                        alignItems:
                          buyerAddress || buyerEconomicCode
                            ? "center"
                            : "flex-start",
                      },
                    ]}
                  >
                    <View style={styles.buyerMainInfo}>
                      <Text style={styles.previewBuyerName} numberOfLines={2}>
                        {buyerName || "وارد نشده"}
                      </Text>
                      {buyerAddress ? (
                        <Text style={styles.previewBuyerDetails}>
                          آدرس: {buyerAddress}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.buyerExtraInfo}>
                      {buyerEconomicCode ? (
                        <Text style={styles.previewBuyerDetails}>
                          کد اقتصادی: {toPersianDigits(buyerEconomicCode)}
                        </Text>
                      ) : null}
                      {buyerPhone ? (
                        <Text style={styles.previewBuyerDetails}>
                          شماره تماس: {toPersianDigits(buyerPhone)}
                        </Text>
                      ) : null}
                    </View>
                  </LinearGradient>
                </View>

                <View
                  style={[
                    styles.previewTable,
                    { borderColor: themeColors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.previewTableHeader,
                      {
                        backgroundColor: themeColors.tableHeader,
                        borderBottomColor: themeColors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.previewTh,
                        { borderLeftColor: themeColors.border },
                        styles.colIndex,
                      ]}
                    >
                      ردیف
                    </Text>
                    <Text
                      style={[
                        styles.previewTh,
                        { borderLeftColor: themeColors.border },
                        styles.colDescription,
                      ]}
                    >
                      شرح کالا
                    </Text>
                    <Text
                      style={[
                        styles.previewTh,
                        { borderLeftColor: themeColors.border },
                        styles.colQuantity,
                      ]}
                    >
                      تعداد
                    </Text>
                    <Text
                      style={[
                        styles.previewTh,
                        { borderLeftColor: themeColors.border },
                        styles.colUnitPrice,
                      ]}
                    >
                      قیمت واحد (ریال)
                    </Text>
                    <Text
                      style={[
                        styles.previewTh,
                        { borderLeftColor: themeColors.border },
                        styles.colTotal,
                      ]}
                    >
                      جمع کل (ریال)
                    </Text>
                  </View>
                  {rows.map((row: any, idx: number) => {
                    const quantity =
                      row.quantity === "" || row.quantity === undefined
                        ? 1
                        : parseNumber(row.quantity) || 1;
                    const price =
                      row.unitPrice === "" || row.unitPrice === undefined
                        ? 0
                        : parseNumber(row.unitPrice) || 0;
                    return (
                      <View
                        key={row.id ?? idx}
                        style={[
                          styles.previewTableRow,
                          { backgroundColor: "#ffffff", borderBottomColor: themeColors.border },
                        ]}
                      >
                        <Text
                          style={[
                            styles.previewTd,
                            { borderLeftColor: themeColors.border },
                            styles.colIndex,
                          ]}
                        >
                          {toPersianDigits(idx + 1)}
                        </Text>
                        <Text
                          style={[
                            styles.previewTd,
                            { borderLeftColor: themeColors.border },
                            styles.colDescription,
                            styles.descriptionText,
                          ]}
                        >
                          {row.desc || "محصول جدید"}
                        </Text>
                        <Text
                          style={[
                            styles.previewTd,
                            { borderLeftColor: themeColors.border },
                            styles.colQuantity,
                          ]}
                        >
                          {toPersianDigits(quantity)}
                        </Text>
                        <Text
                          style={[
                            styles.previewTd,
                            { borderLeftColor: themeColors.border },
                            styles.colUnitPrice,
                          ]}
                        >
                          {formatNumber(price)}
                        </Text>
                        <Text
                          style={[
                            styles.previewTd,
                            { borderLeftColor: themeColors.border },
                            styles.colTotal,
                          ]}
                        >
                          {formatNumber(quantity * price)}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <View
                  style={[
                    styles.previewSummary,
                    {
                      backgroundColor: themeColors.light,
                      borderColor: themeColors.border,
                    },
                  ]}
                >
                  <View style={styles.previewSummaryRow}>
                    <Text style={styles.previewSummaryLabel}>
                      جمع کل اقلام:
                    </Text>
                    <Text style={styles.previewSummaryValue}>
                      {formatNumber(grandTotal)} ریال
                    </Text>
                  </View>
                  <View style={styles.previewSummaryRow}>
                    <Text style={styles.previewSummaryLabel}>تخفیف:</Text>
                    <Text style={styles.previewSummaryValue}>
                      - {formatNumber(discountAmount)} ریال
                    </Text>
                  </View>
                  <View style={styles.previewSummaryRow}>
                    <Text style={styles.previewSummaryLabel}>
                      مالیات بر ارزش افزوده ({toPersianDigits(taxPercent)}٪):
                    </Text>
                    <Text style={styles.previewSummaryValue}>
                      {formatNumber(taxAmount)} ریال
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.previewSummaryDivider,
                      { backgroundColor: themeColors.border },
                    ]}
                  />
                  <LinearGradient
                    colors={themeColors.finalTotalGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.previewTotalFinal}
                  >
                    <Text style={styles.previewTotalLabel}>
                      مبلغ نهایی قابل پرداخت:
                    </Text>
                    <Text style={styles.previewTotalValue}>
                      {formatNumber(finalTotal)} ریال
                    </Text>
                  </LinearGradient>
                </View>

                <View
                  style={[
                    styles.amountInWords,
                    {
                      backgroundColor: themeColors.light,
                      borderColor: themeColors.border,
                    },
                  ]}
                >
                  <Text style={styles.amountInWordsText}>{amountInWords}</Text>
                </View>

                <View
                  style={[
                    styles.previewNoteBox,
                    {
                      backgroundColor: themeColors.light,
                      borderColor: themeColors.secondary,
                    },
                  ]}
                >
                  <Text style={styles.previewNoteLabel}>توضیحات:</Text>
                  <Text style={styles.previewNoteText}>{noteText}</Text>
                </View>

                <View style={styles.previewFooter}>
                  <View style={styles.footerMainRow}>
                    <View style={styles.footerCompanyInfo} />
                    {sellerSeal || sellerSealTemplateId || sellerSignature ? (
                      <View style={styles.footerMarks}>
                        {sellerSeal ? (
                          <Image
                            source={{ uri: sellerSeal }}
                            style={styles.footerSealImage}
                          />
                        ) : sellerSealTemplateId ? (
                          <CompanySeal
                            templateId={sellerSealTemplateId}
                            companyName={sellerName || "نام شرکت"}
                            size={110}
                            imageSource={
                              SEAL_TEMPLATES.find(
                                (item) => item.id === sellerSealTemplateId,
                              )?.source
                            }
                          />
                        ) : null}
                        {sellerSignature ? (
                          <Image
                            source={{ uri: sellerSignature }}
                            style={styles.footerSignatureImage}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    width: "100%",
  },
  previewViewport: {
    width: "100%",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  previewCardContent: {
    width: CARD_WIDTH + 48,
  },
  previewCard: {
    width: CARD_WIDTH + 48,
    padding: 24,
    backgroundColor: "transparent",
  },
  invoiceInner: {
    width: "100%",
    minHeight: CARD_MIN_HEIGHT,
    padding: 32,
    backgroundColor: "#fff",
    borderRadius: 28,
    borderWidth: 4,
    flexDirection: "column",
  },
  previewHeader: {
    borderBottomWidth: 3,
    borderBottomColor: "#3282b8",
    paddingBottom: 8,
    marginBottom: 16,
    gap: 8,
  },
  companyHeaderRow: {
    width: "100%",
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  companyHeaderDetails: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 2,
  },
  companyNameRow: {
    width: "100%",
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  headerLeftInfo: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  companyHeaderText: {
    fontFamily: "Vazirmatn",
    fontSize: 16,
    color: "#1b1f2c",
    textAlign: "right",
    paddingRight: 28,
  },
  companyAddressText: {
    width: "80%",
  },
  previewHeaderCenter: {
    width: "100%",
    alignItems: "center",
  },
  previewTitle: {
    fontFamily: "Vazirmatn",
    fontSize: 32,
    color: "#0f4c75",
    textAlign: "center",
  },
  previewSubBrand: {
    fontFamily: "Vazirmatn",
    fontSize: 34,
    color: "#0f4c75",
    textAlign: "right",
  },
  headerLogoEconomicLeft: {
    position: "absolute",
    left: 0,
    top: 0,
    maxWidth: 200,
    alignItems: "center",
    gap: 4,
  },
  sellerLogo: {
    width: 105,
    height: 75,
    resizeMode: "contain",
    borderRadius: 6,
  },
  sellerEconomicCodeBadge: {
    fontFamily: "Vazirmatn",
    fontSize: 18,
    color: "#000000",
    backgroundColor: "#d1f0ff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  previewMeta: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    backgroundColor: "#d1f0ff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  metaItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    backgroundColor: "transparent",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 40,
  },
  previewMetaLabel: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
  },
  previewMetaValue: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#3282b8",
    textAlign: "center",
  },
  previewParties: {
    flexDirection: "row-reverse",
    gap: 8,
    marginBottom: 8,
    alignItems: "stretch",
  },
  buyerLabelBox: {
    width: 120,
    minHeight: 85,
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
    backgroundColor: "#eaf6fc",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  buyerLabel: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
  },
  previewBuyerBox: {
    flex: 1,
    minHeight: 85,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 15,
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: "#eaf6fc",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  buyerMainInfo: {
    flex: 1.2,
    alignItems: "flex-end",
    gap: 4,
  },
  buyerExtraInfo: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "flex-end",
    gap: 8,
  },
  previewBuyerName: {
    fontFamily: "Vazirmatn",
    fontSize: 22,

    color: "#000000",
    textAlign: "right",
    flexShrink: 1,
  },
  previewBuyerDetails: {
    fontFamily: "Vazirmatn",
    fontSize: 18,

    color: "#000000",
    textAlign: "right",
    lineHeight: 26,
  },
  previewTable: {
    width: "100%",
    borderWidth: 1.2,
    borderColor: "#a2c8e2",
    marginBottom: 0,
  },
  previewTableHeader: {
    flexDirection: "row-reverse",
    backgroundColor: "#eaf6fc",
    borderBottomWidth: 1.2,
    borderBottomColor: "#a2c8e2",
  },
  previewTableRow: {
    flexDirection: "row-reverse",
    borderBottomWidth: 1.2,
    borderBottomColor: "#c3d5e2",
    minHeight: 50,
    backgroundColor: "#ffffff",
  },
  previewTh: {
    fontFamily: "Vazirmatn",
    fontSize: 18,

    color: "#000000",
    textAlign: "center",
    textAlignVertical: "center",
    paddingVertical: 8,
    paddingHorizontal: 5,
    borderLeftWidth: 1.2,
    borderLeftColor: "#a2c8e2",
  },
  previewTd: {
    fontFamily: "Vazirmatn",
    fontSize: 21,

    color: "#000000",
    textAlign: "center",
    textAlignVertical: "center",
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderLeftWidth: 1.2,
    borderLeftColor: "#a2c8e2",
  },
  descriptionText: {
    fontSize: 19,
    textAlign: "right",
  },
  colIndex: { width: "8%" },
  colDescription: { width: "29%" },
  colQuantity: { width: "13%" },
  colUnitPrice: { width: "22%" },
  colTotal: { width: "28%", borderLeftWidth: 0 },
  previewSummary: {
    width: "78%",
    alignSelf: "flex-start",
    marginTop: 10,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    gap: 8,
  },
  previewSummaryRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  previewSummaryLabel: {
    fontFamily: "Vazirmatn",
    fontSize: 21,
    color: "#000000",
    textAlign: "right",
    flexShrink: 1,
  },
  previewSummaryValue: {
    fontFamily: "Vazirmatn",
    fontSize: 21,
    color: "#000000",
    textAlign: "left",
    flexShrink: 1,
  },
  previewSummaryDivider: {
    height: 1,
    marginVertical: 4,
  },
  previewTotalFinal: {
    width: "100%",
    alignSelf: "flex-start",
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    paddingVertical: 12,
    paddingRight: 20,
    paddingLeft: 10,
    backgroundColor: "#eaf6fc",
    borderRadius: 30,
  },
  previewTotalLabel: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
  },
  previewTotalValue: {
    fontFamily: "Vazirmatn",
    fontSize: 26,

    color: "#000000",
    textAlign: "left",
  },
  amountInWords: {
    marginTop: 16,
    marginBottom: 13,
    paddingVertical: 14,
    paddingHorizontal: 38,
    backgroundColor: "#f1f8fc",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  amountInWordsText: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
    textAlign: "left",
  },
  previewNoteBox: {
    marginTop: 10,
    marginBottom: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: "#f1f8fc",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3282b8",
  },
  previewNoteLabel: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
    textAlign: "right",
    marginBottom: 8,
  },
  previewNoteText: {
    fontFamily: "Vazirmatn",
    fontSize: 21,

    color: "#000000",
    textAlign: "right",
    lineHeight: 34,
  },
  previewFooter: {
    marginTop: "auto",
    paddingTop: 20,
    paddingBottom: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  previewDivider: {
    width: "60%",
    height: 1,
    backgroundColor: "#3282b8",
    marginVertical: 4,
  },
  footerCompanyName: {
    fontFamily: "Vazirmatn",
    fontSize: 24,

    color: "#000000",
    backgroundColor: "#eaf6fc",
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  previewFooterText: {
    fontFamily: "Vazirmatn",
    fontSize: 20,

    color: "#000000",
    textAlign: "center",
  },
  footerMainRow: {
    width: "100%",
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingHorizontal: 12,
  },
  footerCompanyInfo: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
  },
  footerMarks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 12,
    marginLeft: 30,
  },
  footerSealImage: {
    width: 130,
    height: 130,
    resizeMode: "contain",
  },
  footerSignatureImage: {
    width: 110,
    height: 110,
    resizeMode: "contain",
  },
});

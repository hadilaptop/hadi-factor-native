import React, { useState, useEffect, useRef } from "react";
import { exportViewFile } from "../services/documentExport";
import {
  View,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import {
  toPersianDigits,
  formatNumber,
  parseNumber,
  convertNumberToPersianWords,
} from "../utils/numberUtils";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Path, Circle, Polyline } from "react-native-svg";
import Header from "../components/Header";
import ExportAlertModal from "../components/ExportAlertModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AnimatedScrollWrapper, {
  AnimatedScrollWrapperRef,
} from "../components/AnimatedScrollWrapper";
import InvoicePreview from "./InvoicePreview";
import { getInvoices, saveInvoice } from "../storage/invoiceStorage";
import { getNextCustomerCode } from "../storage/customerStorage";

import CustomText from "../components/CustomText";
import CustomTextInput from "../components/CustomTextInput";
import JalaliDatePicker from "../components/JalaliDatePicker";
import * as jalaali from "jalaali-js";

const { width } = Dimensions.get("window");
const MAX_ROWS = 12;

// نرمال‌سازی اقلام فاکتور: اگر رشته JSON باشد پارس می‌کند و کلیدهای نام‌گذاری متفاوت را یکدست می‌کند
const normalizeInvoiceItems = (rawItems: any) => {
  let items: any = rawItems;
  if (typeof items === "string") {
    try {
      items = JSON.parse(items);
    } catch {
      items = null;
    }
  }
  if (!Array.isArray(items) || items.length === 0) {
    return [{ id: Date.now(), desc: "", quantity: "", unitPrice: "" }];
  }
  return items.map((it: any, idx: number) => ({
    id: it?.id ?? `${Date.now()}-${idx}`,
    desc: it?.desc ?? it?.name ?? it?.description ?? "",
    quantity: String(it?.quantity ?? it?.qty ?? ""),
    unitPrice: String(it?.unitPrice ?? it?.price ?? it?.fee ?? ""),
  }));
};

const CustomDropdown = ({
  label,
  value,
  isOpen,
  onOpenChange,
  pickerRef,
}: any) => {
  return (
    <View ref={pickerRef} collapsable={false} style={styles.inputGroup}>
      {label && <CustomText style={styles.label}>{label}</CustomText>}
      <TouchableOpacity
        style={[
          styles.input,
          styles.dropdownTrigger,
          isOpen && styles.inputFocused,
        ]}
        onPress={() => onOpenChange()}
        activeOpacity={0.8}
      >
        <CustomText style={styles.dropdownTriggerText} numberOfLines={2}>
          {value}
        </CustomText>
        <Ionicons
          name={isOpen ? "chevron-up" : "chevron-down"}
          size={20}
          color="#fff"
        />
      </TouchableOpacity>
    </View>
  );
};

export default function InvoiceScreen({
  onNavigate = (screen: string) => {},
  onInvoiceSaved,
  onCustomerSaved,
  initialCustomer = null,
  invoiceToEdit = null,
  initialMode = null,
  returnScreen = "dashboard",
  customers = [],
}: any) {
  const slideAnim = useRef(new Animated.Value(width)).current;
  const bottomBarAnim = useRef(new Animated.Value(150)).current;
  const formActionsAnim = useRef(new Animated.Value(-120)).current;
  const previewActionsAnim = useRef(new Animated.Value(-120)).current;
  const scrollRef = useRef<AnimatedScrollWrapperRef>(null);
  const insets = useSafeAreaInsets();
  const safePaddingBottom = insets.bottom > 0 ? insets.bottom + 5 : 10;
  const bottomNavHeight = 45 + safePaddingBottom;
  const [step, setStep] = useState(
    initialMode === "preview" ? "preview" : "form",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState<"share" | "save" | null>(
    null,
  );
  const [exportAlert, setExportAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    success?: boolean;
    error?: boolean;
    confirm?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: "",
    message: "",
  });
  const invoiceCaptureRef = useRef<React.ComponentRef<typeof View>>(null);
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const customerPickerRef = useRef<React.ComponentRef<typeof View>>(null);
  const [customerPickerPosition, setCustomerPickerPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
  });

  const toggleCustomerDropdown = () => {
    if (isCustomerDropdownOpen) {
      setIsCustomerDropdownOpen(false);
      return;
    }
    customerPickerRef.current?.measureInWindow((x, y, pickerWidth, height) => {
      const screenHeight = Dimensions.get("window").height;
      setCustomerPickerPosition({
        top: Math.min(y + height + insets.top + 4, screenHeight - 270),
        left: x,
        width: pickerWidth,
      });
      setIsCustomerDropdownOpen(true);
    });
  };

  const PROFORMA_DEFAULT_NOTE =
    "به دلیل نوسانات بازار این پیش فاکتور تا زمان دریافت اسناد مالی قابل تغییر قیمت می‌باشد و فروشنده تضمینی در قبال مبلغ ندارد.";
  const INVOICE_DEFAULT_NOTE =
    "اقلام فاکتور تا زمان تسویه حساب کامل نزد خریدار به صورت امانت می باشد";

  const [invoiceType, setInvoiceType] = useState(
    invoiceToEdit?.type || "پیش فاکتور",
  );
  const [invoiceNumber, setInvoiceNumber] = useState(
    invoiceToEdit?.number || "1001",
  );
  const [invoiceDate, setInvoiceDate] = useState(() => {
    if (invoiceToEdit?.date) return invoiceToEdit.date;
    const today = jalaali.toJalaali(new Date());
    return toPersianDigits(
      `${today.jy}/${String(today.jm).padStart(2, "0")}/${String(today.jd).padStart(2, "0")}`,
    );
  });

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    invoiceToEdit?.customerId != null
      ? String(invoiceToEdit.customerId)
      : initialCustomer?.id != null
        ? String(initialCustomer.id)
        : null,
  );
  const [buyerName, setBuyerName] = useState(
    invoiceToEdit?.buyerName ?? (initialCustomer ? initialCustomer.name : ""),
  );
  const [buyerEconomicCode, setBuyerEconomicCode] = useState(
    invoiceToEdit?.buyerEconomicCode ?? initialCustomer?.economicCode ?? "",
  );
  const [buyerPhone, setBuyerPhone] = useState(
    invoiceToEdit?.buyerPhone ?? initialCustomer?.phone ?? "",
  );
  const [buyerAddress, setBuyerAddress] = useState(
    invoiceToEdit?.buyerAddress ?? initialCustomer?.address ?? "",
  );

  const [rows, setRows] = useState(() => normalizeInvoiceItems(invoiceToEdit?.items));
  const [discountInput, setDiscountInput] = useState(() =>
    String(invoiceToEdit?.discountAmount ?? ""),
  );
  const [taxPercentInput, setTaxPercentInput] = useState(() =>
    String(invoiceToEdit?.taxPercent ?? ""),
  );

  const [noteText, setNoteText] = useState(() => {
    if (invoiceToEdit && invoiceToEdit.note !== undefined)
      return invoiceToEdit.note;
    const initialType = invoiceToEdit
      ? invoiceToEdit.type || "پیش فاکتور"
      : "پیش فاکتور";
    return initialType === "فاکتور فروش" || initialType === "فاکتور"
      ? INVOICE_DEFAULT_NOTE
      : PROFORMA_DEFAULT_NOTE;
  });

  const [sellerName, setSellerName] = useState(invoiceToEdit?.sellerName ?? "");
  const [sellerPhone, setSellerPhone] = useState(
    invoiceToEdit?.sellerPhone ?? "",
  );
  const [sellerAddress, setSellerAddress] = useState(
    invoiceToEdit?.sellerAddress ?? "",
  );
  const [sellerEconomicCode, setSellerEconomicCode] = useState(
    invoiceToEdit?.sellerEconomicCode ?? "",
  );
  const [sellerLogo, setSellerLogo] = useState<string | null>(
    invoiceToEdit?.sellerLogo ?? null,
  );
  const [sellerSeal, setSellerSeal] = useState<string | null>(invoiceToEdit?.sellerSeal ?? null);
  const [sellerSealTemplateId, setSellerSealTemplateId] = useState<string | null>(invoiceToEdit?.sellerSealTemplateId ?? null);
  const [sellerSignature, setSellerSignature] = useState<string | null>(invoiceToEdit?.sellerSignature ?? null);
  const [invoiceTheme, setInvoiceTheme] = useState("blue");

  useEffect(() => {
    const loadCompanySettings = async () => {
      try {
        const [name, phone, address, code, logo, storedTheme, seal, sealTemplate, signature] =
          await AsyncStorage.multiGet([
            "companyName",
            "companyPhone",
            "companyAddress",
            "companyEconomicCode",
            "companyLogo",
            "invoiceTheme", "companySeal", "companySealTemplate", "companySignature",
          ]);
        if (storedTheme[1]) setInvoiceTheme(storedTheme[1]);
        if (invoiceToEdit?.sellerName === undefined)
          setSellerName(name[1] || "");
        if (invoiceToEdit?.sellerPhone === undefined)
          setSellerPhone(phone[1] || "");
        if (invoiceToEdit?.sellerAddress === undefined)
          setSellerAddress(address[1] || "");
        if (invoiceToEdit?.sellerEconomicCode === undefined)
          setSellerEconomicCode(code[1] || "");
        if (invoiceToEdit?.sellerLogo === undefined)
          setSellerLogo(logo[1] || null);
        if (invoiceToEdit?.sellerSeal === undefined) setSellerSeal(seal[1] || null);
        if (invoiceToEdit?.sellerSealTemplateId === undefined) setSellerSealTemplateId(sealTemplate[1] || null);
        if (invoiceToEdit?.sellerSignature === undefined) setSellerSignature(signature[1] || null);
      } catch (error) {
        console.error("Failed to load company invoice settings.", error);
      }
    };
    loadCompanySettings();
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(bottomBarAnim, {
        toValue: 0,
        duration: 150,
        delay: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, bottomBarAnim]);

  useEffect(() => {
    if (step !== "form") {
      formActionsAnim.setValue(-120);
      return;
    }

    formActionsAnim.setValue(-120);
    const animation = Animated.timing(formActionsAnim, {
      toValue: 0,
      duration: 300,
      delay: 80,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [step, formActionsAnim]);

  useEffect(() => {
    if (step !== "preview") {
      previewActionsAnim.setValue(-120);
      return;
    }

    previewActionsAnim.setValue(-120);
    const animation = Animated.timing(previewActionsAnim, {
      toValue: 0,
      duration: 300,
      delay: 80,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [step, previewActionsAnim]);

  const handleClose = () => {
    if (step === "preview" && initialMode !== "preview") {
      setStep("form");
      return;
    }
    onNavigate(returnScreen);
  };

  const grandTotal = rows.reduce((acc: number, row: any) => {
    const q = row.quantity === "" ? 1 : parseNumber(row.quantity);
    const p = parseNumber(row.unitPrice) || 0;
    return acc + q * p;
  }, 0);

  const discountAmount = Math.max(0, parseNumber(discountInput) || 0);
  const taxPercent = Math.max(0, parseNumber(taxPercentInput) || 0);
  const taxableBase = Math.max(0, grandTotal - discountAmount);
  const taxAmount = Math.round((taxableBase * taxPercent) / 100);
  const finalTotal = taxableBase + taxAmount;

  const addRow = () => {
    if (rows.length < MAX_ROWS) {
      setRows([
        ...rows,
        { id: Date.now(), desc: "", quantity: "", unitPrice: "" },
      ]);
    }
  };

  const removeRow = (indexToRemove: number) => {
    if (rows.length > 1) {
      setRows(rows.filter((_: any, index: number) => index !== indexToRemove));
    }
  };

  const handleTypeChange = (newType: string) => {
    setInvoiceType(newType);
    setNoteText(
      newType === "فاکتور فروش" ? INVOICE_DEFAULT_NOTE : PROFORMA_DEFAULT_NOTE,
    );
  };

  const handleCustomerSelect = (custId: string | null) => {
    setSelectedCustomerId(custId);
    if (!custId) {
      setBuyerName("");
      setBuyerAddress("");
      setBuyerPhone("");
      setBuyerEconomicCode("");
      return;
    }
    const cust = customers.find((c: any) => String(c.id) === String(custId));
    if (cust) {
      setBuyerName(cust.name || "");
      setBuyerAddress(cust.address || "");
      setBuyerPhone(cust.phone || "");
      setBuyerEconomicCode(cust.economicCode || "");
    }
  };

  useEffect(() => {
    if (invoiceToEdit?.number) return;

    const selectedCustomer = selectedCustomerId
      ? customers.find(
          (item: any) => String(item.id) === String(selectedCustomerId),
        )
      : null;
    const highestCustomerCode = customers.reduce(
      (highest: number, item: any) =>
        Math.max(highest, Number(item.customerCode) || 0),
      1000,
    );
    const customerCode = selectedCustomer
      ? Number(selectedCustomer.customerCode) || highestCustomerCode + 1
      : highestCustomerCode + 1;

    let cancelled = false;
    const isSales = invoiceType === "فاکتور فروش" || invoiceType === "فاکتور";
    const pattern = isSales ? /\/(\d+)$/ : /\/b\/(\d+)$/i;

    getInvoices()
      .then((savedInvoices) => {
        if (cancelled) return;
        const list = Array.isArray(savedInvoices) ? savedInvoices : [];
        let highestNumber = isSales ? 100 : 500;

        for (const item of list) {
          if (String(item.id) === String(invoiceToEdit?.id)) continue;
          if (!String(item.number).startsWith(`${customerCode}/`)) continue;

          const itemIsSales =
            item.type === "فاکتور فروش" || item.type === "فاکتور";
          if (itemIsSales !== isSales) continue;

          const match = String(item.number).match(pattern);
          if (match) highestNumber = Math.max(highestNumber, Number(match[1]));
        }

        const nextNumber = highestNumber + 1;
        setInvoiceNumber(
          isSales
            ? `${customerCode}/${nextNumber}`
            : `${customerCode}/b/${nextNumber}`,
        );
      })
      .catch((err) => {
        console.error("Failed to generate invoice number:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedCustomerId,
    invoiceType,
    customers,
    invoiceToEdit?.id,
    invoiceToEdit?.number,
  ]);

  const saveInvoiceRecord = async (
    customerId: string | number,
    numberToSave: string | number,
  ) => {
    const invoice = {
      id: invoiceToEdit?.id ?? `invoice-${Date.now()}`,
      customerId,
      type: invoiceType,
      number: numberToSave,
      date: invoiceDate,
      amount: finalTotal,
      discountAmount,
      taxPercent,
      taxAmount,
      note: noteText,
      items: rows,
      createdAt: invoiceToEdit?.createdAt ?? new Date().toISOString(),
      buyerName,
      buyerPhone,
      buyerEconomicCode,
      buyerAddress,
      sellerName,
      sellerPhone,
      sellerAddress,
      sellerEconomicCode,
      sellerLogo,
      sellerSeal,
      sellerSealTemplateId,
      sellerSignature,
    };

    const success = await saveInvoice(invoice);
    if (success) {
      onInvoiceSaved?.(invoice);
      handleClose();
      return true;
    }

    setExportAlert({
      visible: true,
      title: "خطا در ذخیره فاکتور",
      message: "ذخیره فاکتور انجام نشد. لطفاً دوباره تلاش کنید.",
      error: true,
    });
    return false;
  };

  const getNextInvoiceNumberForCustomer = async (customerCode: number) => {
    const savedInvoices = await getInvoices();
    const isSales = invoiceType === "فاکتور فروش" || invoiceType === "فاکتور";
    const pattern = isSales ? /\/(\d+)$/ : /\/b\/(\d+)$/i;
    let highestNumber = isSales ? 100 : 500;

    for (const item of savedInvoices) {
      if (!String(item.number).startsWith(`${customerCode}/`)) continue;
      const itemIsSales =
        item.type === "فاکتور فروش" || item.type === "فاکتور";
      if (itemIsSales !== isSales) continue;

      const match = String(item.number).match(pattern);
      if (match) highestNumber = Math.max(highestNumber, Number(match[1]));
    }

    const nextNumber = highestNumber + 1;
    return isSales
      ? `${customerCode}/${nextNumber}`
      : `${customerCode}/b/${nextNumber}`;
  };

  const handleCreateCustomerAndSaveInvoice = async () => {
    setIsSaving(true);
    try {
      if (typeof onCustomerSaved !== "function") {
        setExportAlert({
          visible: true,
          title: "خطا در ثبت مشتری",
          message: "امکان ثبت مشتری در این صفحه فراهم نیست. لطفاً دوباره تلاش کنید.",
          error: true,
        });
        return;
      }

      const customerCode = await getNextCustomerCode();
      const newCustomer = {
        id: Date.now(),
        customerCode,
        name: buyerName.trim(),
        address: buyerAddress,
        phone: buyerPhone,
        economicCode: buyerEconomicCode,
      };

      const newInvoiceNumber =
        await getNextInvoiceNumberForCustomer(customerCode);

      const customerSaved = await onCustomerSaved(newCustomer);
      if (customerSaved === false) {
        setExportAlert({
          visible: true,
          title: "خطا در ثبت مشتری",
          message: "مشتری ذخیره نشد؛ بنابراین فاکتور هم ذخیره نشد.",
          error: true,
        });
        return;
      }
      setSelectedCustomerId(String(newCustomer.id));
      setInvoiceNumber(newInvoiceNumber);

      // اگر ذخیره فاکتور ناموفق شود، مشتری ثبت‌شده باقی می‌ماند
      // و با تلاش مجدد، فاکتور به همان مشتری متصل خواهد شد.
      await saveInvoiceRecord(newCustomer.id, newInvoiceNumber);
    } catch (err) {
      console.error("Failed to create customer and save invoice:", err);
      setExportAlert({
        visible: true,
        title: "خطا",
        message: "ثبت مشتری یا ذخیره فاکتور با مشکل مواجه شد. لطفاً دوباره تلاش کنید.",
        error: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveToDatabase = async () => {
    if (!selectedCustomerId && !buyerName.trim()) return;

    if (!invoiceToEdit && !selectedCustomerId) {
      const normalizedBuyerName = buyerName.trim().toLocaleLowerCase();
      const duplicateCustomer = customers.find(
        (customer: any) =>
          customer.name?.trim().toLocaleLowerCase() === normalizedBuyerName,
      );

      if (duplicateCustomer) {
        setExportAlert({
          visible: true,
          title: "نام تکراری",
          message: `مشتری با نام «${buyerName.trim()}» قبلاً ثبت شده است. لطفاً همان مشتری را از فهرست انتخاب کنید.`,
          error: true,
        });
        return;
      }

      setExportAlert({
        visible: true,
        title: "ثبت مشتری جدید",
        message: `مشتری «${buyerName.trim()}» هنوز ثبت نشده است. آیا می‌خواهید مشتری ثبت شود و فاکتور هم ذخیره شود؟`,
        confirm: true,
        confirmText: " ثبت مشتری ",
        cancelText: "انصراف",
        onConfirm: () => {
          setExportAlert((current) => ({ ...current, visible: false }));
          void handleCreateCustomerAndSaveInvoice();
        },
      });
      return;
    }

    setIsSaving(true);
    try {
      await saveInvoiceRecord(
        selectedCustomerId ?? `manual-${Date.now()}`,
        invoiceNumber,
      );
    } catch (err) {
      console.error("Failed to save invoice:", err);
      setExportAlert({
        visible: true,
        title: "خطا در ذخیره فاکتور",
        message: "ذخیره فاکتور انجام نشد. لطفاً دوباره تلاش کنید.",
        error: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async (format: "pdf" | "png") => {
    const action = showExportMenu;
    setShowExportMenu(null);
    if (action !== "share" && action !== "save") return;
    setIsCapturing(true);
    await new Promise((resolve) => setTimeout(resolve, 120));
    try {
      await exportViewFile({
        viewRef: invoiceCaptureRef,
        format,
        action,
        filename: `${invoiceNumber || "جدید"}`,
        onAlert: (title, message, success) =>
          setExportAlert({ visible: true, title, message, success }),
      });
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title={
          step === "form"
            ? invoiceToEdit
              ? "ویرایش فاکتور"
              : "صدور فاکتور جدید"
            : "نمایش فاکتور"
        }
        onBack={handleClose}
        iconName="arrow-back"
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <AnimatedScrollWrapper
          key={step}
          ref={scrollRef}
          scrollEnabled={step === "form"}
          style={{ flex: 1, transform: [{ translateX: slideAnim }] }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === "form" ? (
            <View style={styles.formContainer}>
              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.card}
              >
                <CustomText style={styles.sectionTitle}>
                  مشخصات فاکتور
                </CustomText>

                <View style={styles.inputGroup}>
                  <CustomText style={styles.label}>نوع فاکتور :</CustomText>
                  <View style={styles.typeSelectorRow}>
                    <TouchableOpacity
                      style={[
                        styles.typeBtn,
                        invoiceType === "پیش فاکتور" && styles.typeBtnActive,
                      ]}
                      onPress={() => handleTypeChange("پیش فاکتور")}
                      activeOpacity={0.8}
                    >
                      <CustomText
                        style={[
                          styles.typeBtnText,
                          invoiceType === "پیش فاکتور" &&
                            styles.typeBtnTextActive,
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        پیش فاکتور
                      </CustomText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.typeBtn,
                        invoiceType === "فاکتور فروش" && styles.typeBtnActive,
                      ]}
                      onPress={() => handleTypeChange("فاکتور فروش")}
                      activeOpacity={0.8}
                    >
                      <CustomText
                        style={[
                          styles.typeBtnText,
                          invoiceType === "فاکتور فروش" &&
                            styles.typeBtnTextActive,
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        فاکتور فروش
                      </CustomText>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.grid2}>
                  <View style={styles.inputGroup}>
                    <CustomText style={styles.label}>شماره فاکتور :</CustomText>
                    <CustomTextInput
                      style={[styles.input, { textAlign: "center" }]}
                      placeholderTextColor="rgba(255,255,255,0.45)"
                      value={invoiceNumber}
                      onChangeText={setInvoiceNumber}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <CustomText style={styles.label}>تاریخ فاکتور :</CustomText>
                    <View style={styles.dateInputContainer}>
                      <CustomTextInput
                        style={[
                          styles.input,
                          { textAlign: "right", flex: 1, paddingLeft: 44 },
                        ]}
                        placeholderTextColor="rgba(255,255,255,0.45)"
                        value={invoiceDate}
                        onChangeText={setInvoiceDate}
                      />
                      <TouchableOpacity
                        style={styles.dateIconWrapper}
                        onPress={() => setIsDatePickerVisible(true)}
                        accessibilityRole="button"
                        accessibilityLabel="انتخاب تاریخ فاکتور"
                      >
                        <Ionicons
                          name="calendar-outline"
                          size={20}
                          color="#fff"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </LinearGradient>

              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={[
                  styles.card,
                  { zIndex: isCustomerDropdownOpen ? 1000 : 10 },
                ]}
              >
                <CustomDropdown
                  isOpen={isCustomerDropdownOpen}
                  onOpenChange={toggleCustomerDropdown}
                  pickerRef={customerPickerRef}
                  label="انتخاب مشتری از لیست :"
                  value={
                    selectedCustomerId
                      ? customers.find(
                          (c: any) =>
                            String(c.id) === String(selectedCustomerId),
                        )?.name ?? " مشتری جدید "
                      : " مشتری جدید "
                  }
                />
              </LinearGradient>

              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 0, y: 1 }}
                end={{ x: 1, y: 0 }}
                style={[styles.card, { zIndex: 1 }]}
              >
                <CustomText style={styles.sectionTitle}>
                  اطلاعات خریدار
                </CustomText>

                <View style={styles.inputGroup}>
                  <CustomText style={styles.label}>
                    نام خریدار / شرکت *
                  </CustomText>
                  <CustomTextInput
                    style={[
                      styles.input,
                      selectedCustomerId ? { opacity: 0.7 } : {},
                    ]}
                    placeholderTextColor="rgba(255,255,255,0.45)"
                    placeholder="شرکت..."
                    multiline
                    textAlignVertical="top"
                    value={buyerName}
                    onChangeText={setBuyerName}
                    editable={!selectedCustomerId}
                  />
                </View>

                <View style={styles.grid2}>
                  <View style={styles.inputGroup}>
                    <CustomText style={styles.label}>
                      کد اقتصادی خریدار
                    </CustomText>
                    <CustomTextInput
                      style={[
                        styles.input,
                        selectedCustomerId ? { opacity: 0.7 } : {},
                      ]}
                      placeholderTextColor="rgba(255,255,255,0.45)"
                      placeholder=" 0 "
                      value={buyerEconomicCode}
                      onChangeText={setBuyerEconomicCode}
                      keyboardType="numeric"
                      editable={!selectedCustomerId}
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <CustomText style={styles.label}>
                      شماره تماس خریدار
                    </CustomText>
                    <CustomTextInput
                      style={[
                        styles.input,
                        selectedCustomerId ? { opacity: 0.7 } : {},
                      ]}
                      placeholderTextColor="rgba(255,255,255,0.45)"
                      placeholder="  0912... "
                      value={buyerPhone}
                      onChangeText={setBuyerPhone}
                      keyboardType="phone-pad"
                      editable={!selectedCustomerId}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <CustomText style={styles.label}>نشانی خریدار</CustomText>
                  <CustomTextInput
                    style={[
                      styles.input,
                      selectedCustomerId ? { opacity: 0.7 } : {},
                    ]}
                    placeholderTextColor="rgba(255,255,255,0.45)"
                    placeholder="استان، شهر، خیابان..."
                    value={buyerAddress}
                    onChangeText={setBuyerAddress}
                    editable={!selectedCustomerId}
                  />
                </View>
              </LinearGradient>

              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.card}
              >
                <View style={styles.rowHeader}>
                  <CustomText style={styles.sectionTitle}>
                    اقلام و کالاهای فاکتور
                  </CustomText>
                  <TouchableOpacity
                    style={styles.addButton}
                    onPress={addRow}
                    disabled={rows.length >= MAX_ROWS}
                  >
                    <CustomText style={styles.addButtonText}>
                      + سطر جدید ({toPersianDigits(rows.length.toString())})
                    </CustomText>
                  </TouchableOpacity>
                </View>

                {rows.map((row: any, index: number) => (
                  <View key={row.id} style={styles.itemRow}>
                    <View style={styles.itemRowTop}>
                      <CustomText style={styles.itemBadge}>
                        سطر {toPersianDigits((index + 1).toString())}
                      </CustomText>
                      {rows.length > 1 && (
                        <TouchableOpacity
                          onPress={() => removeRow(index)}
                          style={styles.deleteBtn}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={16}
                            color="#ffffff"
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    <CustomText style={styles.labelSm}>
                      شرح کالا / خدمات
                    </CustomText>
                    <CustomTextInput
                      style={[styles.input, { marginBottom: 8 }]}
                      placeholderTextColor="rgba(255,255,255,0.45)"
                      placeholder="محصول جدید"
                      value={row.desc}
                      onChangeText={(text: string) => {
                        const newRows = [...rows];
                        newRows[index].desc = text;
                        setRows(newRows);
                      }}
                    />

                    <View style={styles.rowInputGroup}>
                      <View style={{ flex: 1 }}>
                        <CustomText style={styles.labelSm}>تعداد</CustomText>
                        <CustomTextInput
                          style={[styles.input, { textAlign: "center" }]}
                          placeholderTextColor="rgba(255,255,255,0.45)"
                          placeholder="0"
                          keyboardType="numeric"
                          value={row.quantity ? formatNumber(row.quantity) : ""}
                          onChangeText={(text: string) => {
                            const cleaned = text.replace(/[,،]/g, "").replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[^0-9]/g, "");
                            const newRows = [...rows];
                            newRows[index].quantity = cleaned;
                            setRows(newRows);
                          }}
                        />
                      </View>
                      <View style={{ flex: 2 }}>
                        <CustomText style={styles.labelSm}>
                          قیمت واحد (ریال)
                        </CustomText>
                        <CustomTextInput
                          style={[styles.input, { textAlign: "left" }]}
                          placeholderTextColor="rgba(255,255,255,0.45)"
                          placeholder="۰"
                          keyboardType="numeric"
                          value={
                            row.unitPrice ? formatNumber(row.unitPrice) : ""
                          }
                          onChangeText={(text: string) => {
                            const cleaned = text.replace(/[^0-9۰-۹]/g, "");
                            const newRows = [...rows];
                            newRows[index].unitPrice = cleaned;
                            setRows(newRows);
                          }}
                        />
                      </View>
                    </View>
                    <View style={styles.itemTotalBox}>
                      <CustomText style={styles.labelSm}>
                        جمع:{" "}
                        {formatNumber(
                          (row.quantity === "" ? 1 : parseNumber(row.quantity)) *
                            (parseNumber(row.unitPrice) || 0),
                        )}{" "}
                        ریال
                      </CustomText>
                    </View>
                  </View>
                ))}

              </LinearGradient>

              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.card}
              >
                <CustomText style={styles.sectionTitle}>
                  تخفیف و مالیات
                </CustomText>
                <View style={styles.inputGroup}>
                  <CustomText style={styles.label}>تخفیف (ریال)</CustomText>
                  <CustomTextInput
                    style={styles.input}
                    placeholder="۰"
                    placeholderTextColor="rgba(255,255,255,0.45)"
                    keyboardType="numeric"
                    value={discountInput ? formatNumber(discountInput) : ""}
                    onChangeText={(text: string) =>
                      setDiscountInput(text.replace(/[,،]/g, "").replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[^0-9]/g, ""))
                    }
                  />
                </View>
                <View style={styles.taxFieldsRow}>
                  <View style={styles.taxPercentGroup}>
                    <CustomText style={styles.label}>مالیات ٪</CustomText>
                    <CustomTextInput
                      style={styles.input}
                      placeholder="۰"
                      placeholderTextColor="rgba(255,255,255,0.45)"
                      keyboardType="numeric"
                      value={taxPercentInput}
                      onChangeText={(text: string) =>
                        setTaxPercentInput(text.replace(/[^0-9۰-۹]/g, ""))
                      }
                    />
                  </View>
                  <View style={styles.taxAmountGroup}>
                    <CustomText style={styles.label}>مبلغ مالیات (ریال)</CustomText>
                    <View style={[styles.input, styles.calculatedTaxField]}>
                      <CustomText style={styles.calculatedTaxText}>
                        {formatNumber(taxAmount)}
                      </CustomText>
                    </View>
                  </View>
                </View>
              </LinearGradient>

              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.card}
              >
                <CustomText style={styles.sectionTitle}>
                  مبلغ کل فاکتور
                </CustomText>
                <View style={styles.totalBox}>
                  <CustomText style={styles.totalAmount}>
                    {formatNumber(finalTotal)}{" "}
                    <CustomText style={styles.currencyText}>ریال</CustomText>
                  </CustomText>
                </View>
                <View style={styles.wordsBox}>
                  <CustomText style={styles.wordsText}>
                    {convertNumberToPersianWords(finalTotal)}
                  </CustomText>
                </View>
              </LinearGradient>

              <LinearGradient
                colors={["#1f5579", "#347dad"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.card}
              >
                <CustomText style={styles.sectionTitle}>
                  توضیحات فاکتور
                </CustomText>
                <CustomTextInput
                  style={[
                    styles.input,
                    {
                      fontSize: 14,
                      height: 155,
                      textAlignVertical: "top",
                      lineHeight: 24,
                    },
                  ]}
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  multiline
                  placeholder="توضیحات یا شرایط فاکتور..."
                  value={noteText}
                  onChangeText={setNoteText}
                />
              </LinearGradient>
            </View>
          ) : (
            <InvoicePreview
              captureTargetRef={invoiceCaptureRef}
              isCapturing={isCapturing}
              invoiceType={invoiceType}
              invoiceTheme={invoiceTheme}
              sellerName={sellerName}
              sellerAddress={sellerAddress}
              sellerPhone={sellerPhone}
              sellerLandline={invoiceToEdit?.sellerLandline ?? String()}
              sellerEconomicCode={sellerEconomicCode}
              sellerLogo={sellerLogo}
              sellerSeal={sellerSeal}
              sellerSealTemplateId={sellerSealTemplateId}
              sellerSignature={sellerSignature}
              invoiceNumber={invoiceNumber}
              invoiceDate={invoiceDate}
              buyerName={buyerName}
              buyerPhone={buyerPhone}
              buyerEconomicCode={buyerEconomicCode}
              buyerAddress={buyerAddress}
              rows={rows}
              grandTotal={grandTotal}
              discountAmount={discountAmount}
              taxPercent={taxPercent}
              taxAmount={taxAmount}
              finalTotal={finalTotal}
              amountInWords={convertNumberToPersianWords(finalTotal)}
              noteText={noteText}
            />
          )}
        </AnimatedScrollWrapper>
      </KeyboardAvoidingView>

      <Animated.View
        style={[
          styles.bottomBar,
          {
            bottom: bottomNavHeight + 20,
            transform: [{ translateY: bottomBarAnim }],
          },
        ]}
      >
        {showExportMenu && step === "preview" && (
          <View
            style={[
              styles.exportMenu,
              showExportMenu === "share" && { bottom: 70 },
            ]}
          >
            <TouchableOpacity
              onPress={() => handleExport("png")}
              style={styles.exportMenuItem}
            >
              <CustomText style={styles.exportMenuText}>تصویر (PNG)</CustomText>
            </TouchableOpacity>
            <View style={styles.exportMenuDivider} />
            <TouchableOpacity
              onPress={() => handleExport("pdf")}
              style={styles.exportMenuItem}
            >
              <CustomText style={styles.exportMenuText}>فایل (PDF)</CustomText>
            </TouchableOpacity>
          </View>
        )}
        <View
          style={[
            styles.actionCard,
            step === "form" ? styles.formActionCard : styles.previewActionCard,
          ]}
        >
          {step === "form" ? (
            <>
              <Animated.View
                style={[
                  styles.formActionButtons,
                  { transform: [{ translateX: formActionsAnim }] },
                ]}
              >
                <LinearGradient
                  colors={["#3282b8", "#0f4c75"]}
                  style={styles.statementCircleBtn}
                >
                  <TouchableOpacity
                    style={styles.statementCircleTouch}
                    onPress={() => setStep("preview")}
                  >
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <Circle
                        cx={12}
                        cy={12}
                        r={3}
                        stroke="#ffffff"
                        strokeWidth={2.5}
                      />
                    </Svg>
                  </TouchableOpacity>
                </LinearGradient>

                <LinearGradient
                  colors={["#10b981", "#059669"]}
                  style={styles.statementCircleBtn}
                >
                  <TouchableOpacity
                    style={styles.statementCircleTouch}
                    onPress={handleSaveToDatabase}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Svg
                        width={24}
                        height={24}
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <Path
                          d="M22 11.08V12a10 10 0 1 1-5.93-9.14"
                          stroke="#ffffff"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <Polyline
                          points="22,4 12,14.01 9,11.01"
                          stroke="#ffffff"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </Svg>
                    )}
                  </TouchableOpacity>
                </LinearGradient>
              </Animated.View>
            </>
          ) : (
            <>
              <Animated.View
                style={[
                  styles.previewActionButtons,
                  { transform: [{ translateX: previewActionsAnim }] },
                ]}
              >
                <LinearGradient
                  colors={["#3282b8", "#0f4c75"]}
                  style={styles.statementCircleBtn}
                >
                  <TouchableOpacity
                    style={styles.statementCircleTouch}
                    onPress={() => setShowExportMenu("save")}
                  >
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <Polyline
                        points="7 10 12 15 17 10"
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <Path
                        d="M12 15V3"
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                    </Svg>
                  </TouchableOpacity>
                </LinearGradient>

                <LinearGradient
                  colors={["#3282b8", "#0f4c75"]}
                  style={styles.statementCircleBtn}
                >
                  <TouchableOpacity
                    style={styles.statementCircleTouch}
                    onPress={() => setShowExportMenu("share")}
                  >
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Circle
                        cx={18}
                        cy={5}
                        r={3}
                        stroke="#ffffff"
                        strokeWidth={2.5}
                      />
                      <Circle
                        cx={6}
                        cy={12}
                        r={3}
                        stroke="#ffffff"
                        strokeWidth={2.5}
                      />
                      <Circle
                        cx={18}
                        cy={19}
                        r={3}
                        stroke="#ffffff"
                        strokeWidth={2.5}
                      />
                      <Path
                        d="M8.59 13.51L15.42 17.49M15.41 6.51L8.59 10.49"
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  </TouchableOpacity>
                </LinearGradient>

                {initialMode !== "preview" && (
                  <LinearGradient
                    colors={["#10b981", "#059669"]}
                    style={styles.statementCircleBtn}
                  >
                    <TouchableOpacity
                      style={styles.statementCircleTouch}
                      onPress={handleSaveToDatabase}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <ActivityIndicator color="#ffffff" />
                      ) : (
                        <Svg
                          width={24}
                          height={24}
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <Path
                            d="M22 11.08V12a10 10 0 1 1-5.93-9.14"
                            stroke="#ffffff"
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <Polyline
                            points="22 4 12 14.01 9 11.01"
                            stroke="#ffffff"
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </Svg>
                      )}
                    </TouchableOpacity>
                  </LinearGradient>
                )}
              </Animated.View>
            </>
          )}
        </View>
      </Animated.View>
      {showExportMenu && step === "preview" && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setShowExportMenu(null)}
          accessibilityLabel="بستن منوی خروجی"
        />
      )}
      <Modal
        visible={isCustomerDropdownOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setIsCustomerDropdownOpen(false)}
      >
        <View style={styles.dropdownModalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsCustomerDropdownOpen(false)}
          />
          <View
            style={[
              styles.dropdownModalContent,
              {
                top: customerPickerPosition.top,
                left: customerPickerPosition.left,
                width: customerPickerPosition.width,
              },
            ]}
          >
            <LinearGradient
              colors={["#22628e", "#1f5579"]}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={styles.dropdownList}
            >
              <ScrollView
                style={styles.dropdownScroll}
                showsVerticalScrollIndicator
                nestedScrollEnabled
                keyboardShouldPersistTaps="always"
              >
                {[
                  { label: " مشتری جدید ", value: null, customerCode: null },
                  ...customers.map((c: any) => ({
                    label: c.name,
                    customerCode: c.customerCode,
                    value: c.id,
                  })),
                ].map((opt: any, index: number) => {
                  const isSelected =
                    String(opt.value ?? "") ===
                    String(selectedCustomerId ?? "");
                  return (
                    <TouchableOpacity
                      key={String(opt.value ?? `new-${index}`)}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.dropdownItemSelected,
                      ]}
                      onPress={() => {
                        handleCustomerSelect(
                          opt.value != null ? String(opt.value) : null,
                        );
                        setIsCustomerDropdownOpen(false);
                      }}
                      activeOpacity={0.8}
                    >
                      <CustomText
                        style={styles.dropdownItemText}
                        numberOfLines={2}
                      >
                        {opt.label}
                      </CustomText>
                      {isSelected && (
                        <Ionicons name="checkmark" size={18} color="#fff" />
                      )}
                      {opt.customerCode != null && (
                        <CustomText style={styles.dropdownCodeText}>
                          {toPersianDigits(String(opt.customerCode))}
                        </CustomText>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </LinearGradient>
          </View>
        </View>
      </Modal>
      <JalaliDatePicker
        visible={isDatePickerVisible}
        initialDate={invoiceDate}
        onSelectDate={setInvoiceDate}
        onClose={() => setIsDatePickerVisible(false)}
      />
      <ExportAlertModal
        visible={exportAlert.visible}
        title={exportAlert.title}
        message={exportAlert.message}
        success={exportAlert.success}
        error={exportAlert.error}
        confirm={exportAlert.confirm}
        confirmText={exportAlert.confirmText}
        cancelText={exportAlert.cancelText}
        confirmButtonColor="#12a35d"
        onConfirm={exportAlert.onConfirm}
        onClose={() =>
          setExportAlert((current) => ({ ...current, visible: false }))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#eaf6fc",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 410,
  },
  formContainer: {
    flex: 1,
  },
  card: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 15,
    elevation: 5,
    shadowColor: "#22628e",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 16,
    marginBottom: 12,
    textAlign: "right",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.2)",
    paddingBottom: 8,
  },
  grid2: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  inputGroup: {
    paddingVertical: 6,
    flex: 1,
  },
  label: {
    fontSize: 14,
    color: "#ffffff",
    textAlign: "right",
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  labelSm: {
    fontSize: 13,
    color: "#ffffff",
    textAlign: "right",
    marginBottom: 4,
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.35)",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    color: "#fff",
    textAlign: "right",
    fontSize: 15,
  },
  inputFocused: {
    borderColor: "#ffffff",
    backgroundColor: "rgba(20, 58, 123, 0.35)",
  },
  dateInputContainer: {
    flexDirection: "row-reverse",
    alignItems: "center",
    position: "relative",
  },
  dateIconWrapper: {
    position: "absolute",
    left: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: 6,
    borderRadius: 8,
  },
  typeSelectorRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
  },
  typeBtnActive: {
    backgroundColor: "#10b981",
    borderColor: "#10b981",
  },
  typeBtnText: {
    color: "#fff",
    fontSize: 12,
    textAlign: "center",
  },
  typeBtnTextActive: {
    color: "#fff",
  },
  dropdownTrigger: {
    minHeight: 48,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdownTriggerText: {
    color: "#fff",
    fontSize: 15,
    lineHeight: 21,
    textAlign: "right",
    flex: 1,
    flexShrink: 1,
  },
  dropdownModalOverlay: { flex: 1, backgroundColor: "transparent" },
  dropdownModalContent: { position: "absolute", zIndex: 1002, elevation: 24 },
  dropdownList: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#a2c8e2",
    padding: 6,
    maxHeight: 260,
    overflow: "hidden",
  },
  dropdownScroll: {
    height: 234,
    maxHeight: 234,
    flexGrow: 0,
    flexShrink: 1,
  },
  dropdownItem: {
    minHeight: 44,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#a2c8e2",
    marginBottom: 4,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownItemSelected: {
    backgroundColor: "#10b981",
    borderColor: "#10b981",
  },
  dropdownItemText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
  },
  dropdownCodeText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 8,
  },
  rowHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.2)",
    paddingBottom: 8,
  },
  addButton: {
    backgroundColor: "#10b981",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 13,
  },
  itemRow: {
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: 14,
    borderRadius: 18,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(40,227,30,0.6)",
  },
  itemRowTop: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.2)",
    paddingBottom: 8,
  },
  itemBadge: {
    color: "#fff",
    fontSize: 13,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  deleteBtn: {
    backgroundColor: "#ef4444",
    padding: 6,
    borderRadius: 8,
  },
  rowInputGroup: {
    flexDirection: "row-reverse",
    gap: 10,
    marginTop: 5,
  },
  itemTotalBox: {
    marginTop: 10,
    backgroundColor: "rgba(13,43,67,0.45)",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  taxFieldsRow: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 10,
  },
  taxPercentGroup: {
    flex: 0.3,
    paddingVertical: 6,
  },
  taxAmountGroup: {
    flex: 0.7,
    paddingVertical: 6,
  },
  calculatedTaxField: {
    justifyContent: "center",
    minHeight: 42,
  },
  calculatedTaxText: {
    color: "#fff",
    fontSize: 15,
    textAlign: "left",
  },
  adjustmentSign: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    minWidth: 18,
    textAlign: "center",
  },
  totalBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: "rgba(13,43,67,0.5)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#a2c8e2",
  },
  totalTitle: {
    color: "#fff",
    fontSize: 15,
    textAlign: "right",
    marginBottom: 4,
  },
  totalAmount: {
    color: "#fff",
    fontSize: 18,
    textAlign: "center",
    
  },
  currencyText: {
    fontSize: 15,
    color: "#e0f2fe",
  },
  wordsBox: {
    marginTop: 10,
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
  },
  wordsText: {
    color: "#e0f2fe",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
  },
  bottomBar: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 95 : 95,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
  },
  formActionCard: {
    width: "100%",
    backgroundColor: "transparent",
    flexDirection: "row",
    justifyContent: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 0,
    borderRadius: 0,
    elevation: 0,
    shadowOpacity: 0,
    shadowRadius: 0,
    gap: 0,
    borderWidth: 0,
  },
  previewActionCard: {
    width: "100%",
    backgroundColor: "transparent",
    flexDirection: "row",
    justifyContent: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 0,
    borderRadius: 0,
    elevation: 0,
    shadowOpacity: 0,
    shadowRadius: 0,
    gap: 0,
    borderWidth: 0,
  },
  previewActionButtons: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 8,
  },
  actionCard: {
    backgroundColor: "rgba(255,255,255,0.95)",
    flexDirection: "row-reverse",
    borderRadius: 40,
    padding: 8,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 15,
    gap: 45,
    borderWidth: 2,
    borderColor: "#347dad",
  },
  formActionButtons: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 8,
  },
  statementCircleBtn: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: "#ffffff",
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 5,
  },
  statementCircleTouch: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  circleBtnLight: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#0f4c75",
    justifyContent: "center",
    alignItems: "center",
  },
  circleBtnGreen: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#0f4c75",
    justifyContent: "center",
    alignItems: "center",
  },
  exportMenu: {
    position: "absolute",
    bottom: 120,
    left: 65,
    backgroundColor: "#0f4c75",
    borderRadius: 12,
    padding: 10,
    minWidth: 150,
    zIndex: 110,
    elevation: 12,
  },
  exportMenuItem: {
    paddingVertical: 10,
    alignItems: "center",
  },
  exportMenuText: {
    color: "#fff",
    fontSize: 15,
  },
  exportMenuDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginVertical: 4,
  },
});
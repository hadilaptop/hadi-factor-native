import React from "react";
import { View } from "react-native";
import CustomText from "./CustomText";
import { formatNumber, toPersianDigits } from "../utils/invoiceHelpers";

type ProformaComponentProps = {
  item: any;
  styles: any;
};

export default function ProformaComponent({ item, styles }: ProformaComponentProps) {
  const discountAmount = Number(item.discountAmount || 0);
  const taxPercent = Number(item.taxPercent || 0);
  const taxAmount = Number(item.taxAmount || 0);

  return (
    <View style={styles.miniInvoiceBox}>
      <View style={styles.miniHeader}>
        <CustomText style={[styles.miniCol, { flex: 2, textAlign: "right" }]}>
          شرح کالا
        </CustomText>
        <CustomText style={[styles.miniCol, { flex: 1, textAlign: "center" }]}>
          تعداد
        </CustomText>
        <CustomText style={[styles.miniCol, { flex: 2, textAlign: "left" }]}>
          قیمت واحد (ریال)
        </CustomText>
      </View>
      {Array.isArray(item.items) && item.items.length > 0 ? (
        item.items.map((it: any, idx: number) => (
          <View key={idx} style={styles.miniRow}>
            <CustomText style={[styles.miniCell, { flex: 2, textAlign: "right" }]}>
              {typeof it === "object" ? it.desc : it}
            </CustomText>
            <CustomText style={[styles.miniCell, { flex: 1, textAlign: "center" }]}>
              {toPersianDigits(typeof it === "object" ? it.quantity : "1")}
            </CustomText>
            <CustomText style={[styles.miniCell, { flex: 2, textAlign: "left" }]}>
              {it !== null && typeof it === "object" && it.unitPrice !== null && it.unitPrice !== undefined && it.unitPrice !== ""
                ? toPersianDigits(formatNumber(it.unitPrice))
                : "-"}
            </CustomText>
          </View>
        ))
      ) : (
        <View style={styles.miniRow}>
          <CustomText style={styles.miniCell}>بدون قلم کالا</CustomText>
        </View>
      )}
      {discountAmount > 0 && (
        <View style={styles.miniRow}>
          <CustomText style={[styles.miniCell, { flex: 1, color: "#035ddc" }]}>
            تخفیف :
          </CustomText>
          <CustomText style={[styles.miniCell, { flex: 1, textAlign: "left" }]}>
            {toPersianDigits(formatNumber(discountAmount))} -
          </CustomText>
        </View>
      )}
      {(taxPercent > 0 || taxAmount > 0) && (
        <View style={styles.miniRow}>
          <CustomText style={[styles.miniCell, { flex: 1, color: "#035ddc" }]}>
            مالیات ({toPersianDigits(formatNumber(taxPercent))}٪) :
          </CustomText>
          <CustomText style={[styles.miniCell, { flex: 1, textAlign: "left" }]}>
            {toPersianDigits(formatNumber(taxAmount))}
          </CustomText>
        </View>
      )}
      <View style={styles.miniFooter}>
        <CustomText style={styles.miniFooterLabel}> جمع کل : </CustomText>
        <CustomText style={styles.miniFooterVal}>
          {toPersianDigits(formatNumber(item.amount))} ریال
        </CustomText>
      </View>
    </View>
  );
}
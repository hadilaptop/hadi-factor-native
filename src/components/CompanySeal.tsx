import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageSourcePropType,
} from "react-native";
import Svg, { Circle, Rect, Ellipse, Path, G, SvgXml } from "react-native-svg";
import { SEAL_SVG_TEMPLATES } from "../constants/sealSvgTemplates";

type CompanySealProps = {
  templateId: string;
  companyName: string;
  size?: number;
  imageSource?: ImageSourcePropType;
};

const BLUE = "#176da5";

function SecondSealArtwork() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 441.55 327">
      <G fill={BLUE}>
        <Path d="M93.99,327c1.02-67.13-1.34-134.42-.05-201.55.15-7.64,4.21-14.95-3.01-20.89-7.58-6.23-21.38-12.49-30.27-18.73-16.11-11.31-30.63-24.58-44.18-38.82-2-.4-1.22.45-1.7,1.27-3.92,6.65-5.51,15.13-10.77,20.72L0,0l69.99,17.01c.4,2.57-.23,1.56-1.41,2.09-6.76,3.06-15.5,5.4-22.59,7.92l6.04,9.22c44.97,55.66,134.4,94.99,203.77,107.46,25.41,4.57,51.5,6.79,77.18,5.33l-19.99,4.99v22l128.56.94-.56,150.06H93.99ZM135.99,131v45h17l.5-35.53c-.24-1.3-.57-3.08-1.19-4.2-1.28-2.3-14.92-7.36-16.31-5.27ZM211.99,176v-23.5c0-3.22-17-6.28-17-3v26.5h17ZM270.99,157c0-.87-15.45-2.33-17,.5v18.5h17v-19ZM438.99,225H96.99v100h342v-100Z" />
        <Path d="M94.99,2.5c1.4-4.39,22.74-1.47,27.55-1.45,4.17.01,7-2.06,11.18-.28,5,2.12,2.18,8.52,2.27,12.73.24,11.73.08,23.08-.05,34.96-.08,7.04-1.09,21.81.26,27.83,1.04,4.67,12.32,9.63,16.74,10.68-.15-.91,1.05-2.11,1.05-2.47v-49l1.5-1.5h38l1.5,1.5v68c0,3.47,10.98,7.55,13.97,8.1,1.13.21,1.67.75,2.56-.56,1.36-14.41.05-29.57,2.4-43.61l40.07.57v53.5c0,4.02,14.95,5.86,16.56,3.56,1.41-4.21-1.08-22.73,2.65-24.4,2.4-1.07,35.71-1.18,37.79-.17,1.22.59,1.73,1.77,1.97,3.03,1.37,7.31-1.92,23.38.77,29.23,2.14,4.67,13.82,4.26,18.26,4.25.28.21-.52,1.28-.98,1.51-.84.41-13.39,1.27-15.52,1.28-67.77.45-173.87-33.47-223.12-81.21-2.06-2-15.02-15.74-13.37-17.59l13.54,9.02c.84.22,2.45-1.11,2.45-1.52V2.5Z" />
      </G>
    </Svg>
  );
}

function CompanySealArtwork() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 785.04 747.37">
      <G fill={BLUE}>
        <Path d="M376.84.39c184.17-8.55,350.14,123.96,382.72,304.69,13.53,6.25,23.91,15.91,25.47,31.53l-.95,222.03c-.64,6.93-3.11,13.14-7.52,18.48-18.42,22.25-54.39,9.3-79.52,13.48-92.76,130.66-259.38,187.09-413.76,140.78-80.35-24.11-148.32-75.19-197.25-142.75-18.09-2.4-38.68,1.42-56.48-.52-14.38-1.56-28.18-14.98-29.48-29.52l-.05-220.04c.45-11.2,6.02-22.31,15.11-28.89,2.77-2,9.54-4.16,10.75-6.25C57.6,133.34,204.24,8.4,376.84.39ZM373.84,8.39C204.69,16.95,61.59,143.55,32.51,310.06c-3.67,2.45-7.94,2.68-11.8,5.2-5.9,3.85-11.4,12.65-12.41,19.59,1.14,75.35-3.56,151.15.25,226.23,5.04,12.84,14.29,19.02,27.95,20.05,17.68,1.33,36.74-1.48,54.55.45,75.41,109.3,205.44,169.77,338.49,156.5,105.56-10.53,203.31-68.89,263.5-155.5l60.42-.58c6.83-1.53,12.75-4.27,17.11-9.89,7.44-9.6,4.91-16.55,5.49-27.51,3.58-68.62-.65-138.21,1.03-207.05-.35-7.64-5.38-16.1-11.7-20.3-3.31-2.2-11.4-3.79-12.61-6.39C721.26,130.01,558-.93,373.84,8.39Z" />
        <Path d="M737.21,311.93c9.25,2.56,18.25,9.69,21.61,18.89,5.25,14.36,1.3,41.03,1.17,56.73-.44,53.69.4,107.4.09,161.09-.77,11.87-12.14,24.41-23.78,26.22-17.41,2.7-39.36-1.93-57.25.75-46.98,66.6-117.63,116.51-196.79,137.21-142.07,37.14-294.66-17.93-377.43-138.49-10.75-.63-21.57.06-32.33-.18-5.76-.13-11.23.13-16.99.01-16.19-.34-30.61-10.6-31.51-27.51,2.02-64.26-2.53-130,0-194.09.57-14.37-.11-26.38,12.13-35.87,3.15-2.44,10.88-5.18,12.17-7.83C83.07,121.4,264.3-4.62,453.23,28.41c143.32,25.05,259.19,139.92,283.98,283.52ZM504.18,147.97c-19.59-52.32-73.88-84.52-129.5-77.75-65.73,8-113.78,67.9-107.14,133.94-20.94,13.06-45.69,33.95-47.53,60.39-1.77,25.45,8.19,45.42,35.51,47.58,23.41,1.85,44.41-4.73,64.53-16.04,1.28,1.36-6.64,9.35-7.98,10.51-8.87,7.76-22.27,13.07-33.81,15.19-7.28,1.34-16.11,2.49-23.2,1.3,1.29,2.21,5.63,2.91,8,3.49,29.7,7.34,58.57-1.92,82.73-19.3,33.48,10.32,67.54,10.16,99.15-5.82,53.52-27.05,80.11-89.84,61.55-147.42,11.14-6.11,23.02-11.45,35.56-13.97.23-1.81-2.17-.91-3.24-.74-4.99.78-33.11,9.57-34.63,8.63ZM224.05,201.1c.95-9.13,1.36-18.32,1.04-27.54-.14-4.06-2.21-7.6-.15-11.88l-1.4-1.58h-95l-1.5,1.5v38l1.5,1.5h95.5ZM654.05,166.1h-114v32.5l1.5,1.5h112.5v-34ZM209.05,217.1h-114v36h113l1-36ZM686.05,221.1h-156.5c-.5,0-2.1-1.58-3.5-1v34h158.5l1.5-1.5v-31.5ZM197.05,273.1h-122v42h122v-42ZM704.05,277.1h-201v37h201v-37ZM731.05,342.1l-677-.5v15.5l677,2v-17ZM743.05,370.1l-703-1v148h703v-147ZM730.05,528.1l-676-2v17l676,2v-17ZM618.05,569.1H168.05v62h450v-62ZM557.55,652.1H231.05v11.01s327.06.56,327.06.56c1.58-1.1,1.63-10.89-.56-11.56ZM482.05,680.1h-185l1,14,184,1v-15Z" />
        <Path d="M386.04,160.11v50.99c-7.3.83-56.15-3.35-58.53-6.97-1.69-6.59,2.84-48.15,6.49-50.62,17.01,4.42,34.58,5.21,52.04,6.59Z" />
        <Path d="M386.05,150.6c-.88,1.4-2.01,1.42-3.48,1.58-2.83.3-12.43-.78-16.02-1.08-2.87-.25-30.53-3.92-30.53-5.51,9.11-26.55,26.16-50.45,50.02-65.48v70.5Z" />
        <Path d="M326.01,151.15c-4.48,16.6-6.75,33.73-6.97,50.94-1.38,1.45-22.61-8.07-25.67-9.82-5.11-2.94-17.63-11.45-17.27-17.51.78-13.38,8.91-31.73,16.45-42.65,8.78,9.85,21.09,15.16,33.47,19.03Z" />
        <Path d="M394.05,81.1c.84-1,13.72,9.32,15.01,10.49,15.65,14.14,27.55,33.9,34.05,53.92-.54,3.19-43.43,6.71-49.06,6.59v-71Z" />
        <Path d="M394.05,161.6c-.04-.27-1.51-1.14-1-1.49,17.8-1.16,35.79-1.94,52.99-7.02l3.78,19.4c-.23,1.24-17.75,12.09-20.66,14.21-8.19,5.95-21.94,19.41-29.75,23.25-2.2,1.08-3.92,1.4-6.36,1.13-.49-.36,1-1.28,1-1.49,0-13.93,1.77-35.08,0-48Z" />
        <Path d="M504.05,205.6c-.55,5.74-4.45,21.86-7.56,26.44-5.99,8.8-25.56,18.04-35.65,21.35-2.83.93-6.87,2.26-9.8,2.2,5.2-14.18,8.47-29.18,8.15-44.35l27.88-10.62,16.98-12.52c-.39,5.66.54,11.92,0,17.5Z" />
        <Path d="M328.04,256.1c-13.82-4.32-40.66-13.46-47.04-27.45-5.12-11.23-6-28.35-5.94-40.55,12.19,11.91,28.54,17.88,44.53,22.96.58,15.42,3.63,30.47,8.45,45.04Z" />
        <Path d="M374.04,78.11c-20.47,17.72-37.21,38.52-45.09,64.9-2.08,1.49-17.15-5.79-19.92-7.4-2.01-1.16-10.8-7.15-11.54-8.52-1.53-2.83,3.64-8.29,5.53-10.52,17.54-20.71,44.31-34.28,71.03-38.46Z" />
        <Path d="M470.7,110.45c3.15,3.14,12.74,12.6,10.87,16.63-1.77,3.81-26.28,17.23-30.05,16.87-7.29-17.7-15.65-34.96-28.44-49.38l-17.02-15.46c24.13,2.13,47.64,14.39,64.65,31.34Z" />
        <Path d="M452.04,213.1c-1.73,15.28-4.02,30.63-10.21,44.79-6.49,1.48-45.81,6.7-48.36,3.26-.74-1.01-.44-2.07-.01-3.1l34.06-39.98,24.52-4.97Z" />
        <Path d="M386.04,219.11l-49.99,35.99c-4.2-13.59-8.33-27.56-8.01-42,19.14,3.54,38.5,5.72,58,6.01Z" />
        <Path d="M489.04,249.11c-15.69,27.78-43.59,48.6-75,54.98,13.74-11.14,25.11-23.24,33.44-39.05,6.9-2.24,13.98-3.68,20.81-6.19,7.26-2.67,13.74-6.62,20.75-9.74Z" />
        <Path d="M500.04,158.1c-.28,5.34,3.37,12.55,3.09,17.51-.66,11.52-33.17,24.8-43.07,27.49l-.09-17.56c3.48-3.47,37.93-29.62,40.07-27.44Z" />
        <Path d="M393.05,270.1l44-2.99c-5.97,10.65-14.29,20.12-24.09,27.4-3.29,2.44-14.12,9.63-17.52,10.5-1.61.41-2.4-2.94-2.4-3.41v-31.5Z" />
        <Path d="M488.03,132.1l8.57,19.02-39.54,17.98-4.01-17.99c11.37-3.04,22.56-8.3,31.55-16.01,1.58-1.36.77-3.74,3.44-3Z" />
        <Path d="M283.88,253.22l16.16,22.86c-11.21,5.92-38.75,10.86-31.66-10.15l6.66-6.82c-6.74-.17-12.68,4.19-18.99,5.98,6.35-8.21,18.04-10.6,27.84-11.87Z" />
        <Path d="M385.05,270.1v33.5c0,.2,2.51,2.05-.51,1.51-2.69-.48-20.05-10.7-20.45-12.62,5.19-6.59,10.75-13.25,16.44-19.4,1.2-1.3,2.5-3.23,4.51-2.99Z" />
        <Path d="M324.04,262.11l-17.37,10.07-15.62-23.08c10.07,5.94,21.36,11.09,32.99,13.01Z" />
        <Path d="M451.95 205 437.05 208.09 451.55 193.1 451.95 205Z" />
        <Path d="M366.04,303.11c.24,1.86-2.02.74-3.04.54-3.01-.59-6.24-1.63-8.95-3.05,4.21-5.96,7.23,1.25,11.99,2.51Z" />
      </G>
    </Svg>
  );
}

export default function CompanySeal({
  templateId,
  companyName,
  size = 110,
  imageSource,
}: CompanySealProps) {
  const name = (companyName || "نام شرکت").trim();
  const isCompanyTemplate = templateId === "round";
  const isSecondTemplate = templateId === "rect";
  const customSvgTemplate = SEAL_SVG_TEMPLATES[templateId];

  // تعداد خطوط نام شرکت برای هر مهر؛ برای تغییر، فقط عدد ۱ یا ۲ را عوض کن.
  const sealTextLines: Record<string, 1 | 2> = {
    round: 1,
    rect: 1,
    oval: 1,
    badge: 1,
    hexagon: 2,
    shield: 2,
    diamond: 2,
    ornate: 2,
  };

  // ضریب اندازه فونت هر مهر؛ مقادیر فعلی حفظ شده‌اند.
  const sealFontSizeScale: Record<string, number> = {
    round: 0.09,
    rect: 0.075,
    oval: 0.105,
    badge: 0.105,
    hexagon: 0.08,
    shield: 0.105,
    diamond: 0.07,
    ornate: 0.06,
  };

  // هر مهر استایل جای‌گذاری مستقل خودش را دارد.
  const sealTextOverlayStyle =
    templateId === "round" ? styles.roundTextOverlay :
    templateId === "rect" ? styles.rectTextOverlay :
    templateId === "oval" ? styles.ovalTextOverlay :
    templateId === "badge" ? styles.badgeTextOverlay :
    templateId === "hexagon" ? styles.hexagonTextOverlay :
    templateId === "shield" ? styles.shieldTextOverlay :
    templateId === "diamond" ? styles.diamondTextOverlay :
    templateId === "ornate" ? styles.ornateTextOverlay :
    styles.defaultTextOverlay;

  const shape = (() => {
    switch (templateId) {
      case "rect":
        return (
          <>
            <Rect x="8" y="22" width="84" height="56" rx="6" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Rect x="13" y="27" width="74" height="46" rx="3" fill="none" stroke={BLUE} strokeWidth="1.2" />
            <Path d="M20 64 H80" stroke={BLUE} strokeWidth="1" />
          </>
        );
      case "oval":
        return (
          <>
            <Ellipse cx="50" cy="50" rx="44" ry="30" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Ellipse cx="50" cy="50" rx="38" ry="24" fill="none" stroke={BLUE} strokeWidth="1.2" />
          </>
        );
      case "badge":
        return (
          <>
            <Path d="M50 4 L59 11 L71 8 L77 20 L89 25 L86 38 L96 50 L86 62 L89 75 L77 80 L71 92 L59 89 L50 96 L41 89 L29 92 L23 80 L11 75 L14 62 L4 50 L14 38 L11 25 L23 20 L29 8 L41 11 Z" fill="none" stroke={BLUE} strokeWidth="2.5" />
            <Circle cx="50" cy="50" r="32" fill="none" stroke={BLUE} strokeWidth="1.2" />
          </>
        );
      case "hexagon":
        return (
          <>
            <Path d="M50 5 L88 27 L88 73 L50 95 L12 73 L12 27 Z" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Path d="M50 13 L81 31 L81 69 L50 87 L19 69 L19 31 Z" fill="none" stroke={BLUE} strokeWidth="1.2" />
          </>
        );
      case "shield":
        return (
          <>
            <Path d="M50 5 L89 18 L86 53 Q80 79 50 95 Q20 79 14 53 L11 18 Z" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Path d="M50 13 L81 23 L79 52 Q73 73 50 86 Q27 73 21 52 L19 23 Z" fill="none" stroke={BLUE} strokeWidth="1.2" />
          </>
        );
      case "diamond":
        return (
          <>
            <Path d="M50 5 L95 50 L50 95 L5 50 Z" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Path d="M50 16 L84 50 L50 84 L16 50 Z" fill="none" stroke={BLUE} strokeWidth="1.2" />
          </>
        );
      case "ornate":
        return (
          <>
            <Circle cx="50" cy="50" r="44" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Circle cx="50" cy="50" r="34" fill="none" stroke={BLUE} strokeWidth="1.2" />
            <Circle cx="50" cy="50" r="25" fill="none" stroke={BLUE} strokeWidth="1.2" />
            <Path d="M50 3 V14 M50 86 V97 M3 50 H14 M86 50 H97 M17 17 L25 25 M75 75 L83 83 M83 17 L75 25 M25 75 L17 83" fill="none" stroke={BLUE} strokeWidth="2" />
          </>
        );
      default:
        return (
          <>
            <Circle cx="50" cy="50" r="44" fill="none" stroke={BLUE} strokeWidth="2.8" />
            <Circle cx="50" cy="50" r="37" fill="none" stroke={BLUE} strokeWidth="1.2" />
            <Path d="M22 66 Q50 79 78 66" fill="none" stroke={BLUE} strokeWidth="1.2" />
          </>
        );
    }
  })();

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {imageSource ? (
        <Image source={imageSource} style={StyleSheet.absoluteFill} resizeMode="contain" />
      ) : isCompanyTemplate ? (
        <CompanySealArtwork />
      ) : isSecondTemplate ? (
        <SecondSealArtwork />
      ) : customSvgTemplate ? (
        <SvgXml
          xml={customSvgTemplate.replace("<svg ", '<svg fill="#176da5" ')}
          width="100%"
          height="100%"
        />
      ) : (
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          {shape}
        </Svg>
      )}
      <View
        pointerEvents="none"
        style={sealTextOverlayStyle}
      >
        <Text
          numberOfLines={sealTextLines[templateId] ?? 2}
          adjustsFontSizeToFit
          style={[
            styles.companyName,
            {
              fontSize: size * (sealFontSizeScale[templateId] ?? 0.105),
              lineHeight: size * 0.10,
            },
          ]}
        >
          {name}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  // مهر اول: جای‌گذاری مستقل
  roundTextOverlay: {
    position: "absolute",
    left: "12%",
    right: "12%",
    top: "49%",
    minHeight: "18%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر دوم: جای‌گذاری مستقل
  rectTextOverlay: {
    position: "absolute",
    left: "22%",
    right: "1%",
    top: "60%",
    height: "30%",
    minHeight: "30%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر سوم: جای‌گذاری مستقل
  ovalTextOverlay: {
    position: "absolute",
    left: "13%",
    right: "13%",
    top: "36%",
    minHeight: "28%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر چهارم: جای‌گذاری مستقل
  badgeTextOverlay: {
    position: "absolute",
    left: "13%",
    right: "13%",
    top: "36%",
    minHeight: "28%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر پنجم: جای‌گذاری مستقل
  hexagonTextOverlay: {
    position: "absolute",
    left: "13%",
    right: "13%",
    top: "58%",
    minHeight: "28%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر ششم: جای‌گذاری مستقل
  shieldTextOverlay: {
    position: "absolute",
    left: "43%",
    right: "3%",
    top: "46%",
    height: "18%",
    minHeight: "18%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر هفتم: جای‌گذاری مستقل
  diamondTextOverlay: {
    position: "absolute",
    left: "4%",
    right: "34%",
    top: "35%",
    height: "30%",
    minHeight: "30%",
    alignItems: "center",
    justifyContent: "center",
  },
  // مهر هشتم: جای‌گذاری مستقل
  ornateTextOverlay: {
    position: "absolute",
    left: "3%",
    right: "43%",
    top: "36%",
    height: "25%",
    minHeight: "25%",
    alignItems: "center",
    justifyContent: "center",
  },
  // فقط برای شناسه‌های ناشناخته
  defaultTextOverlay: {
    position: "absolute",
    left: "13%",
    right: "13%",
    top: "38%",
    minHeight: "28%",
    alignItems: "center",
    justifyContent: "center",
  },
  companyName: {
    width: "100%",
    color: BLUE,
    fontFamily: "Vazirmatn",
    fontWeight: "700",
    textAlign: "center",
    includeFontPadding: false,
  },
});

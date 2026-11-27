import React from "react";
import { View, Text, StyleSheet, Image, ImageSourcePropType } from "react-native";
import Svg, { Circle, Rect, Ellipse, Path } from "react-native-svg";

type CompanySealProps = {
  templateId: string;
  companyName: string;
  size?: number;
  imageSource?: ImageSourcePropType;
};

const BLUE = "#176da5";

export default function CompanySeal({
  templateId,
  companyName,
  size = 110,
  imageSource,
}: CompanySealProps) {
  const name = (companyName || "نام شرکت").trim();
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
            <Path
              d="M50 4 L59 11 L71 8 L77 20 L89 25 L86 38 L96 50 L86 62 L89 75 L77 80 L71 92 L59 89 L50 96 L41 89 L29 92 L23 80 L11 75 L14 62 L4 50 L14 38 L11 25 L23 20 L29 8 L41 11 Z"
              fill="none"
              stroke={BLUE}
              strokeWidth="2.5"
            />
            <Circle cx="50" cy="50" r="32" fill="none" stroke={BLUE} strokeWidth="1.2" />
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
        <Image source={imageSource} style={StyleSheet.absoluteFillObject} resizeMode="contain" />
      ) : (
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          {shape}
        </Svg>
      )}
      <View pointerEvents="none" style={styles.textOverlay}>
        <Text numberOfLines={2} adjustsFontSizeToFit style={[styles.companyName, { fontSize: size * 0.105, lineHeight: size * 0.12 }]}>
          {name}
        </Text>
        <Text style={[styles.caption, { fontSize: size * 0.075 }]}>مهر رسمی شرکت</Text>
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
  textOverlay: {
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
  caption: {
    color: BLUE,
    fontFamily: "Vazirmatn",
    textAlign: "center",
    marginTop: 2,
  },
});
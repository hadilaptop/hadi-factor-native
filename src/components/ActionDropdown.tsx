import React, { ReactNode, useEffect, useRef } from "react";
import {
  Modal,
  Pressable,
  View,
  Animated,
  StyleSheet,
  ViewStyle,
} from "react-native";

type ActionDropdownProps = {
  visible: boolean;
  position: { top: number; left: number };
  onClose: () => void;
  children: ReactNode;
  menuStyle?: ViewStyle;
};

export default function ActionDropdown({
  visible,
  position,
  onClose,
  children,
  menuStyle,
}: ActionDropdownProps) {
  const openProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      openProgress.setValue(0);
      const animation = Animated.timing(openProgress, {
        toValue: 1,
        duration: 190,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }

    // Closing stays immediate: the modal is hidden without an exit animation.
    openProgress.stopAnimation();
    openProgress.setValue(0);
  }, [visible, openProgress]);

  const animatedMenuStyle = {
    opacity: openProgress,
    transform: [
      {
        translateY: openProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [-7, 0],
        }),
      },
      {
        scale: openProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.97, 1],
        }),
      },
    ],
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          style={[styles.menu, menuStyle, position, animatedMenuStyle]}
          onStartShouldSetResponder={() => true}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  menu: {
    position: "absolute",
    backgroundColor: "#1f5579",
    borderWidth: 1,
    borderColor: "#e2e5e8",
    borderRadius: 10,
    minWidth: 160,
    zIndex: 1000,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
});

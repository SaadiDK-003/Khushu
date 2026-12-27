import type { ReactNode } from "react";
import { Modal, View, Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Copy, styles, useUI } from "./presentation";
import { translations } from "./labels";
import { Icon } from "./art";
export function Sheet({
  title,
  close,
  children,
  busy = false,
}: {
  busy?: boolean;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { lang, colors: c } = useUI();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "#041D19A6",
          justifyContent: "flex-end",
          alignItems: "center",
          paddingTop: insets.top + 12,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        <Pressable
          accessible={false}
          onPress={close}
          style={{ flex: 1, width: "100%" }}
        />
        <ScrollView
          pointerEvents={busy ? "none" : "auto"}
          style={{
            flexGrow: 0,
            maxWidth: 550,
            width: "100%",
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            backgroundColor: c.surface,
          }}
          contentContainerStyle={{
            padding: 22,
            paddingBottom: insets.bottom + 24,
            gap: 16,
            direction: lang === "en" ? "ltr" : "rtl",
          }}
        >
          <View style={[styles.row, { justifyContent: "space-between" }]}>
            <Copy heading bold size={21}>
              {title}
            </Copy>
            <Pressable
              style={styles.tap}
              accessibilityRole="button"
              accessibilityLabel={translations[lang].cancel}
              onPress={close}
            >
              <Icon name="close" color={c.ink} />
            </Pressable>
          </View>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

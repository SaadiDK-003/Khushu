import Constants from "expo-constants";
import type { ComponentProps } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Icon, Skyline } from "./art";
import { Copy, useUI } from "./presentation";
import { Sheet } from "./Sheet";

function Detail({
  icon,
  title,
  children,
}: {
  icon: ComponentProps<typeof Icon>["name"];
  title: string;
  children: string;
}) {
  const { colors: c } = useUI();
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ paddingTop: 2 }}>
        <Icon name={icon} size={20} color={c.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Copy bold size={15}>
          {title}
        </Copy>
        <Copy color={c.muted} size={14}>
          {children}
        </Copy>
      </View>
    </View>
  );
}

export function AboutKhushu({ close }: { close: () => void }) {
  const version = Constants.expoConfig?.version;
  return (
    <Sheet title="About Khushu" close={close}>
      <View
        style={{
          borderRadius: 20,
          overflow: "hidden",
          padding: 18,
          gap: 6,
          backgroundColor: "#104C3B",
        }}
      >
        <View style={StyleSheet.absoluteFill} accessible={false}>
          <Skyline compact={false} rtl={false} />
        </View>
        <View style={{ width: "60%", gap: 6 }}>
          <Copy bold size={18} color="#FFF5DC">
            {"Silence the world.\nFocus on Allah."}
          </Copy>
          {version && (
            <Copy size={13} color="#F5D99D">
              Version {version}
            </Copy>
          )}
        </View>
      </View>
      <Copy heading bold size={18}>
        Your privacy
      </Copy>
      <Detail icon="pin" title="Prayer times work offline">
        Khushu saves your city, Jamaat times and settings on this device. You
        don’t need an account or GPS.
      </Detail>
      {Platform.OS === "android" && (
        <Detail icon="quiet" title="Automatic silence">
          Khushu uses exact alarms to start and end its Do Not Disturb rule at
          Jamaat. You can disable it in Silence. The last 30 periods stay
          on this device, outside shared backups. Clear them in Advanced settings.
        </Detail>
      )}
      {Platform.OS === "android" && (
        <Detail icon="bell" title="Prayer reminders">
          Optional notifications use your saved Jamaat times on this phone.
          Your reminder choice stays out of shared backups.
        </Detail>
      )}
      <Detail icon="globe" title="Optional calendar comparison">
        For a monthly download, Khushu sends AlAdhan the month, your city’s
        coordinates, time zone and calculation settings.
      </Detail>
      {Platform.OS !== "web" && (
        <Detail icon="archive" title="Backups and sharing">
          You choose who gets a copy. Anyone with the file can see your saved
          cities, schedules and silence preferences. Changes stay on each phone.
        </Detail>
      )}
    </Sheet>
  );
}

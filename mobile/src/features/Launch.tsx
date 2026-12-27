import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import Svg, { Circle, G, Path } from "react-native-svg";
import { Skyline } from "./art";
import { useUI } from "./presentation";

export function Launch({ finish }: { finish: () => void }) {
  const { fonts } = useUI();
  const { height, width } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(0));
  const [ready, loaded] = useState(false);
  const [layout, laidOut] = useState(false);
  const short = height < 565;
  // Some devices can defer image callbacks until after the first draw.
  // Never let a missing callback hold the native launch screen indefinitely.
  useEffect(() => {
    if (!layout || ready) return;
    const fallback = setTimeout(() => loaded(true), 800);
    return () => clearTimeout(fallback);
  }, [layout, ready]);
  useEffect(() => {
    if (!ready || !layout) return;
    SplashScreen.hide();
    let mounted = true;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 1050,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!mounted) return;
        if (reduce) finish();
      })
      .catch(() => {});
    animation.start(() => {
      if (mounted) finish();
    });
    return () => {
      mounted = false;
      animation.stop();
    };
  }, [ready, layout, progress, finish]);
  const reveal = progress.interpolate({
    inputRange: [0, 0.32, 1],
    outputRange: [0, 1, 1],
  });
  const lift = progress.interpolate({
    inputRange: [0, 0.18, 0.35, 1],
    outputRange: [0, -44, -56, -56],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.76, 1],
    outputRange: [1, 1, 0],
  });
  return (
    <Animated.View
      onLayout={() => laidOut(true)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: "#104C3B",
          alignItems: "center",
          justifyContent: "center",
          opacity,
        },
      ]}
    >
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: reveal }]}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 800"
          preserveAspectRatio="xMidYMid slice"
        >
          {[
            [26, 197],
            [72, 112],
            [268, 164],
            [299, 253],
            [234, 83],
            [102, 219],
            [310, 485],
            [51, 395],
            [86, 565],
            [203, 603],
            [28, 515],
            [340, 144],
            [180, 143],
            [126, 55],
            [249, 544],
            [333, 320],
            [38, 291],
            [131, 176],
          ].map(([x, y], i) => (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={i % 3 === 0 ? 1.25 : 0.8}
              fill="#F5D99D"
              opacity={i % 2 === 0 ? 0.52 : 0.3}
            />
          ))}
          {[
            [65, 246],
            [286, 197],
            [307, 548],
            [155, 102],
            [47, 478],
          ].map(([x, y], i) => (
            <Path
              key={i}
              transform={`translate(${x} ${y})`}
              d="M0 -5 Q.4 -.5 4 0 Q.4 .5 0 5 Q-.4 .5 -4 0 Q-.4 -.5 0 -5"
              fill="#F8DA9A"
              opacity={0.74}
            />
          ))}
          {[0, 360].map((x) => (
            <G
              key={x}
              transform={`translate(${x} 0)`}
              stroke="#EAD196"
              fill="none"
              strokeWidth={0.8}
              opacity={0.18}
            >
              {Array.from({ length: 8 }, (_, i) => (
                <Path
                  key={i}
                  transform={`rotate(${i * 45})`}
                  d="M0 12 L38 91 L0 145 L-38 91 Z M0 44 L24 90 L0 124 L-24 90Z"
                />
              ))}
            </G>
          ))}
        </Svg>
        {!short && (
          <View
            style={{
              position: "absolute",
              bottom: 0,
              width: "100%",
              height: Math.min(width * 0.56, height * 0.28),
            }}
          >
            <Skyline rtl={false} compact />
          </View>
        )}
        <View
          style={{
            position: "absolute",
            top: "50%",
            marginTop: 10,
            width: "100%",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Text
            allowFontScaling={false}
            style={{
              color: "#FFF5DC",
              fontSize: 42,
              lineHeight: 54,
              letterSpacing: -1.3,
              fontFamily: fonts ? "bold" : undefined,
            }}
          >
            Khushu
          </Text>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <View style={styles.line} />
            <View
              style={{
                width: 6,
                height: 6,
                transform: [{ rotate: "45deg" }],
                backgroundColor: "#F4D192",
              }}
            />
            <View style={styles.line} />
          </View>
          {!short && (
            <Text
              allowFontScaling={false}
              style={{
                color: "#F2E7CD",
                fontSize: 14,
                fontFamily: fonts ? "en" : undefined,
                letterSpacing: 0.3,
              }}
            >
              Silence the world. Focus on Allah.
            </Text>
          )}
        </View>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateY: lift }] }}>
        <Image
          source={require("../../assets/icons/foreground.png")}
          style={{ width: 192, height: 192 }}
          fadeDuration={0}
          onLoadEnd={() => loaded(true)}
        />
      </Animated.View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  line: { width: 36, height: 1, backgroundColor: "#D9B875", opacity: 0.56 },
});

import { useEffect, useId, useState } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useAppTheme } from "@/hooks/useAppTheme";

interface Props {
  style?: StyleProp<ViewStyle>;
}

/** Placeholder for content that is still loading, with a light passing over it */
export const Skeleton = ({ style }: Props) => {
  const { tokens, isDarkMode } = useAppTheme();
  const gradientId = `skeleton-${useId().replace(/\W/g, "")}`;
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1
    );
    return () => cancelAnimation(progress);
  }, [progress]);

  const lightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value * 2 - 1) * width }],
  }));

  const peakOpacity = isDarkMode ? 0.12 : 0.8;

  return (
    <View
      accessible={false}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={[
        { overflow: "hidden", backgroundColor: tokens.surfaceElevated },
        style,
      ]}
    >
      {width > 0 && (
        <Animated.View style={[{ width, height: "100%" }, lightStyle]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={peakOpacity} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
};

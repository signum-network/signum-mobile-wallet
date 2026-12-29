import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { Text } from "@/components/Text";
import { useAppTheme } from "@/hooks/useAppTheme";

interface Props {
  title: string;
  subtitle?: string;
  isSelected: boolean;
  isCurrent?: boolean;
  onPress: () => void;
  children?: ReactNode;
}

export const TargetRow = ({
  title,
  subtitle,
  isSelected,
  isCurrent = false,
  onPress,
  children,
}: Props) => {
  const { t } = useTranslation();
  const { tokens } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected, disabled: isCurrent }}
      disabled={isCurrent}
      onPress={onPress}
      className="w-full flex flex-row items-center gap-3 p-3 rounded-lg"
      style={{
        borderWidth: 2,
        borderColor: isSelected ? tokens.primary : tokens.border,
      }}
    >
      <View className="flex-1 flex flex-col gap-1">
        <Text className="font-bold">{title}</Text>
        {subtitle && (
          <Text size="small" color="muted">
            {subtitle}
          </Text>
        )}
        {children}
      </View>

      {isCurrent ? (
        <Text size="small" color="success" className="font-medium">
          {t("pool.current")}
        </Text>
      ) : (
        <Ionicons
          name={isSelected ? "radio-button-on" : "radio-button-off"}
          size={22}
          color={isSelected ? tokens.primary : tokens.textMuted}
        />
      )}
    </Pressable>
  );
};

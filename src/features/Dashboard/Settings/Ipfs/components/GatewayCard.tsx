import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";

interface Props {
  url: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

export const GatewayCard = ({
  url,
  isFirst,
  isLast,
  onMove,
  onRemove,
}: Props) => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();
  const label = url.replace("https://", "");

  const actions = [
    {
      icon: "arrow-up",
      label: t("settings.ipfs.moveUp"),
      color: iconColor.default,
      disabled: isFirst,
      onPress: () => onMove(-1),
    },
    {
      icon: "arrow-down",
      label: t("settings.ipfs.moveDown"),
      color: iconColor.default,
      disabled: isLast,
      onPress: () => onMove(1),
    },
    {
      icon: "trash-outline",
      label: t("delete"),
      color: iconColor.red,
      disabled: isFirst && isLast, // At least one gateway is needed
      onPress: onRemove,
    },
  ] as const;

  return (
    <Card className="!flex-row !items-center !gap-1 !py-2">
      <View className="flex-1">
        <Text className="font-medium" numberOfLines={2}>
          {label}
        </Text>
      </View>

      {actions.map(({ icon, label: action, color, disabled, onPress }) => (
        <Pressable
          key={icon}
          accessibilityRole="button"
          accessibilityLabel={`${action}: ${label}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          className="size-11 items-center justify-center rounded-full active:opacity-60"
          style={{ opacity: disabled ? 0.3 : 1 }}
        >
          <Ionicons name={icon} size={22} color={color} />
        </Pressable>
      ))}
    </Card>
  );
};

import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";

interface Props {
  onRetry: () => void;
}

export const NftLoadError = ({ onRetry }: Props) => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();

  return (
    <Card className="!items-center !py-8">
      <View className="opacity-50">
        <Ionicons
          name="cloud-offline-outline"
          size={50}
          color={iconColor.default}
        />
      </View>

      <Text color="muted" className="text-center max-w-xs">
        {t("assets.loadError")}
      </Text>

      <Button
        type="secondary"
        title={t("assets.retry")}
        wide
        pressableProps={{ onPress: onRetry }}
      />
    </Card>
  );
};

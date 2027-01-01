import { useTranslation } from "react-i18next";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { Button } from "@/components/Button";
import { getSwapTokensUrl } from "@/utils/token/signumSwapUrls";

export const SwapTokensButton = () => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();
  const { isTestnet } = useNodeHostStore();

  return (
    <Button
      icon={
        <Ionicons name="swap-horizontal" size={22} color={iconColor.default} />
      }
      type="secondary"
      title={t("assets.swapTokens")}
      fullWidth
      pressableProps={{
        onPress: () => Linking.openURL(getSwapTokensUrl(isTestnet)),
        accessibilityRole: "link",
      }}
    />
  );
};

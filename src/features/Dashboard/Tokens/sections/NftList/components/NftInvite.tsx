import { View } from "react-native";
import { useTranslation } from "react-i18next";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";
import { getExploreUrl } from "@/utils/nft/signumArtUrls";

export const NftInvite = () => {
  const { t } = useTranslation();
  const { tokens } = useAppTheme();
  const { isTestnet } = useNodeHostStore();

  return (
    <Card className="!items-center !gap-6 !py-10">
      <View
        className="size-28 rounded-full items-center justify-center"
        style={{ backgroundColor: tokens.surfaceElevated }}
      >
        <Ionicons name="images-outline" size={52} color={tokens.primary} />
      </View>

      <View className="w-full max-w-xs flex flex-col gap-2">
        <Text size="2large" className="font-bold text-center">
          {t("assets.inviteTitle")}
        </Text>

        <Text color="muted" className="text-center">
          {t("assets.inviteDescription")}
        </Text>
      </View>

      <Button
        icon={<Ionicons name="open-outline" size={22} color="white" />}
        type="primary"
        title={t("assets.inviteAction")}
        fullWidth
        pressableProps={{
          onPress: () => Linking.openURL(getExploreUrl(isTestnet)),
          accessibilityRole: "link",
        }}
      />

      <Text size="extraSmall" color="muted" className="text-center">
        {t("assets.registryDelay")}
      </Text>
    </Card>
  );
};

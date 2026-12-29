import { Alert, ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ipfsGatewayStore } from "@/states/ipfsGatewayStore";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { DashboardScreenContainer } from "@/features/Dashboard/components/DashboardScreenContainer";
import { AddGatewayDialog } from "./components/AddGatewayDialog";
import { GatewayCard } from "./components/GatewayCard";

export const IpfsSettingsScreen = () => {
  const { t } = useTranslation();
  const { gateways, moveGateway, removeGateway, reset } = ipfsGatewayStore();

  const confirmReset = () => {
    Alert.alert(
      t("settings.ipfs.reset"),
      t("settings.ipfs.resetConfirm"),
      [
        { text: t("cancel"), style: "cancel" },
        { text: t("settings.ipfs.reset"), onPress: reset },
      ],
      { cancelable: true }
    );
  };

  return (
    <>
      <AppHeader title={t("settings.ipfs.title")} />

      <ScrollView>
        <DashboardScreenContainer>
          <View className="flex flex-col w-full p-4 gap-4">
            <Text color="muted">{t("settings.ipfs.hint")}</Text>

            {gateways.map((gateway, index) => (
              <GatewayCard
                key={gateway}
                url={gateway}
                isFirst={index === 0}
                isLast={index === gateways.length - 1}
                onMove={(direction) => moveGateway(gateway, direction)}
                onRemove={() => removeGateway(gateway)}
              />
            ))}

            <AddGatewayDialog />

            <Button
              type="link"
              title={t("settings.ipfs.reset")}
              fullWidth
              pressableProps={{ onPress: confirmReset }}
            />
          </View>
        </DashboardScreenContainer>
      </ScrollView>
    </>
  );
};

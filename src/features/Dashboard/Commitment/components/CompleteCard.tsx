import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "@/hooks/useAppTheme";
import { Text } from "@/components/Text";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { openTransactionLink } from "@/utils/explorer/openLink";
import Ionicons from "@expo/vector-icons/Ionicons";

import * as Clipboard from "expo-clipboard";

interface Props {
  transactionId: string;
  message: string;
}

export const CompleteCard = ({ transactionId, message }: Props) => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();

  const copyTransactionId = async () => {
    await Clipboard.setStringAsync(transactionId);
    alert(t("overview.copiedTransactionId"));
  };

  const openTransactionInExplorer = () => openTransactionLink(transactionId);

  return (
    <Card>
      <View className="w-full flex flex-col items-center gap-1">
        <Ionicons name="checkmark-circle" size={65} color={iconColor.green} />

        <Text fullWidth className="text-center" color="success" size="large">
          {t("transfer.signedTransactionTitle")}
        </Text>

        <Text fullWidth className="text-center">
          {message}
        </Text>

        <Text fullWidth className="text-center" color="muted">
          🚀 {t("transfer.signedTransactionDescription")}
        </Text>
      </View>

      {transactionId && (
        <View className="w-full flex flex-col items-center justify-center gap-4">
          <Button
            type="blackout"
            title={t("overview.copyTransactionId")}
            pressableProps={{ onPress: copyTransactionId }}
            size="small"
            icon={<Ionicons name="copy" size={18} color={iconColor.blackout} />}
            wide
          />

          <Button
            type="primary"
            title={t("overview.viewInExplorer")}
            pressableProps={{ onPress: openTransactionInExplorer }}
            size="small"
            icon={<Ionicons name="link" size={18} color="white" />}
            wide
          />
        </View>
      )}
    </Card>
  );
};

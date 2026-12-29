import { Fragment, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import {
  ipfsGatewayStore,
  type AddGatewayResult,
} from "@/states/ipfsGatewayStore";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Text } from "@/components/Text";
import { TextInput } from "@/components/TextInput";

export const AddGatewayDialog = () => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();
  const addGateway = ipfsGatewayStore((state) => state.addGateway);

  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<AddGatewayResult>();

  const showDialog = () => {
    setUrl("");
    setResult(undefined);
    setVisible(true);
  };
  const hideDialog = () => setVisible(false);

  const changeUrl = (value: string) => {
    setUrl(value);
    setResult(undefined);
  };

  const submit = () => {
    const newResult = addGateway(url);
    setResult(newResult);
    if (newResult === "added") hideDialog();
  };

  return (
    <Fragment>
      <Dialog variant="full" visible={visible} onClose={hideDialog}>
        <Text size="large" className="font-bold self-center">
          {t("settings.ipfs.add")}
        </Text>

        <View className="w-full gap-2 mb-4">
          <Text className="font-medium">{t("settings.ipfs.url")}</Text>

          <TextInput
            placeholder="https://"
            value={url}
            onChangeText={changeUrl}
            onSubmitEditing={submit}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            accessibilityLabel={t("settings.ipfs.url")}
          />

          {(result === "invalid" || result === "duplicate") && (
            <Text size="small" color="error">
              {t(`settings.ipfs.${result}`)}
            </Text>
          )}
        </View>

        <View className="w-full flex flex-row items-center justify-center gap-2">
          <Button
            icon={<Ionicons name="close" size={24} color="white" />}
            title={t("cancel")}
            type="error"
            pressableProps={{ onPress: hideDialog }}
            extraClassNames="w-1/2"
          />

          <Button
            icon={<Ionicons name="add" size={24} color="white" />}
            title={t("add")}
            type="primary"
            pressableProps={{ onPress: submit }}
            extraClassNames="w-1/2"
          />
        </View>
      </Dialog>

      <Button
        icon={
          <Ionicons
            name="add-circle-outline"
            size={24}
            color={iconColor.blackout}
          />
        }
        type="blackout"
        title={t("settings.ipfs.add")}
        fullWidth
        pressableProps={{ onPress: showDialog }}
      />
    </Fragment>
  );
};

import { useState } from "react";
import { Alert } from "react-native";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useDatabase } from "@/hooks/useDatabase";
import { Button } from "@/components/Button";
import { clearCache } from "@/utils/clearCache";

export const ClearCacheButton = () => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();
  const db = useDatabase();
  const queryClient = useQueryClient();
  const [isClearing, setIsClearing] = useState(false);

  const clear = async () => {
    setIsClearing(true);
    try {
      await clearCache(db, queryClient);
      Alert.alert(t("settings.cache.button"), t("settings.cache.done"));
    } catch (error) {
      console.error("Error clearing cache:", error);
      Alert.alert(t("settings.cache.button"), t("settings.cache.error"));
    } finally {
      setIsClearing(false);
    }
  };

  const confirm = () => {
    Alert.alert(
      t("settings.cache.button"),
      t("settings.cache.confirm"),
      [
        { text: t("cancel"), style: "cancel" },
        { text: t("settings.cache.button"), onPress: clear },
      ],
      { cancelable: true }
    );
  };

  return (
    <Button
      icon={<Ionicons name="refresh" size={24} color={iconColor.default} />}
      type="secondary"
      title={t("settings.cache.button")}
      disabled={isClearing}
      fullWidth
      pressableProps={{ onPress: confirm }}
    />
  );
};

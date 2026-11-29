import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { Text } from "@/components/Text";
import { Card } from "@/components/Card";
import type { NodeHost } from "@/types/nodeHost";
import Ionicons from "@expo/vector-icons/Ionicons";

interface Props extends NodeHost {
  showNetwork?: boolean;
  isCustomNodeCard?: boolean;
  showPickButton?: boolean;
  showSyncState?: boolean;
  healthStatus?: "checking" | "available" | "syncing" | "offline";
  latency?: number;
  syncPercentage?: number;
}

export const HostCard = ({
  name,
  url,
  isCustomNodeCard = false,
  showNetwork = false,
  showPickButton = false,
    showSyncState = false,
  healthStatus,
  latency,
  syncPercentage,
  isTestnet,
}: Props) => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();
  const { activeNodeHost, activeNodeSyncedPercentage } = useNodeHostStore();

  const isCurrentActiveNode = activeNodeHost.url === url;

  return (
    <Card active={isCurrentActiveNode}>
      <View className="w-full flex flex-row justify-between items-center">
        <View className="flex flex-col gap-1">
            <View className="flex flex-row items-center justify-between w-full gap-1">
                <Text>{name}</Text>
                {isCurrentActiveNode && showSyncState && (
                    <View className="flex-row flex items-center gap-1">
                        {activeNodeSyncedPercentage === 100
                            ? <Ionicons name="checkmark-circle" size={15} color={iconColor.green} />
                            : <Ionicons name="refresh" size={15} color={iconColor.muted} spin={true} />
                        }
                        <Text size="small" color="muted">Sync {activeNodeSyncedPercentage}%</Text>
                    </View>
                )}
            </View>
          <Text size="small" color="muted">
            {url}
          </Text>
          {showNetwork && (
            <Text size="small" color="muted">{`${t("settings.node.network")}: ${
              isTestnet ? "Testnet" : "Mainnet"
            }`}</Text>
          )}
          {healthStatus && (
            <View className="flex-row items-center gap-1">
              <Ionicons
                name={
                  healthStatus === "available"
                    ? "checkmark-circle"
                    : healthStatus === "offline"
                      ? "close-circle"
                      : "refresh"
                }
                size={15}
                color={
                  healthStatus === "available"
                    ? iconColor.green
                    : healthStatus === "offline"
                      ? iconColor.red
                      : iconColor.muted
                }
                spin={healthStatus === "checking"}
              />
              <Text size="small" color="muted">
                {healthStatus === "checking" && t("settings.node.checking")}
                {healthStatus === "available" && `${t("settings.node.available")} · ${latency} ms`}
                {healthStatus === "syncing" && `${t("settings.node.syncing")} · ${syncPercentage}%`}
                {healthStatus === "offline" && t("settings.node.notReachable")}
              </Text>
            </View>
          )}
        </View>

        {showPickButton && (
          <View className="w-20 flex flex-col items-center justify-center">
            <Ionicons
              name={
                isCurrentActiveNode
                  ? "checkmark-circle"
                  : "checkmark-circle-outline"
              }
              size={20}
              color={
                isCurrentActiveNode ? iconColor.green : iconColor.muted
              }
            />

            <Text size="small" color={isCurrentActiveNode ? "success" : "muted"}>
              {t(
                isCustomNodeCard
                  ? "settings.node.options"
                  : isCurrentActiveNode
                  ? "settings.node.selected"
                  : "settings.node.select"
              )}
            </Text>
          </View>
        )}
      </View>
    </Card>
  );
};

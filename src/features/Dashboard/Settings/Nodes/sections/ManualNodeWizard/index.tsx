import { Fragment, useState, useMemo } from "react";
import { View, Pressable, Alert } from "react-native";
import { useTranslation } from "react-i18next";
import { FlashList } from "@shopify/flash-list";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { HorizontalDivider } from "@/components/HorizontalDivider";
import { Text } from "@/components/Text";
import { Button } from "@/components/Button";
import type { NodeHost } from "@/types/nodeHost";
import { HostCard } from "../../components/HostCard";
import { AddNodeDialog } from "./components/AddNodeDialog";
import Ionicons from "@expo/vector-icons/Ionicons";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {ChainService} from "@signumjs/core";

type CheckedNode = NodeHost & {
  healthStatus: "available" | "syncing" | "offline";
  latency?: number;
  syncPercentage?: number;
};

const HEALTH_CHECK_TIMEOUT = 5_000;

const checkNode = async (node: NodeHost): Promise<CheckedNode> => {
  const startedAt = Date.now();
  try {
    const status = await Promise.race([
      new ChainService({nodeHost: node.url}).query<{
        numberOfBlocks: number;
        lastBlockchainFeederHeight: number;
      }>("getBlockchainStatus"),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Node check timed out")), HEALTH_CHECK_TIMEOUT)
      ),
    ]);
    const syncPercentage = Number(
      ((status.numberOfBlocks / status.lastBlockchainFeederHeight) * 100).toFixed(2)
    );
    const isSynced = status.lastBlockchainFeederHeight - status.numberOfBlocks <= 1;
    return {
      ...node,
      healthStatus: isSynced ? "available" : "syncing",
      latency: Date.now() - startedAt,
      syncPercentage,
    };
  } catch {
    return {...node, healthStatus: "offline"};
  }
};

export const ManualNodeWizard = () => {
  const { t } = useTranslation();
  const { iconColor, tokens } = useAppTheme();
  const {
    reliableNodeHost,
    testnetReliableNodeHost,
    customNodeHost,
    setActiveNodeHost,
    removeCustomNode,
  } = useNodeHostStore();
const queryClient = useQueryClient()
  const [nodeGroup, setNodeGroup] = useState<"mainnet" | "testnet" | "custom">(
    "mainnet"
  );
  const setNodeGroupMainnet = () => setNodeGroup("mainnet");
  const setNodeGroupTestnet = () => setNodeGroup("testnet");
  const setNodeGroupCustom = () => setNodeGroup("custom");

  const isNodeGroupCustom = nodeGroup === "custom";

  const nodeHostList = useMemo(() => {
    switch (nodeGroup) {
      case "mainnet":
        return reliableNodeHost;
      case "testnet":
        return testnetReliableNodeHost;
      default:
        return customNodeHost;
    }
  }, [nodeGroup, reliableNodeHost, testnetReliableNodeHost, customNodeHost]);

  const nodeUrls = nodeHostList.map(({url}) => url).join("|");
  const {
    data: checkedNodes = [],
    isPending: isCheckingNodes,
    isFetching: isRefreshingNodes,
  } = useQuery({
    queryKey: ["nodeHealth", nodeGroup, nodeUrls],
    queryFn: async () => Promise.all(nodeHostList.map(checkNode)),
    enabled: nodeHostList.length > 0,
    staleTime: 60_000,
    refetchOnReconnect: true,
    refetchInterval: 60_000,
  });

  const availableNodes = checkedNodes
    .filter((node) => node.healthStatus === "available")
    .sort((a, b) => (a.latency ?? Infinity) - (b.latency ?? Infinity));
  const unavailableNodes = checkedNodes.filter(
    (node) => node.healthStatus !== "available"
  );
  const visibleNodes = [...availableNodes, ...unavailableNodes];

  const updateActiveNode = (value: NodeHost) => {
    if (isNodeGroupCustom) {
      Alert.alert(
        t("settings.node.customNodeOptions"),
        t("settings.node.customNodeOptionsDescription", { name: value.name }),
        [
          {
            text: t("cancel"),
            style: "cancel",
          },
          {
            text: t("delete"),
            onPress: () => {
              removeCustomNode(value.name);
              alert(t("settings.node.customNodeRemoved"));
            },
            style: "destructive",
          },
          {
            text: t("settings.node.useThisCustomNode"),
            onPress: () => {
              setActiveNodeHost(value);
              alert(t("settings.node.switchedNode"));
            },
            isPreferred: true,
          },
        ],
        {
          cancelable: true,
        }
      );
    } else {
      setActiveNodeHost(value);
      alert(t("settings.node.switchedNode"));
    }
  };

  const refreshNodeHosts = async () => {
      await Promise.all([
        queryClient.invalidateQueries({queryKey: ['fetchReliableNodeHosts']}),
        queryClient.invalidateQueries({queryKey: ['nodeHealth']}),
      ])
      alert(t("settings.node.refreshedNodeHosts"))
  }

  return (
    <Fragment>
      <HorizontalDivider />

      <View className="w-full flex flex-col items-center gap-2">
        <Text size="large" className="font-medium">
          {t("settings.node.selectANode")}
        </Text>
        <View
          className="flex flex-row items-stretch gap-2 rounded-full max-w-md w-full p-1 overflow-hidden border"
          style={{
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
          }}
        >
          <Button
            type={nodeGroup === "mainnet" ? "primary" : undefined}
            title="Mainnet"
            extraClassNames="flex-1 px-4"
            size="medium"
            titleClassName="font-medium"
            pressableProps={{ onPress: setNodeGroupMainnet }}
          />

          <Button
            type={nodeGroup === "testnet" ? "primary" : undefined}
            title="Testnet"
            extraClassNames="flex-1 px-4"
            size="medium"
            titleClassName="font-medium"
            pressableProps={{ onPress: setNodeGroupTestnet }}
          />

          <Button
            type={nodeGroup === "custom" ? "primary" : undefined}
            title={t("settings.node.custom")}
            extraClassNames="flex-1 px-4"
            size="medium"
            titleClassName="font-medium"
            pressableProps={{ onPress: setNodeGroupCustom }}
          />
        </View>
      </View>

      {isNodeGroupCustom && <AddNodeDialog />}

      <View className="w-full flex-row items-center justify-between">
        <Text size="small" color="muted" className="font-bold">
          {t("settings.node.available")} ({availableNodes.length})
        </Text>
        <Button
          type="link"
          size="extraSmall"
          icon={<Ionicons name="refresh" size={20} color={iconColor.primary} />}
          title={t("settings.node.refresh")}
          pressableProps={{onPress: refreshNodeHosts}}
        />
      </View>

      <View
        style={{
          flex: 1,
          flexGrow: 1,
          minHeight: 200,
          width: "100%",
        }}
      >
        <FlashList
          data={isCheckingNodes ? nodeHostList : visibleNodes}
          keyExtractor={({ url }) => url}
          ListFooterComponent={<View className="h-4" />}
          renderItem={({ item, index }) => {
            const checkedNode = item as CheckedNode;
            const isUnavailable =
              !isCheckingNodes && checkedNode.healthStatus !== "available";
            return (
              <Fragment>
                {!isCheckingNodes &&
                  unavailableNodes.length > 0 &&
                  index === availableNodes.length && (
                    <Text size="small" color="muted" className="font-bold mt-6">
                      {t("settings.node.notAvailable")} ({unavailableNodes.length})
                    </Text>
                  )}
                <Pressable
                  className="active:opacity-80 ripple-[#333] ripple-bordered rounded-xl w-full mt-4"
                  disabled={isUnavailable}
                  style={{opacity: isUnavailable ? 0.55 : 1}}
                  onPress={() => updateActiveNode(item)}
                >
                  <HostCard
                    {...item}
                    showNetwork={isNodeGroupCustom}
                    isCustomNodeCard={isNodeGroupCustom}
                    showPickButton
                    healthStatus={
                      isCheckingNodes || isRefreshingNodes
                        ? "checking"
                        : checkedNode.healthStatus
                    }
                    latency={checkedNode.latency}
                    syncPercentage={checkedNode.syncPercentage}
                  />
                </Pressable>
              </Fragment>
          )}}
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center gap-2 py-8">
              <Ionicons
                name="server"
                size={50}
                color={iconColor.default}
                className="opacity-50"
              />

              <Text
                className="max-w-xs w-full text-center font-medium"
                size="large"
              >
                {t("settings.node.noCustomNode")}
              </Text>

              <View className="gap-2 flex w-full flex-row items-center justify-center">
                <Text className="text-center" color="muted">
                  {t("settings.node.noCustomNodeDescription")}
                </Text>
              </View>
            </View>
          }
        />
      </View>
    </Fragment>
  );
};

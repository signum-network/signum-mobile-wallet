import type { ReactNode } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Skeleton } from "@/components/Skeleton";
import { Text } from "@/components/Text";
import { usePools } from "@/hooks/usePools";
import { useRewardAssignment } from "@/hooks/useRewardAssignment";
import { useWalletAccount } from "@/hooks/useWalletAccount";
import { asRSAddress } from "@/utils/account/asRSAddress";
import { toMiningTarget } from "@/utils/pool/pools";
import { PoolStatusIndicator } from "../../components/PoolStatusIndicator";

export const PoolSection = () => {
  const { t } = useTranslation();
  const { accountId, isWatchOnly } = useWalletAccount();
  const { pools = [] } = usePools();
  const { assignment, isError, refetch } = useRewardAssignment();

  const frame = (children: ReactNode) => (
    <Card>
      <Text size="large" className="font-medium">
        {t("pool.title")}
      </Text>
      {children}
    </Card>
  );

  if (isError) {
    return frame(
      <>
        <Text color="error">{t("pool.loadError")}</Text>
        <Button
          type="secondary"
          title={t("assets.retry")}
          fullWidth
          pressableProps={{ onPress: () => refetch() }}
        />
      </>
    );
  }

  if (!assignment) {
    return frame(
      <Skeleton style={{ width: "100%", height: 48, borderRadius: 8 }} />
    );
  }

  const { recipientId, pendingRecipientId } = assignment;
  const target = toMiningTarget(accountId, recipientId, pools);

  const nameOf = (id: string) => {
    const named = toMiningTarget(accountId, id, pools);
    if (named.kind === "solo") return t("pool.solo");
    return named.kind === "pool" ? named.pool.name : asRSAddress(id) ?? id;
  };

  return frame(
    <>
      <View className="w-full flex flex-col gap-1">
        <Text className="font-bold">{nameOf(recipientId)}</Text>
        {target.kind === "solo" && (
          <Text color="muted">{t("pool.soloDescription")}</Text>
        )}
        {target.kind === "pool" && (
          <>
            <Text color="muted">{asRSAddress(recipientId)}</Text>
            <PoolStatusIndicator pool={target.pool} />
          </>
        )}
      </View>

      {pendingRecipientId && (
        <View className="w-full flex flex-col gap-1">
          <Text color="primary" className="font-medium">
            ⏳ {t("pool.pending", { name: nameOf(pendingRecipientId) })}
          </Text>
          <Text size="small" color="muted">
            {t("pool.pendingDescription")}
          </Text>
        </View>
      )}

      {!isWatchOnly && (
        <Button
          type="secondary"
          title={t("pool.change")}
          fullWidth
          disabled={!!pendingRecipientId}
          linkProps={
            pendingRecipientId
              ? undefined
              : { href: "/dashboard/commitment/pool" }
          }
        />
      )}
    </>
  );
};

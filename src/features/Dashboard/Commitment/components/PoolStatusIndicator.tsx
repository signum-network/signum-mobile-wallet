import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Text } from "@/components/Text";
import { useAppTheme } from "@/hooks/useAppTheme";
import { usePoolStatus } from "@/hooks/usePoolStatus";
import type { Pool, PoolStatus } from "@/types/pool";

const LABELS: Record<PoolStatus["state"], string> = {
  live: "pool.live",
  offline: "pool.offline",
  unknown: "pool.statusUnknown",
};

interface Props {
  pool: Pool;
}

/** Shows whether the server of a pool answers, and the fee it reports */
export const PoolStatusIndicator = ({ pool }: Props) => {
  const { t } = useTranslation();
  const { tokens } = useAppTheme();
  const status = usePoolStatus(pool);

  const colors: Record<PoolStatus["state"], string> = {
    live: tokens.success,
    offline: tokens.error,
    unknown: tokens.textMuted,
  };

  return (
    <View className="flex flex-row items-center gap-2">
      <View
        className="w-2.5 h-2.5 rounded-full"
        style={{
          backgroundColor: status ? colors[status.state] : tokens.border,
        }}
      />
      <Text size="small" color="muted">
        {status ? t(LABELS[status.state]) : "…"}
        {status?.feePercent != null &&
          ` · ${t("pool.fee", { fee: status.feePercent })}`}
      </Text>
    </View>
  );
};

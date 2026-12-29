import { View } from "react-native";
import { Amount } from "@signumjs/util";
import { useActiveMarketRate } from "@/hooks/useActiveMarketRate";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useTicker } from "@/hooks/useTicker";
import { Text } from "@/components/Text";
import { formatNumber } from "@/utils/formatNumber";

interface Props {
  pricePlanck: string;
}

export const NftPrice = ({ pricePlanck }: Props) => {
  const { NativeTicker } = useTicker();
  const { isTestnet } = useNodeHostStore();
  const { price: marketPrice, symbol } = useActiveMarketRate();

  const signa = Number(Amount.fromPlanck(pricePlanck).getSigna());
  // Coins of the testnet have no value
  const fiat = isTestnet
    ? "0"
    : formatNumber({ value: signa * marketPrice, isFiat: true });

  return (
    <View className="shrink-0 items-end gap-1">
      <Text color="primary" className="font-bold" numberOfLines={1}>
        {`${formatNumber({ value: signa })} ${NativeTicker}`}
      </Text>
      {fiat !== "0" && (
        <Text size="small" color="muted" numberOfLines={1}>
          {`≈ ${symbol}${fiat}`}
        </Text>
      )}
    </View>
  );
};

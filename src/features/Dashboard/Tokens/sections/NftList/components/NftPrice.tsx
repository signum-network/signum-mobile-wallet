import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Amount } from "@signumjs/util";
import { useActiveMarketRate } from "@/hooks/useActiveMarketRate";
import { useNftSale } from "@/hooks/useNftSale";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useTicker } from "@/hooks/useTicker";
import { Text } from "@/components/Text";
import { formatNumber } from "@/utils/formatNumber";

interface Props {
  nftId: string;
}

export const NftPrice = ({ nftId }: Props) => {
  const { t } = useTranslation();
  const { NativeTicker } = useTicker();
  const { isTestnet } = useNodeHostStore();
  const { price: marketPrice, symbol } = useActiveMarketRate();
  const sale = useNftSale(nftId);

  // Keeps the height of the card, while the price is unknown
  if (!sale) return <Text size="extraSmall"> </Text>;

  if (!("pricePlanck" in sale)) {
    return (
      <Text size="extraSmall" color="muted" numberOfLines={1}>
        {t(sale.type === "none" ? "assets.notForSale" : "assets.auctionEnded")}
      </Text>
    );
  }

  const signa = Number(Amount.fromPlanck(sale.pricePlanck).getSigna());
  // Coins of the testnet have no value
  const fiat = isTestnet
    ? "0"
    : formatNumber({ value: signa * marketPrice, isFiat: true });

  return (
    <View>
      <Text size="extraSmall" color="muted" numberOfLines={1}>
        {t(sale.type === "sale" ? "assets.forSale" : "assets.auction")}
      </Text>
      <View className="flex flex-row items-baseline gap-2">
        <Text color="primary" className="font-bold" numberOfLines={1}>
          {`${formatNumber({ value: signa })} ${NativeTicker}`}
        </Text>
        {fiat !== "0" && (
          <Text size="extraSmall" color="muted" numberOfLines={1}>
            {`${symbol}${fiat}`}
          </Text>
        )}
      </View>
    </View>
  );
};

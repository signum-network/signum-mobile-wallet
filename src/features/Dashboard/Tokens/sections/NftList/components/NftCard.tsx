import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import * as Linking from "expo-linking";
import { Amount } from "@signumjs/util";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNft } from "@/hooks/useNft";
import { useNftSale } from "@/hooks/useNftSale";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useTicker } from "@/hooks/useTicker";
import { IpfsImage } from "@/components/IpfsImage";
import { Skeleton } from "@/components/Skeleton";
import { Text } from "@/components/Text";
import { formatNumber } from "@/utils/formatNumber";
import type { NftSale } from "@/utils/nft/getNftSale";
import { getThumbnailStatus } from "@/utils/nft/getThumbnailStatus";
import { getNftUrl } from "@/utils/nft/signumArtUrls";
import { NftPrice } from "./NftPrice";

export const NFT_IMAGE_SIZE = 72;

const STATUS_TEXT: Record<NftSale["type"], string> = {
  sale: "assets.forSale",
  auction: "assets.auction",
  auctionEnded: "assets.auctionEnded",
  none: "assets.notForSale",
};

interface Props {
  nftId: string;
}

export const NftCard = ({ nftId }: Props) => {
  const { t } = useTranslation();
  const { iconColor, tokens } = useAppTheme();
  const { isTestnet } = useNodeHostStore();
  const { name, image, isLoading } = useNft(nftId);
  const { sale, lastSalePlanck } = useNftSale(nftId);
  const { NativeTicker } = useTicker();
  const hasPrice = Boolean(sale && "pricePlanck" in sale);
  const lastSale =
    lastSalePlanck &&
    `${formatNumber({
      value: Number(Amount.fromPlanck(lastSalePlanck).getSigna()),
    })} ${NativeTicker}`;
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const thumbnail = getThumbnailStatus({
    isLoading,
    image,
    loadedImage,
    failedImage,
  });
  const title = name ?? nftId;

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => Linking.openURL(getNftUrl(nftId, isTestnet))}
      className="w-full flex flex-row rounded-xl overflow-hidden border active:opacity-80"
      style={{
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
      }}
    >
      <View
        className="items-center justify-center"
        style={{
          width: NFT_IMAGE_SIZE,
          minHeight: NFT_IMAGE_SIZE,
          backgroundColor: tokens.surfaceElevated,
        }}
      >
        {/* Both lie below the image, which fades in over them */}
        {thumbnail === "loading" && (
          <Skeleton
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
        )}
        {thumbnail === "missing" && (
          <Ionicons name="image-outline" size={28} color={iconColor.muted} />
        )}

        {image && (
          <IpfsImage
            source={image}
            contentFit="cover"
            transition={200}
            onLoad={() => setLoadedImage(image)}
            onError={() => {
              setLoadedImage(null);
              setFailedImage(image);
            }}
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
        )}
      </View>

      <View className="flex-1 flex flex-row items-center gap-3 px-3 py-2">
        <View className="flex-1 gap-1">
          <Text className="font-medium" numberOfLines={2}>
            {title}
          </Text>
          {/* The blank keeps the title in place, while the status is unknown */}
          <Text size="small" color="muted" numberOfLines={1}>
            {sale ? t(STATUS_TEXT[sale.type]) : " "}
          </Text>
          {hasPrice && lastSale && (
            <Text size="extraSmall" color="muted" numberOfLines={1}>
              {t("assets.lastSoldFor", { price: lastSale })}
            </Text>
          )}
        </View>

        {sale && "pricePlanck" in sale && (
          <NftPrice pricePlanck={sale.pricePlanck} />
        )}

        {sale && !hasPrice && lastSale && (
          <View className="shrink-0 items-end gap-1">
            <Text className="font-medium" numberOfLines={1}>
              {lastSale}
            </Text>
            <Text size="small" color="muted" numberOfLines={1}>
              {t("assets.lastSale")}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

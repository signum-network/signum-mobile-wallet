import { useState } from "react";
import { Pressable, View } from "react-native";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNft } from "@/hooks/useNft";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { IpfsImage } from "@/components/IpfsImage";
import { Skeleton } from "@/components/Skeleton";
import { Text } from "@/components/Text";
import { getThumbnailStatus } from "@/utils/nft/getThumbnailStatus";
import { getNftUrl } from "@/utils/nft/signumArtUrls";
import { NftPrice } from "./NftPrice";

export const NFT_IMAGE_SIZE = 88;

interface Props {
  nftId: string;
}

export const NftCard = ({ nftId }: Props) => {
  const { iconColor, tokens } = useAppTheme();
  const { isTestnet } = useNodeHostStore();
  const { name, image, isLoading } = useNft(nftId);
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
          <Ionicons name="image-outline" size={32} color={iconColor.muted} />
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

      <View className="flex-1 justify-center gap-1 px-4 py-2">
        <Text className="font-medium" numberOfLines={1}>
          {title}
        </Text>
        <NftPrice nftId={nftId} />
      </View>
    </Pressable>
  );
};

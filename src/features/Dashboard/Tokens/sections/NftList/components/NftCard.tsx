import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useNft } from "@/hooks/useNft";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { IpfsImage } from "@/components/IpfsImage";
import { Text } from "@/components/Text";
import { getNftUrl } from "@/utils/nft/signumArtUrls";

interface Props {
  nftId: string;
}

export const NftCard = ({ nftId }: Props) => {
  const { iconColor, tokens } = useAppTheme();
  const { isTestnet } = useNodeHostStore();
  const { name, image, isLoading } = useNft(nftId);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const title = name ?? nftId;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={title}
      onPress={() => Linking.openURL(getNftUrl(nftId, isTestnet))}
      className="rounded-xl overflow-hidden border active:opacity-80"
      style={{
        width: "48%",
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
      }}
    >
      <View
        className="w-full items-center justify-center"
        style={{ aspectRatio: 1, backgroundColor: tokens.surfaceElevated }}
      >
        {/* Lies below the image, and remains visible if no gateway delivers it */}
        {isLoading ? (
          <ActivityIndicator />
        ) : (
          !isImageLoaded && (
            <Ionicons name="image-outline" size={40} color={iconColor.muted} />
          )
        )}

        {image && (
          <IpfsImage
            source={image}
            contentFit="cover"
            transition={200}
            onLoad={() => setIsImageLoaded(true)}
            onError={() => setIsImageLoaded(false)}
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
        )}
      </View>

      <View className="px-3 py-2">
        <Text size="small" className="font-medium" numberOfLines={1}>
          {title}
        </Text>
      </View>
    </Pressable>
  );
};

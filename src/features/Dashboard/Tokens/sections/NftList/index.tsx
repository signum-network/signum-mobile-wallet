import { View } from "react-native";
import { useTranslation } from "react-i18next";
import * as Linking from "expo-linking";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useOwnedNfts } from "@/hooks/useOwnedNfts";
import { useWalletAccount } from "@/hooks/useWalletAccount";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { formatNumber } from "@/utils/formatNumber";
import { getOwnedNftsUrl } from "@/utils/nft/signumArtUrls";
import { NftCard } from "./components/NftCard";
import { NftInvite } from "./components/NftInvite";
import { NftListSkeleton } from "./components/NftListSkeleton";
import { NftLoadError } from "./components/NftLoadError";

export const NftList = () => {
  const { t } = useTranslation();
  const { accountId } = useWalletAccount();
  const { isTestnet } = useNodeHostStore();
  const { status, nftIds, total, retry } = useOwnedNfts();

  if (status === "loading") {
    return <NftListSkeleton />;
  }

  if (status === "error") return <NftLoadError onRetry={retry} />;

  if (!nftIds.length) return <NftInvite />;

  return (
    <View className="w-full flex flex-col gap-4">
      <View className="gap-1">
        <Text color="muted" className="font-medium">
          {t(
            total > nftIds.length
              ? "assets.nftCountLimited"
              : "assets.nftCount",
            {
              shown: nftIds.length,
              total: formatNumber({ value: total }),
            }
          )}
        </Text>
        <Text size="extraSmall" color="muted">
          {t("assets.registryDelay")}
        </Text>
      </View>

      <View className="w-full flex flex-col gap-3">
        {nftIds.map((nftId) => (
          <NftCard key={nftId} nftId={nftId} />
        ))}
      </View>

      <Button
        type="secondary"
        title={t("assets.viewAll")}
        fullWidth
        pressableProps={{
          onPress: () => Linking.openURL(getOwnedNftsUrl(accountId, isTestnet)),
          accessibilityRole: "link",
        }}
      />
    </View>
  );
};

import { ActivityIndicator, View } from "react-native";
import { useTranslation } from "react-i18next";
import * as Linking from "expo-linking";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useOwnedNfts } from "@/hooks/useOwnedNfts";
import { useWalletAccount } from "@/hooks/useWalletAccount";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { getOwnedNftsUrl } from "@/utils/nft/signumArtUrls";
import { NftCard } from "./components/NftCard";
import { NftInvite } from "./components/NftInvite";
import { NftLoadError } from "./components/NftLoadError";

export const NftList = () => {
  const { t } = useTranslation();
  const { accountId } = useWalletAccount();
  const { isTestnet } = useNodeHostStore();
  const { status, nftIds, total, retry } = useOwnedNfts();

  if (status === "loading") {
    return <ActivityIndicator size="large" className="self-center py-16" />;
  }

  if (status === "error") return <NftLoadError onRetry={retry} />;

  if (!nftIds.length) return <NftInvite />;

  return (
    <View className="w-full flex flex-col gap-4">
      <Text color="muted" className="font-medium">
        {t("assets.nftCount", { total })}
      </Text>

      <View className="w-full flex flex-row flex-wrap justify-between gap-y-4">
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

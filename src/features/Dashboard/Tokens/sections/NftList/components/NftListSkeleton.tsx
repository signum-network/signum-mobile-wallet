import { View } from "react-native";
import { useAppTheme } from "@/hooks/useAppTheme";
import { Skeleton } from "@/components/Skeleton";
import { NFT_IMAGE_SIZE } from "./NftCard";

const CARDS = [0, 1, 2, 3];

export const NftListSkeleton = () => {
  const { tokens } = useAppTheme();

  return (
    <View className="w-full flex flex-col gap-4">
      <Skeleton style={{ width: 80, height: 20, borderRadius: 6 }} />

      <View className="w-full flex flex-col gap-3">
        {CARDS.map((card) => (
          <View
            key={card}
            className="w-full flex flex-row rounded-xl overflow-hidden border"
            style={{
              backgroundColor: tokens.surface,
              borderColor: tokens.border,
            }}
          >
            <Skeleton style={{ width: NFT_IMAGE_SIZE, height: NFT_IMAGE_SIZE }} />
            <View className="flex-1 justify-center gap-2 px-4 py-2">
              <Skeleton style={{ width: "70%", height: 14, borderRadius: 4 }} />
              <Skeleton style={{ width: "40%", height: 12, borderRadius: 4 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

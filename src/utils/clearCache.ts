import { Image } from "expo-image";
import type { QueryClient } from "@tanstack/react-query";
import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import * as schema from "@/db/schema";
import { ownedNftsStore } from "@/states/ownedNftsStore";

/**
 * Deletes what can be loaded again: images and NFT data. Accounts and settings are kept.
 */
export const clearCache = async (
  db: ExpoSQLiteDatabase<typeof schema>,
  queryClient: QueryClient
): Promise<void> => {
  await db.delete(schema.nfts);
  await db.delete(schema.ipfsDocuments);
  ownedNftsStore.getState().reset();
  await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()]);

  // Loads visible NFTs again, which nobody has to wait for
  ["fetchOwnedNfts", "fetchNftContract", "fetchNft"].forEach((key) => {
    void queryClient.resetQueries({ queryKey: [key] });
  });
};

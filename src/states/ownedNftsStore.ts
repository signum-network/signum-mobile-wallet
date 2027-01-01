import { create } from "zustand";
import { registerStore } from "@/states/storeRegistry";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { OwnedNfts } from "@/services/ledgerService/nftService";

interface State {
  lists: Record<string, OwnedNfts>; // The last known ones, see getOwnedNftsKey
}

interface Actions {
  reset: () => void;
  remember: (key: string, list: OwnedNfts) => void;
}

export const getOwnedNftsKey = (accountId: string, network: string) =>
  `${network}:${accountId}`;

/** Lets the NFTs of an account show up at once, while their list is refreshed */
export const ownedNftsStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      lists: {},
      reset: () => {
        set({ lists: {} });
      },
      remember: (key, list) => {
        const { [key]: known, ...others } = get().lists;

        if (!list.nftIds.length) {
          // Only a fresh answer may tell that an account owns no NFTs
          if (known) set({ lists: others });
          return;
        }

        const isSame =
          known?.total === list.total &&
          known.nftIds.join() === list.nftIds.join();
        if (!isSame) set({ lists: { ...others, [key]: list } });
      },
    }),
    {
      name: "owned-nfts-storage",
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    }
  )
);
registerStore(ownedNftsStore);

import { create } from "zustand";
import { registerStore } from "@/states/storeRegistry";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { PUBLIC_IPFS_DEFAULT_GATEWAYS } from "@/types/constants";
import { normalizeGateway } from "@/utils/ipfs/gateways";

interface State {
  gateways: string[]; // In the order to be tried, never empty
}

export type AddGatewayResult = "added" | "invalid" | "duplicate";

interface Actions {
  reset: () => void;
  addGateway: (input: string) => AddGatewayResult;
  removeGateway: (url: string) => void;
  moveGateway: (url: string, direction: -1 | 1) => void;
}

const getInitialState = (): State => ({
  gateways: [...PUBLIC_IPFS_DEFAULT_GATEWAYS],
});

export const ipfsGatewayStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),
      reset: () => {
        set(getInitialState());
      },
      addGateway: (input) => {
        const { gateways } = get();
        const gateway = normalizeGateway(input);

        if (!gateway) return "invalid";
        if (gateways.includes(gateway)) return "duplicate";

        set({ gateways: [...gateways, gateway] });
        return "added";
      },
      removeGateway: (url) => {
        const { gateways } = get();
        if (gateways.length <= 1) return;

        set({ gateways: gateways.filter((gateway) => gateway !== url) });
      },
      moveGateway: (url, direction) => {
        const gateways = [...get().gateways];
        const from = gateways.indexOf(url);
        const to = from + direction;
        if (from < 0 || to < 0 || to >= gateways.length) return;

        [gateways[from], gateways[to]] = [gateways[to], gateways[from]];
        set({ gateways });
      },
    }),
    {
      name: "ipfs-gateway-storage",
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    }
  )
);
registerStore(ipfsGatewayStore);

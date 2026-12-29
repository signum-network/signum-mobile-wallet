import {beforeEach, describe, expect, it, vi} from "vitest";

const mocks = vi.hoisted(() => ({
    clearDiskCache: vi.fn(async () => true),
    clearMemoryCache: vi.fn(async () => true),
    clearDatabase: vi.fn(async () => {}),
    clearQueries: vi.fn(),
    storage: new Map<string, string>(),
}));
vi.mock("expo-image", () => ({
    Image: {clearDiskCache: mocks.clearDiskCache, clearMemoryCache: mocks.clearMemoryCache},
}));
vi.mock("@react-native-async-storage/async-storage", () => ({
    default: {
        getItem: async (key: string) => mocks.storage.get(key) ?? null,
        setItem: async (key: string, value: string) => void mocks.storage.set(key, value),
        removeItem: async (key: string) => void mocks.storage.delete(key),
        clear: async () => mocks.storage.clear(),
    },
}));
vi.mock("@/utils/sec/handlePin", () => ({deletePin: async () => {}}));
vi.mock("@/utils/sec/handleAuthAttempts", () => ({deleteAuthAttempts: async () => {}}));
vi.mock("@/utils/sec/handleSecretKeys", () => ({deleteSecretKey: async () => true}));
vi.mock("@/states/accountStore", () => ({accountStore: {getState: () => ({accounts: {}})}}));
vi.mock("@/db/utils/clearDatabase", () => ({clearDatabase: mocks.clearDatabase}));
vi.mock("@/providers/DataInitializer", () => ({queryClient: {clear: mocks.clearQueries}}));

import {ownedNftsStore} from "@/states/ownedNftsStore";
import {resetWallet} from "@/utils/resetWallet";

describe("resetWallet", () => {
    beforeEach(() => vi.clearAllMocks());

    it("leaves no trace of the owned nfts", async () => {
        ownedNftsStore.getState().remember("Signum:42", {nftIds: ["7"], total: 1});
        await resetWallet({} as any);
        expect(ownedNftsStore.getState().lists).toEqual({});
        expect([...mocks.storage.values()].join()).not.toContain("Signum:42");
        expect(mocks.clearDatabase).toHaveBeenCalled();
        expect(mocks.clearQueries).toHaveBeenCalled();
        expect(mocks.clearDiskCache).toHaveBeenCalled();
        expect(mocks.clearMemoryCache).toHaveBeenCalled();
    });

    it("resets everything else, even if the images cannot be deleted", async () => {
        mocks.clearDiskCache.mockRejectedValueOnce(new Error("busy"));
        await resetWallet({} as any);
        expect(mocks.clearQueries).toHaveBeenCalled();
    });
});

import {QueryClient} from "@tanstack/react-query";
import {beforeEach, describe, expect, it, vi} from "vitest";
import {ipfsDocuments, nfts} from "@/db/schema";

const {clearDiskCache, clearMemoryCache} = vi.hoisted(() => ({
    clearDiskCache: vi.fn(async () => true),
    clearMemoryCache: vi.fn(async () => true),
}));
vi.mock("expo-image", () => ({Image: {clearDiskCache, clearMemoryCache}}));
vi.mock("@react-native-async-storage/async-storage", () => ({
    default: {getItem: async () => null, setItem: async () => {}, removeItem: async () => {}},
}));

import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import {ownedNftsStore} from "@/states/ownedNftsStore";
import {clearCache} from "@/utils/clearCache";

describe("clearCache", () => {
    const db = {delete: vi.fn(async (_table: unknown) => {})};
    beforeEach(() => vi.clearAllMocks());

    it("deletes nft data and images, but keeps everything else", async () => {
        const client = new QueryClient();
        client.setQueryData(["fetchNft", "7"], "x");
        client.setQueryData(["fetchAccount", "42"], "x");
        ownedNftsStore.getState().remember("Signum:42", {nftIds: ["7"], total: 1});
        ipfsGatewayStore.setState({gateways: ["https://a.io/ipfs"]});

        await clearCache(db as any, client);

        expect(db.delete.mock.calls).toEqual([[nfts], [ipfsDocuments]]);
        expect(ownedNftsStore.getState().lists).toEqual({});
        expect(clearDiskCache).toHaveBeenCalled();
        expect(clearMemoryCache).toHaveBeenCalled();
        expect(client.getQueryData(["fetchNft", "7"])).toBeUndefined();
        expect(client.getQueryData(["fetchAccount", "42"])).toBe("x");
        expect(ipfsGatewayStore.getState().gateways).toEqual(["https://a.io/ipfs"]);
    });

    it("reports a failure", async () => {
        clearDiskCache.mockRejectedValueOnce(new Error("busy"));
        await expect(clearCache(db as any, new QueryClient())).rejects.toThrow("busy");
    });
});

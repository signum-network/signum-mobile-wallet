import {beforeEach, describe, expect, it, vi} from "vitest";

const storage = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
    default: {
        getItem: async (key: string) => storage.get(key) ?? null,
        setItem: async (key: string, value: string) => void storage.set(key, value),
        removeItem: async (key: string) => void storage.delete(key),
    },
}));

import {getOwnedNftsKey, ownedNftsStore} from "@/states/ownedNftsStore";

const store = () => ownedNftsStore.getState();
const KEY = getOwnedNftsKey("42", "Signum");

describe("ownedNftsStore", () => {
    beforeEach(() => store().reset());

    it("keeps the list of an account beyond a restart", async () => {
        store().remember(KEY, {nftIds: ["8", "7"], total: 872});
        await vi.waitFor(() => expect(storage.get("owned-nfts-storage")).toContain('"total":872'));
        ownedNftsStore.setState({lists: {}}, false);
        storage.set("owned-nfts-storage", JSON.stringify({state: {lists: {[KEY]: {nftIds: ["8", "7"], total: 872}}}, version: 1}));
        await ownedNftsStore.persist.rehydrate();
        expect(store().lists[KEY]).toEqual({nftIds: ["8", "7"], total: 872});
    });

    it("keeps accounts and networks apart", () => {
        store().remember(KEY, {nftIds: ["7"], total: 1});
        expect(store().lists[getOwnedNftsKey("43", "Signum")]).toBeUndefined();
        expect(store().lists[getOwnedNftsKey("42", "Signum-TESTNET")]).toBeUndefined();
    });

    it("forgets an empty list, as the invite must rely on a fresh answer", () => {
        store().remember(KEY, {nftIds: ["7"], total: 1});
        store().remember(KEY, {nftIds: [], total: 0});
        expect(store().lists).toEqual({});
    });

    it("does not touch the state if nothing changed", () => {
        store().remember(KEY, {nftIds: ["7"], total: 1});
        const {lists} = store();
        store().remember(KEY, {nftIds: ["7"], total: 1});
        expect(store().lists).toBe(lists);
    });
});

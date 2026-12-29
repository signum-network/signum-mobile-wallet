import {describe, expect, it, vi} from "vitest";
import {resolveNft} from "@/utils/nft/nftCache";

const NFT = {name: "May 6th 1956", imageCid: "QmImage"};

const createDeps = (stored?: typeof NFT) => {
    const rows = new Map(stored ? [["7", stored]] : []);
    return {
        rows,
        read: async (id: string) => rows.get(id),
        write: async (id: string, nft: typeof NFT) => void rows.set(id, nft),
        load: vi.fn(async (_id: string): Promise<{name: string | null; imageCid: string | null}> => NFT),
    };
};

describe("resolveNft", () => {
    it("returns the stored entry without loading", async () => {
        const deps = createDeps({name: "Stored", imageCid: "QmStored"});
        await expect(resolveNft("7", deps)).resolves.toEqual({name: "Stored", imageCid: "QmStored"});
        expect(deps.load).not.toHaveBeenCalled();
    });

    it("loads and stores a complete entry", async () => {
        const deps = createDeps();
        await expect(resolveNft("7", deps)).resolves.toEqual(NFT);
        expect(deps.rows.get("7")).toEqual(NFT);
    });

    it.each([{name: "Nameless art", imageCid: null}, {name: null, imageCid: "QmImage"}])(
        "does not store the incomplete entry %o, so that it is tried again",
        async (incomplete) => {
            const deps = createDeps();
            deps.load.mockResolvedValueOnce(incomplete);
            await expect(resolveNft("7", deps)).resolves.toEqual(incomplete);
            expect(deps.rows.size).toBe(0);
        }
    );

    it("still loads if the storage is broken", async () => {
        const broken = async () => { throw new Error("disk full"); };
        const deps = {...createDeps(), read: broken, write: broken};
        await expect(resolveNft("7", deps)).resolves.toEqual(NFT);
    });

    it("rejects if loading fails, and stores nothing", async () => {
        const deps = createDeps();
        deps.load.mockRejectedValueOnce(new Error("node down"));
        await expect(resolveNft("7", deps)).rejects.toThrow("node down");
        expect(deps.rows.size).toBe(0);
    });
});

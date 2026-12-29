import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {loadNftDescriptor} from "@/utils/nft/loadNftDescriptor";

const CID = "QmbeZMrkJxFD5cXSjoxiH4g37gAVciN3zMNUcAtv6U1hLb";
const GATEWAYS = ["https://a.io/ipfs"];
const DOCUMENT = {version: 1, name: "Dragons of fortune", media: [{thumb: "QmThumb"}]};

describe("loadNftDescriptor", () => {
    const fetchMock = vi.fn<typeof fetch>();
    const stored = new Map<string, string>();
    const cache = {
        read: async (cid: string) => stored.get(cid),
        write: async (cid: string, content: string) => void stored.set(cid, content),
    };
    beforeEach(() => {
        stored.clear();
        fetchMock.mockReset();
        fetchMock.mockImplementation(async () => new Response(JSON.stringify(DOCUMENT)));
        vi.stubGlobal("fetch", fetchMock);
    });
    afterEach(() => vi.unstubAllGlobals());

    it("downloads a document only once", async () => {
        await expect(loadNftDescriptor(CID, GATEWAYS, cache)).resolves.toMatchObject(DOCUMENT);
        await expect(loadNftDescriptor(CID, GATEWAYS, cache)).resolves.toMatchObject(DOCUMENT);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("downloads again if the stored document is unusable", async () => {
        for (const broken of ["{", '{"foo":1}']) {
            stored.set(CID, broken);
            await expect(loadNftDescriptor(CID, GATEWAYS, cache)).resolves.toMatchObject(DOCUMENT);
        }
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(JSON.parse(stored.get(CID)!)).toMatchObject(DOCUMENT);
    });

    it("does not store an invalid answer of a gateway", async () => {
        fetchMock.mockImplementation(async () => new Response('{"foo":1}'));
        await expect(loadNftDescriptor(CID, GATEWAYS, cache)).rejects.toThrow();
        expect(stored.size).toBe(0);
    });

    it("works without a usable cache", async () => {
        const fail = async () => { throw new Error("db"); };
        await expect(loadNftDescriptor(CID, GATEWAYS, {read: fail, write: fail})).resolves.toMatchObject(DOCUMENT);
    });
});

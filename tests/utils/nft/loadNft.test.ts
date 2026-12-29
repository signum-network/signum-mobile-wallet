import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {fetchNftDescriptor} from "@/utils/nft/fetchNftDescriptor";
import {loadNft} from "@/utils/nft/loadNft";

const DESCRIPTOR = "QmbeZMrkJxFD5cXSjoxiH4g37gAVciN3zMNUcAtv6U1hLb";
const GATEWAYS = ["https://a.io/ipfs"];
const DOCUMENT = {
    version: 1, name: "Dragons of fortune", title: "", description: "46", collectionId: "4241548227434882156",
    media: [{social: "QmSocial", thumb: "QmThumb", QmOriginal: "image/jpeg"}],
    attributes: [], edition: "", symbol: "",
};

describe("loadNft", () => {
    const fetchMock = vi.fn<typeof fetch>();
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);
    });
    afterEach(() => vi.unstubAllGlobals());

    const load = (description: object) => loadNft(
        async () => JSON.stringify(description),
        (cid) => fetchNftDescriptor(cid, GATEWAYS)
    );

    it("needs no ipfs if the contract has name and image", async () => {
        await expect(load({nm: "May", av: {QmImage: "image/webp"}, descriptor: DESCRIPTOR}))
            .resolves.toEqual({name: "May", imageCid: "QmImage"});
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("completes missing data from the ipfs descriptor", async () => {
        fetchMock.mockImplementation(async () => new Response(JSON.stringify(DOCUMENT)));
        await expect(load({descriptor: DESCRIPTOR})).resolves.toEqual({name: "Dragons of fortune", imageCid: "QmThumb"});
        await expect(load({nm: "On chain", descriptor: DESCRIPTOR})).resolves.toEqual({name: "On chain", imageCid: "QmThumb"});
    });

    it("returns what the contract offers if ipfs fails", async () => {
        fetchMock.mockImplementation(async () => new Response("", {status: 429}));
        await expect(load({nm: "On chain", descriptor: DESCRIPTOR})).resolves.toEqual({name: "On chain", imageCid: null});
    });

    it("copes with a descriptor of unexpected shape", async () => {
        fetchMock.mockImplementation(async () => new Response('{"foo":1}'));
        await expect(load({descriptor: DESCRIPTOR})).resolves.toEqual({name: null, imageCid: null});
    });

    it("rejects if the contract cannot be read", async () => {
        await expect(loadNft(async () => { throw new Error("node down"); }, (cid) => fetchNftDescriptor(cid, GATEWAYS))).rejects.toThrow("node down");
    });
});

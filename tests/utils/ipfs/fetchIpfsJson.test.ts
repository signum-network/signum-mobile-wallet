import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {fetchIpfsJson} from "@/utils/ipfs/fetchIpfsJson";

const CID = "QmeAYLYjQHwXqysUTqroxRhkFVvWjqhG5WULaydcXWWGsf";
const GATEWAYS = ["https://a.io/ipfs", "https://b.io/ipfs"];
const json = (body: unknown) => new Response(JSON.stringify(body), {status: 200});

describe("fetchIpfsJson", () => {
    const fetchMock = vi.fn<typeof fetch>();
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it("uses only the first gateway if it answers", async () => {
        fetchMock.mockResolvedValueOnce(json({a: 1}));
        await expect(fetchIpfsJson(`ipfs://${CID}`, GATEWAYS)).resolves.toEqual({a: 1});
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([`https://a.io/ipfs/${CID}`]);
    });

    it("falls back after an http error", async () => {
        fetchMock.mockResolvedValueOnce(new Response("{}", {status: 429})).mockResolvedValueOnce(json({a: 1}));
        await expect(fetchIpfsJson(`ipfs://${CID}`, GATEWAYS)).resolves.toEqual({a: 1});
        expect(fetchMock.mock.calls[1][0]).toBe(`https://b.io/ipfs/${CID}`);
    });

    it("falls back when a gateway does not answer within 10 seconds", async () => {
        vi.useFakeTimers();
        fetchMock
            .mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
                init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
            }))
            .mockResolvedValueOnce(json({a: 1}));
        const result = fetchIpfsJson(`ipfs://${CID}`, GATEWAYS);
        await vi.advanceTimersByTimeAsync(9_999);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        await expect(result).resolves.toEqual({a: 1});
    });

    it("falls back when the body is not json", async () => {
        fetchMock.mockResolvedValueOnce(new Response("<html>", {status: 200})).mockResolvedValueOnce(json({a: 1}));
        await expect(fetchIpfsJson(`ipfs://${CID}`, GATEWAYS)).resolves.toEqual({a: 1});
    });

    it("rejects when every gateway fails", async () => {
        fetchMock.mockImplementation(async () => new Response("", {status: 500}));
        await expect(fetchIpfsJson(`ipfs://${CID}`, GATEWAYS)).rejects.toThrow();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("rejects an invalid uri without fetching", async () => {
        await expect(fetchIpfsJson("ipfs://../x", GATEWAYS)).rejects.toThrow();
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

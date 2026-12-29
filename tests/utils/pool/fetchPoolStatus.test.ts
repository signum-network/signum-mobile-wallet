import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {fetchPoolStatus} from "@/utils/pool/fetchPoolStatus";

const pool = {id: "p", name: "p", url: "https://p.net/", accountId: "11055356809051900004"};
const httpPool = {...pool, url: "http://p.net"};
const fetchMock = vi.fn();

const respond = (config: object) =>
    fetchMock.mockResolvedValue({ok: true, json: async () => ({poolAccount: pool.accountId, ...config})});

describe("fetchPoolStatus", () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it("is live and converts the fee to percent", async () => {
        respond({poolFeePercentage: 0.006});
        await expect(fetchPoolStatus(pool)).resolves.toEqual({state: "live", feePercent: 0.6});
        expect(fetchMock.mock.calls[0][0]).toBe("https://p.net/api/getConfig");
    });

    it.each([[0, 0], [-0.05, -5]])("supports a fee of %d", async (poolFeePercentage, feePercent) => {
        respond({poolFeePercentage});
        await expect(fetchPoolStatus(pool)).resolves.toEqual({state: "live", feePercent});
    });

    it.each([undefined, 1.5, -0.2, "x"])("is live without fee for a fee of %s", async (poolFeePercentage) => {
        respond({poolFeePercentage});
        await expect(fetchPoolStatus(pool)).resolves.toEqual({state: "live", feePercent: null});
    });

    it("is unknown if the server answers for another account", async () => {
        respond({poolAccount: "1", poolFeePercentage: 0});
        await expect(fetchPoolStatus(pool)).resolves.toEqual({state: "unknown", feePercent: null});
    });

    const failures: [string, () => void][] = [
        ["http error", () => fetchMock.mockResolvedValue({ok: false, status: 502})],
        ["invalid json", () => fetchMock.mockResolvedValue({ok: true, json: async () => JSON.parse("<html>")})],
        ["network error", () => fetchMock.mockRejectedValue(new Error("Network request failed"))],
    ];

    it.each(failures)("is offline on %s", async (_name, fail) => {
        fail();
        await expect(fetchPoolStatus(pool)).resolves.toEqual({state: "offline", feePercent: null});
    });

    it("is offline after the timeout", async () => {
        vi.useFakeTimers();
        fetchMock.mockImplementation((_url, {signal}) => new Promise((_resolve, reject) =>
            signal.addEventListener("abort", () => reject(new Error("aborted")))));
        const status = fetchPoolStatus(pool);
        await vi.advanceTimersByTimeAsync(5_000);
        await expect(status).resolves.toEqual({state: "offline", feePercent: null});
    });

    it("is unknown instead of offline for plain http pools", async () => {
        fetchMock.mockRejectedValue(new Error("cleartext not permitted"));
        await expect(fetchPoolStatus(httpPool)).resolves.toEqual({state: "unknown", feePercent: null});
    });
});

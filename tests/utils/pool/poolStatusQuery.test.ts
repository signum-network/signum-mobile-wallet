import {afterEach, expect, it, vi} from "vitest";
import {QueryClient, QueryObserver} from "@tanstack/react-query";
import {poolStatusQuery} from "@/utils/pool/poolStatusQuery";

// without a window, react-query takes this for a server and never refetches by interval
vi.hoisted(() => vi.stubGlobal("window", globalThis));

const pool = {id: "p", name: "p", url: "https://p.net", accountId: "7"};

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it("keeps the status up to date while it is shown", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error("Network request failed"));
    fetchMock.mockResolvedValue({ok: true, json: async () => ({poolAccount: "7", poolFeePercentage: 0})});
    vi.stubGlobal("fetch", fetchMock);

    const client = new QueryClient();
    const observer = new QueryObserver(client, poolStatusQuery(pool));
    const unsubscribe = observer.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(0);
    expect(observer.getCurrentResult().data?.state).toBe("offline");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(observer.getCurrentResult().data?.state).toBe("live");

    unsubscribe();
    client.clear();
});

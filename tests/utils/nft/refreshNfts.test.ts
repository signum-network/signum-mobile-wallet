import {QueryClient, QueryObserver} from "@tanstack/react-query";
import {describe, expect, it, vi} from "vitest";
import {refreshNfts} from "@/utils/nft/refreshNfts";

const observe = (client: QueryClient, queryKey: string[]) => {
    const queryFn = vi.fn(async () => "x");
    new QueryObserver(client, {queryKey, queryFn, staleTime: Infinity, retry: false}).subscribe(() => {});
    return queryFn;
};

describe("refreshNfts", () => {
    it("reloads list, prices and height, although they are still fresh, but nothing else", async () => {
        const client = new QueryClient();
        const nftQueries = [["fetchOwnedNfts", "42"], ["fetchNftContract", "7"], ["fetchHeight", "Signum"]]
            .map((key) => observe(client, key));
        const others = [["fetchNft", "7"], ["fetchAccount", "42"]].map((key) => observe(client, key));
        await vi.waitFor(() => expect(client.isFetching()).toBe(0));
        await refreshNfts(client);
        nftQueries.forEach((queryFn) => expect(queryFn).toHaveBeenCalledTimes(2));
        others.forEach((queryFn) => expect(queryFn).toHaveBeenCalledTimes(1));
        client.clear();
    });

    it("ends without an error if the node does not answer", async () => {
        const client = new QueryClient();
        observe(client, ["fetchOwnedNfts", "42"]).mockRejectedValue(new Error("node down"));
        await expect(refreshNfts(client)).resolves.toBeUndefined();
        client.clear();
    });
});

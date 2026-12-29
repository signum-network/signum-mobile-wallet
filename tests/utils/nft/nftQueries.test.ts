import {QueryClient, QueryObserver} from "@tanstack/react-query";
import {afterEach, describe, expect, it, vi} from "vitest";
import {getHeightQuery, getNftContractQuery} from "@/utils/nft/nftQueries";

const createService = () => ({
    fetchNftContract: vi.fn(async (nftId: string) => ({description: `about ${nftId}`, machineData: ""})),
    fetchHeight: vi.fn(async () => 1000),
});

describe("nft queries", () => {
    const client = new QueryClient();
    afterEach(() => client.clear());

    it("loads a contract once, although metadata and price both need it", async () => {
        // every hook has its own instance of the service
        const [first, second] = [createService(), createService()];
        const stop = new QueryObserver(client, getNftContractQuery(first, "Signum", "7")).subscribe(() => {});
        const contract = await client.fetchQuery(getNftContractQuery(second, "Signum", "7"));
        stop();
        expect(contract.description).toBe("about 7");
        expect(first.fetchNftContract).toHaveBeenCalledTimes(1);
        expect(second.fetchNftContract).not.toHaveBeenCalled();
    });

    it("asks for the height once for all nfts", async () => {
        const service = createService();
        const heights = await Promise.all([1, 2, 3].map(() => client.fetchQuery(getHeightQuery(service, "Signum"))));
        expect(heights).toEqual([1000, 1000, 1000]);
        expect(service.fetchHeight).toHaveBeenCalledTimes(1);
    });

    it("keeps contracts and networks apart", async () => {
        const service = createService();
        await client.fetchQuery(getNftContractQuery(service, "Signum", "7"));
        await client.fetchQuery(getNftContractQuery(service, "Signum", "8"));
        await client.fetchQuery(getNftContractQuery(service, "Signum-TESTNET", "7"));
        expect(service.fetchNftContract).toHaveBeenCalledTimes(3);
    });

    it("does not start without a node", () => {
        expect(getNftContractQuery(undefined, "Signum", "7").enabled).toBe(false);
        expect(getHeightQuery(undefined, "Signum").enabled).toBe(false);
    });
});

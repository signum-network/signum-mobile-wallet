import {beforeEach, describe, expect, it, vi} from "vitest";
import type {LedgerServiceContext} from "@/services/ledgerService/ledgerServiceContext";
import {NftService} from "@/services/ledgerService/nftService";

const query = vi.fn();
const getContract = vi.fn();
const getBlockchainStatus = vi.fn();
const service = new NftService({
    ledger: {service: {query}, contract: {getContract}, network: {getBlockchainStatus}},
} as unknown as LedgerServiceContext);

const respond = (keyValues: {key2: string; value: string}[], count: string) => {
    query.mockImplementation(async (method: string) =>
        method === "getATMapValues"
            ? {keyValues, requestProcessingTime: 1}
            : {value: count, requestProcessingTime: 1}
    );
};

describe("NftService", () => {
    beforeEach(() => {
        query.mockReset();
        getContract.mockReset();
        getBlockchainStatus.mockReset();
        getBlockchainStatus.mockResolvedValue({numberOfBlocks: 1000, lastBlockchainFeederHeight: 1001});
    });

    it("reads list and count of an owner from the mainnet registry", async () => {
        respond([{key2: "7", value: "1"}, {key2: "8", value: "1"}], "872");
        await expect(service.fetchOwnedNfts("42", false)).resolves.toEqual({nftIds: ["7", "8"], total: 872});
        expect(query).toHaveBeenCalledWith("getATMapValues", {
            at: "7396805537704757103", key1: "42", value: "1", firstIndex: 0, lastIndex: 19,
        });
        expect(query).toHaveBeenCalledWith("getATMapValue", {
            at: "7396805537704757103", key1: "2", key2: "42",
        });
    });

    it("uses the testnet registry on testnet", async () => {
        respond([], "0");
        await expect(service.fetchOwnedNfts("42", true)).resolves.toEqual({nftIds: [], total: 0});
        expect(query.mock.calls.map(([, args]) => args.at)).toEqual(["3052403451970700064", "3052403451970700064"]);
    });

    it("drops nfts that are not owned any more, should a node ignore the filter", async () => {
        respond([{key2: "7", value: "0"}, {key2: "8", value: "1"}], "1");
        await expect(service.fetchOwnedNfts("42", false)).resolves.toEqual({nftIds: ["8"], total: 1});
    });

    it("never reports fewer nfts than it lists", async () => {
        respond([{key2: "7", value: "1"}], "0");
        await expect(service.fetchOwnedNfts("42", false)).resolves.toEqual({nftIds: ["7"], total: 1});
    });

    it.each(["getATMapValues", "getATMapValue"])("rejects if %s fails", async (failing) => {
        query.mockImplementation(async (method: string) => {
            if (method === failing) throw new Error("node down");
            return method === "getATMapValues" ? {keyValues: []} : {value: "0"};
        });
        await expect(service.fetchOwnedNfts("42", false)).rejects.toThrow("node down");
    });

    it("rejects if the node lags behind, as it may not know the registry yet", async () => {
        respond([], "0");
        getBlockchainStatus.mockResolvedValue({numberOfBlocks: 1000, lastBlockchainFeederHeight: 1002});
        await expect(service.fetchOwnedNfts("42", false)).rejects.toThrow();
    });

    it("rejects if the state of the node is unknown", async () => {
        respond([], "0");
        getBlockchainStatus.mockRejectedValue(new Error("node down"));
        await expect(service.fetchOwnedNfts("42", false)).rejects.toThrow("node down");
    });

    it("reads description and memory of an nft contract with one request", async () => {
        getContract.mockImplementation(async (contractId: string) => (
            {at: contractId, description: `about ${contractId}`, machineData: "00ff", balanceNQT: "1"}
        ));
        await expect(service.fetchNftContract("7")).resolves.toEqual({description: "about 7", machineData: "00ff"});
        expect(getContract).toHaveBeenCalledTimes(1);
        expect(getBlockchainStatus).not.toHaveBeenCalled();
    });

    it("reads the current height", async () => {
        await expect(service.fetchHeight()).resolves.toBe(1000);
    });
});

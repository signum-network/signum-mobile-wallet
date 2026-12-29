import {describe, expect, it} from "vitest";
import {getLastSalePrice, getNftSale} from "@/utils/nft/getNftSale";

const HEIGHT = 1_000_000;

/** Contract memory: little endian 64 bit values, see SignumArt2.java */
const memory = (values: Record<number, bigint | number>) =>
    Array.from({length: 40}, (_, i) => {
        const buffer = Buffer.alloc(8);
        buffer.writeBigUInt64LE(BigInt(values[i] ?? 0));
        return buffer.toString("hex");
    }).join("");
const timestamp = (height: number) => BigInt(height) << BigInt(32);

describe("getNftSale", () => {
    it("has no price if not for sale, although the contract remembers the last one", () => {
        expect(getNftSale(memory({1: 0, 2: 12000000000}), HEIGHT)).toEqual({type: "none"});
    });

    it("reads the price of an nft for sale", () => {
        // an owner id beyond the signed range must not disturb
        expect(getNftSale(memory({0: BigInt("17601240033176245269"), 1: 1, 2: 20000000000}), HEIGHT))
            .toEqual({type: "sale", pricePlanck: "20000000000"});
    });

    it("keeps prices beyond the safe integer range", () => {
        expect(getNftSale(memory({1: 1, 2: BigInt("9007199254740993")}), HEIGHT))
            .toEqual({type: "sale", pricePlanck: "9007199254740993"});
    });

    it.each([
        ["drops per block", HEIGHT - 10, "900"],
        ["never falls below the reserve price", HEIGHT - 100, "500"],
        ["starts with the start price", HEIGHT, "1000"],
        ["does not exceed the start price if the node lags", HEIGHT + 3, "1000"],
    ])("dutch auction: %s", (_name, start, pricePlanck) => {
        // the stored price is only updated by a purchase
        const data = memory({1: 1, 2: 1000, 23: start, 24: 1000, 25: 10, 26: 500});
        expect(getNftSale(data, HEIGHT)).toEqual({type: "sale", pricePlanck});
    });

    it("reads the current bid of a running auction", () => {
        const data = memory({1: 2, 2: 7000, 18: timestamp(HEIGHT + 1)});
        expect(getNftSale(data, HEIGHT)).toEqual({type: "auction", pricePlanck: "7000"});
    });

    it("knows that an auction ended, but was not settled yet", () => {
        const data = memory({1: 2, 2: 7000, 18: timestamp(HEIGHT)});
        expect(getNftSale(data, HEIGHT)).toEqual({type: "auctionEnded"});
    });

    it.each([["empty", ""], ["too short", "00".repeat(16)], ["unknown status", memory({1: 9, 2: 5})], ["price zero", memory({1: 1})]])(
        "has no price with %s memory", (_name, data) => {
            expect(getNftSale(data, HEIGHT)).toEqual({type: "none"});
        });
});

describe("getLastSalePrice", () => {
    // 4: fee in permille, 27: number of sales, 33: fee paid by the last sale
    it("reads what the last buyer paid", () => {
        expect(getLastSalePrice(memory({1: 0, 2: 105000000000, 4: 20, 27: 1, 33: 2100000000}))).toBe("105000000000");
    });

    it("is not misled by a later listing at another price", () => {
        expect(getLastSalePrice(memory({1: 1, 2: 10000000000000, 4: 20, 27: 1, 33: 20000000}))).toBe("1000000000");
        // withdrawn again
        expect(getLastSalePrice(memory({1: 0, 2: 10000000000000, 4: 20, 27: 1, 33: 20000000}))).toBe("1000000000");
    });

    it("is exact, although the contract rounds the fee", () => {
        expect(getLastSalePrice(memory({2: 1000000049, 4: 20, 27: 3, 33: 20000000}))).toBe("1000000049");
    });

    it.each([
        ["it was never sold", memory({1: 0, 2: 12000000000, 4: 20})],
        ["the platform took no fee, so the price is unknown", memory({2: 5, 27: 1})],
        ["the memory is empty", ""],
    ])("is unknown if %s", (_name, data) => {
        expect(getLastSalePrice(data)).toBeNull();
    });
});

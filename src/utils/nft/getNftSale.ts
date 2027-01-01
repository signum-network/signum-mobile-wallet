export type NftSale =
    | { type: "sale" | "auction"; pricePlanck: string }
    | { type: "auctionEnded" | "none" };

// Position of the variables in the memory of the NFT contract, see
// https://github.com/signum-network/signum-smartj/blob/master/src/main/java/bt/dapps/SignumArt2.java
const STATUS = 1;
const CURRENT_PRICE = 2;
const PLATFORM_FEE = 4; // in permille of the price
const AUCTION_TIMEOUT = 18;
const DUTCH_START_HEIGHT = 23;
const DUTCH_START_PRICE = 24;
const DUTCH_PRICE_DROP = 25;
const DUTCH_RESERVE_PRICE = 26;
const TIMES_SOLD = 27;
const LAST_PAID_PLATFORM_FEE = 33;

const FOR_SALE = 1;
const FOR_AUCTION = 2;

const HEX_LENGTH = 16;
const ZERO = BigInt(0);

/** The memory consists of 64 bit values in little endian order */
function readValue(machineData: string, index: number) {
    const hex = machineData.slice(index * HEX_LENGTH, (index + 1) * HEX_LENGTH);
    if (hex.length < HEX_LENGTH) return ZERO;
    return BigInt("0x" + hex.match(/../g)!.reverse().join(""));
}

/**
 * Reads from the memory of an NFT contract whether it is for sale, and its current price
 */
export function getNftSale(machineData: string, height: number): NftSale {
    const read = (index: number) => readValue(machineData, index);
    const status = Number(read(STATUS));
    let price = read(CURRENT_PRICE);

    if (status === FOR_AUCTION) {
        // The upper half of a contract timestamp is the block height
        const endHeight = Number(read(AUCTION_TIMEOUT) >> BigInt(32));
        if (height >= endHeight) return {type: "auctionEnded"};
        return price > ZERO ? {type: "auction", pricePlanck: price.toString()} : {type: "none"};
    }

    if (status !== FOR_SALE) return {type: "none"};

    const dutchStartHeight = Number(read(DUTCH_START_HEIGHT));
    if (dutchStartHeight > 0) {
        // The contract updates the price of a dutch auction only when someone buys
        const blocks = BigInt(Math.max(height - dutchStartHeight, 0));
        const reservePrice = read(DUTCH_RESERVE_PRICE);
        price = read(DUTCH_START_PRICE) - blocks * read(DUTCH_PRICE_DROP);
        if (price < reservePrice) price = reservePrice;
    }

    return price > ZERO ? {type: "sale", pricePlanck: price.toString()} : {type: "none"};
}

/**
 * What the last buyer paid for an NFT, or null if it was never sold.
 * The contract does not keep the price itself: the current price changes with every new listing.
 * But it keeps the fee, that was paid for the last sale.
 */
export function getLastSalePrice(machineData: string): string | null {
    const read = (index: number) => readValue(machineData, index);
    const feePermille = read(PLATFORM_FEE);
    const paidFee = read(LAST_PAID_PLATFORM_FEE);
    if (read(TIMES_SOLD) === ZERO || feePermille === ZERO || paidFee === ZERO) return null;

    const thousand = BigInt(1000);
    const currentPrice = read(CURRENT_PRICE);
    // Not listed since, so this is the exact price. Otherwise some Planck may be missing by rounding
    if ((currentPrice * feePermille) / thousand === paidFee) return currentPrice.toString();
    return ((paidFee * thousand) / feePermille).toString();
}

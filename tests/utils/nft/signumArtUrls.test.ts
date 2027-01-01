import {expect, it} from "vitest";
import {getExploreUrl, getNftUrl, getOwnedNftsUrl} from "@/utils/nft/signumArtUrls";

it("links to signumart.io on mainnet", () => {
    expect(getNftUrl("7", false)).toBe("https://www.signumart.io/item/7");
    expect(getOwnedNftsUrl("42", false)).toBe("https://www.signumart.io/profile/42");
    expect(getExploreUrl(false)).toBe("https://www.signumart.io/explore");
});

it("links to test.signumart.io on testnet", () => {
    expect(getNftUrl("7", true)).toBe("https://test.signumart.io/item/7");
    expect(getOwnedNftsUrl("42", true)).toBe("https://test.signumart.io/profile/42");
    expect(getExploreUrl(true)).toBe("https://test.signumart.io/explore");
});

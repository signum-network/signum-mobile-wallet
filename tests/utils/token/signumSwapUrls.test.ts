import {expect, it} from "vitest";
import {getSwapTokensUrl, getSwapTokenUrl} from "@/utils/token/signumSwapUrls";

it("links to the tokens on signumswap.com, or its testnet version", () => {
    expect(getSwapTokensUrl(false)).toBe("https://www.signumswap.com/tokens");
    expect(getSwapTokenUrl("7", false)).toBe("https://www.signumswap.com/tokens/7");
    expect(getSwapTokenUrl("7", true)).toBe("https://test.signumswap.com/tokens/7");
    expect(getSwapTokensUrl(true)).toBe("https://test.signumswap.com/tokens");
});

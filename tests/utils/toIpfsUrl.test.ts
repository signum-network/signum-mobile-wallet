import {describe, expect, it} from "vitest";
import {toIpfsUrl} from "@/utils/toIpsUrl";

describe("toIpfsUrl", () => {
    it("is independent of any gateway", () => {
        expect(toIpfsUrl("abc")).toBe("ipfs://abc");
    });

    it.each([null, undefined, ""])("returns null for '%s'", (cid) => {
        expect(toIpfsUrl(cid)).toBeNull();
    });
});

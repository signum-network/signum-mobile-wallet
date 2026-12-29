import {describe, expect, it} from "vitest";
import {getIpfsCandidates, normalizeGateway} from "@/utils/ipfs/gateways";

const CID = "QmeAYLYjQHwXqysUTqroxRhkFVvWjqhG5WULaydcXWWGsf";
const GATEWAYS = ["https://a.io/ipfs", "https://b.io/ipfs"];

describe("normalizeGateway", () => {
    it.each([
        ["https://a.io/ipfs/", "https://a.io/ipfs"],
        [" https://a.io ", "https://a.io/ipfs"],
        ["https://A.io/ipfs?x=1#y", "https://a.io/ipfs"],
        ["https://a.io:8443/gw/ipfs", "https://a.io:8443/gw/ipfs"],
        ["http://a.io/ipfs", null],
        ["https://user:pw@a.io/ipfs", null],
        ["https://", null],
        ["https://a b.io", null],
        ["nonsense", null],
        ["", null],
    ])("turns '%s' into %s", (input, expected) => {
        expect(normalizeGateway(input)).toBe(expected);
    });
});

describe("getIpfsCandidates", () => {
    it("lists one url per gateway in order", () => {
        expect(getIpfsCandidates(`ipfs://${CID}`, GATEWAYS)).toEqual([
            `https://a.io/ipfs/${CID}`,
            `https://b.io/ipfs/${CID}`,
        ]);
    });

    it("supports paths below a cid", () => {
        expect(getIpfsCandidates(`ipfs://${CID}/art/1.png`, ["https://a.io/ipfs"])).toEqual([
            `https://a.io/ipfs/${CID}/art/1.png`,
        ]);
    });

    it.each([null, undefined, "", "ipfs://", "ipfs://../../x", `ipfs://${CID}/../x`, `ipfs://${CID}/a?b=c`, "https://evil.io/x"])(
        "ignores '%s'",
        (uri) => {
            expect(getIpfsCandidates(uri, GATEWAYS)).toEqual([]);
        }
    );
});

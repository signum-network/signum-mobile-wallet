import {describe, expect, it} from "vitest";
import {parseNftDescription} from "@/utils/nft/parseNftDescription";

const NOTHING = {name: null, imageCid: null, descriptorCid: null};

describe("parseNftDescription", () => {
    it("reads name, image and descriptor", () => {
        const description = '{"vs":1,"version":2,"types":["digital art"],"platform":"signumart.io","descriptor":"QmDescriptor","nm":"May 6th 1956","av":{"QmImage":"image/webp"},"ds":"May is watching"}';
        expect(parseNftDescription(description)).toEqual({
            name: "May 6th 1956",
            imageCid: "QmImage",
            descriptorCid: "QmDescriptor",
        });
    });

    it("reads older descriptions, which only refer to the descriptor", () => {
        expect(parseNftDescription('{"version":1,"descriptor":"QmDescriptor"}')).toEqual({
            ...NOTHING,
            descriptorCid: "QmDescriptor",
        });
    });

    it.each([undefined, "", "text", "null", "[]", '{"nm":5,"av":"x","descriptor":{}}', '{"nm":" ","av":{},"descriptor":""}', '{"av":null}'])(
        "finds nothing in '%s'",
        (description) => {
            expect(parseNftDescription(description)).toEqual(NOTHING);
        }
    );
});

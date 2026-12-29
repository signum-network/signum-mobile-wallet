import {describe, expect, it} from "vitest";
import {getThumbnailStatus} from "@/utils/nft/getThumbnailStatus";

const IMAGE = "ipfs://QmA";
const base = {isLoading: false, image: IMAGE, loadedImage: null, failedImage: null};

describe("getThumbnailStatus", () => {
    it("is loading without a gap from the metadata until the image arrived", () => {
        expect(getThumbnailStatus({...base, isLoading: true, image: null})).toBe("loading");
        expect(getThumbnailStatus(base)).toBe("loading");
        expect(getThumbnailStatus({...base, loadedImage: IMAGE})).toBe("loaded");
    });

    it("is missing only if there is no image or no gateway delivered it", () => {
        expect(getThumbnailStatus({...base, image: null})).toBe("missing");
        expect(getThumbnailStatus({...base, failedImage: IMAGE})).toBe("missing");
    });

    it("recovers when a later attempt succeeds", () => {
        expect(getThumbnailStatus({...base, failedImage: IMAGE, loadedImage: IMAGE})).toBe("loaded");
    });

    it("does not take over the result of another image", () => {
        expect(getThumbnailStatus({...base, loadedImage: "ipfs://QmB", failedImage: "ipfs://QmB"})).toBe("loading");
    });
});

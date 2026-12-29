import {beforeEach, describe, expect, it, vi} from "vitest";

vi.mock("@react-native-async-storage/async-storage", () => {
    const data = new Map<string, string>();
    return {
        default: {
            getItem: async (key: string) => data.get(key) ?? null,
            setItem: async (key: string, value: string) => void data.set(key, value),
            removeItem: async (key: string) => void data.delete(key),
        },
    };
});

import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";

const store = () => ipfsGatewayStore.getState();
const A = "https://a.io/ipfs";
const B = "https://b.io/ipfs";
const C = "https://c.io/ipfs";

describe("ipfsGatewayStore", () => {
    beforeEach(() => ipfsGatewayStore.setState({gateways: [A, B, C]}));

    it("adds a normalized gateway at the end", () => {
        expect(store().addGateway("https://x.io/")).toBe("added");
        expect(store().gateways).toEqual([A, B, C, "https://x.io/ipfs"]);
    });

    it("rejects an invalid gateway", () => {
        expect(store().addGateway("http://x.io")).toBe("invalid");
        expect(store().gateways).toEqual([A, B, C]);
    });

    it("rejects a duplicate that is only spelled differently", () => {
        expect(store().addGateway("https://b.io/ipfs/")).toBe("duplicate");
        expect(store().gateways).toEqual([A, B, C]);
    });

    it("moves gateways up and down", () => {
        store().moveGateway(C, -1);
        expect(store().gateways).toEqual([A, C, B]);
        store().moveGateway(A, 1);
        expect(store().gateways).toEqual([C, A, B]);
    });

    it("ignores moves beyond the ends and of unknown gateways", () => {
        store().moveGateway(A, -1);
        store().moveGateway(C, 1);
        store().moveGateway("https://x.io/ipfs", -1);
        expect(store().gateways).toEqual([A, B, C]);
    });

    it("removes gateways but keeps the last one", () => {
        store().removeGateway(B);
        expect(store().gateways).toEqual([A, C]);
        store().removeGateway(A);
        store().removeGateway(C);
        expect(store().gateways).toEqual([C]);
    });

    it("offers several gateways again after a reset", () => {
        ipfsGatewayStore.setState({gateways: [A]});
        store().reset();
        expect(store().gateways).not.toContain(A);
        expect(store().gateways.length).toBeGreaterThan(1);
    });
});

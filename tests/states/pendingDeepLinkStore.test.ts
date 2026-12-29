import {beforeEach, describe, expect, it} from "vitest";
import {type DeepLink, getDeepLinkTarget, pendingDeepLinkStore} from "@/states/pendingDeepLinkStore";

const signLink = (transactionBytes: string): DeepLink => ({
    action: "sign",
    params: {transactionBytes, callbackUrl: `https://${transactionBytes}.example`, nodeHost: `https://node-${transactionBytes}.example`},
});

const store = () => pendingDeepLinkStore.getState();
const receive = (link: DeepLink) => {
    store().setPendingDeepLink(link);
    return store().pendingDeepLink!;
};

describe("pendingDeepLinkStore", () => {
    beforeEach(() => pendingDeepLinkStore.setState({pendingDeepLink: null}));

    it("replaces the whole request, including callback and node", () => {
        receive(signLink("a"));
        expect(receive(signLink("b"))).toMatchObject(signLink("b"));
    });

    it("treats the same link opened twice as separate requests", () => {
        const first = receive(signLink("a"));
        const second = receive(signLink("a"));
        expect(second.id).not.toBe(first.id);
    });

    it("clears the current request", () => {
        store().clearPendingDeepLink(receive(signLink("a")).id);
        expect(store().pendingDeepLink).toBeNull();
    });

    it("does not let an older request clear or complete a newer one", () => {
        const older = receive(signLink("a"));
        const newer = receive(signLink("b"));
        store().completePendingDeepLink(older.id, "123");
        store().clearPendingDeepLink(older.id);
        expect(store().pendingDeepLink).toEqual(newer);
    });

    it("remembers that a request was broadcast, but starts a new one without it", () => {
        store().completePendingDeepLink(receive(signLink("a")).id, "123");
        expect(store().pendingDeepLink?.transactionId).toBe("123");
        expect(receive(signLink("a")).transactionId).toBeUndefined();
    });
});

describe("getDeepLinkTarget", () => {
    const request = "/dashboard/deeplink";
    const send = "/dashboard/overview/send";

    it.each([
        ["/dashboard/overview", "sign", request],
        ["/", "connect", request],
        [request, "sign", null],
        [request, "connect", null],
        [request, "pay", send],
        [send, "pay", send],
    ] as const)("%s, %s -> %s", (current, action, expected) => {
        expect(getDeepLinkTarget(current, action)).toBe(expected);
    });
});

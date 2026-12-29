import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {startGatewayWalk} from "@/utils/ipfs/gatewayWalk";
import {createSlots} from "@/utils/ipfs/slots";

const A = "https://a.io/ipfs/x";
const B = "https://b.io/ipfs/x";

const start = (options: Partial<Parameters<typeof startGatewayWalk>[0]> = {}) => {
    const shown: string[] = [];
    const onFail = vi.fn();
    const walk = startGatewayWalk({
        candidates: [A, B],
        isCached: async () => false,
        acquireSlot: createSlots(4),
        onShow: (uri) => shown.push(uri),
        onFail,
        ...options,
    });
    return {walk, shown, onFail};
};
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("startGatewayWalk", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("tries the next gateway after an error and fails after the last one", async () => {
        const {walk, shown, onFail} = start();
        await settle();
        expect(shown).toEqual([A]);
        walk.failed(A);
        expect(shown).toEqual([A, B]);
        expect(onFail).not.toHaveBeenCalled();
        walk.failed(B);
        expect(onFail).toHaveBeenCalledTimes(1);
    });

    it("ignores a late error of a gateway that was already given up", async () => {
        const {walk, shown, onFail} = start();
        await settle();
        walk.failed(A);
        walk.failed(A);
        expect(shown).toEqual([A, B]);
        expect(onFail).not.toHaveBeenCalled();
    });

    it("prefers a gateway whose image is cached, but recovers if that image is broken", async () => {
        const {walk, shown} = start({isCached: async (uri) => uri === B});
        await settle();
        expect(shown).toEqual([B]);
        walk.failed(B);
        expect(shown).toEqual([B, A]);
    });

    it("loads even if the cache cannot be read", async () => {
        const {shown} = start({isCached: async () => { throw new Error("no cache"); }});
        await settle();
        expect(shown).toEqual([A]);
    });

    it("moves on after 10 seconds without an answer", async () => {
        const {shown} = start();
        await settle();
        await vi.advanceTimersByTimeAsync(9_999);
        expect(shown).toEqual([A]);
        await vi.advanceTimersByTimeAsync(1);
        expect(shown).toEqual([A, B]);
    });

    it("lets a slow gateway finish as long as data arrives", async () => {
        const {walk, shown} = start();
        await settle();
        await vi.advanceTimersByTimeAsync(8_000);
        walk.progressed(A);
        await vi.advanceTimersByTimeAsync(8_000);
        expect(shown).toEqual([A]);
        walk.loaded(A);
        await vi.advanceTimersByTimeAsync(60_000);
        expect(shown).toEqual([A]);
    });

    it("keeps waiting for the last gateway, without blocking other images", async () => {
        const acquireSlot = createSlots(1);
        const first = start({candidates: [A], acquireSlot});
        const second = start({candidates: [B], acquireSlot});
        await settle();
        expect(second.shown).toEqual([]);
        await vi.advanceTimersByTimeAsync(10_000);
        expect(first.onFail).not.toHaveBeenCalled();
        expect(second.shown).toEqual([B]);
    });

    it("does not count the time spent waiting for a slot", async () => {
        const acquireSlot = createSlots(1);
        const first = start({acquireSlot});
        const second = start({acquireSlot});
        await settle();
        first.walk.progressed(A);
        await vi.advanceTimersByTimeAsync(9_000);
        first.walk.loaded(A);
        await vi.advanceTimersByTimeAsync(9_000);
        expect(second.shown).toEqual([A]);
    });

    it("frees its slot and stays silent once stopped", async () => {
        const acquireSlot = createSlots(1);
        const first = start({acquireSlot});
        const second = start({acquireSlot});
        await settle();
        first.walk.stop();
        expect(second.shown).toEqual([A]);
        await vi.advanceTimersByTimeAsync(20_000);
        expect(first.shown).toEqual([A]);
        expect(first.onFail).not.toHaveBeenCalled();
    });

    it("fails without candidates, but never before the caller is ready", async () => {
        const {onFail} = start({candidates: []});
        expect(onFail).not.toHaveBeenCalled();
        await settle();
        expect(onFail).toHaveBeenCalledTimes(1);
    });
});

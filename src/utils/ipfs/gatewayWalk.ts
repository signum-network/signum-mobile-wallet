import {PUBLIC_IPFS_GATEWAY_TIMEOUT} from "@/types/constants";
import type {createSlots} from "./slots";

interface Options {
    candidates: string[]; // One url per gateway, in the order to be tried
    isCached: (uri: string) => Promise<boolean>;
    acquireSlot: ReturnType<typeof createSlots>;
    onShow: (uri: string) => void; // Load this url now
    onFail: () => void; // No gateway delivered the image. Never called synchronously at the start
}

async function putCachedFirst(candidates: string[], isCached: Options["isCached"]) {
    for (const uri of candidates) {
        if (await isCached(uri).catch(() => false)) {
            return [uri, ...candidates.filter((candidate) => candidate !== uri)];
        }
    }
    return candidates;
}

/**
 * Decides which gateway an image is loaded from, and when to move on to the next one.
 * The caller reports what happens to the url it got through onShow.
 */
export function startGatewayWalk({candidates, isCached, acquireSlot, onShow, onFail}: Options) {
    let queue: string[] = [];
    let current: string | undefined;
    let isStopped = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let releaseSlot: (() => void) | undefined;

    const stop = () => {
        isStopped = true;
        clearTimeout(timeoutId);
        releaseSlot?.();
    };

    const waitForAnswer = () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            // Nothing is won by giving up on the last gateway, but others should not wait for it
            if (queue.length) showNext();
            else releaseSlot?.();
        }, PUBLIC_IPFS_GATEWAY_TIMEOUT);
    };

    const showNext = () => {
        current = queue.shift();
        if (!current) {
            stop();
            onFail();
            return;
        }
        waitForAnswer();
        onShow(current);
    };

    void putCachedFirst(candidates, isCached).then((ordered) => {
        if (isStopped) return;
        queue = [...ordered];
        releaseSlot = acquireSlot(showNext);
        if (isStopped) releaseSlot(); // failed right away
    });

    const isRelevant = (uri: string) => !isStopped && uri === current;

    return {
        stop,
        loaded: (uri: string) => {
            if (isRelevant(uri)) stop();
        },
        progressed: (uri: string) => {
            if (isRelevant(uri)) waitForAnswer();
        },
        failed: (uri: string) => {
            if (isRelevant(uri)) showNext();
        },
    };
}

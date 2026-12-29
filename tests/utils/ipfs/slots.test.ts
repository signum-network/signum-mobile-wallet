import {expect, it} from "vitest";
import {createSlots} from "@/utils/ipfs/slots";

it("runs only as many tasks at once as there are slots, the rest in order", () => {
    const acquire = createSlots(2);
    const started: string[] = [];
    const releaseA = acquire(() => started.push("a"));
    acquire(() => started.push("b"));
    acquire(() => started.push("c"));
    acquire(() => started.push("d"));
    expect(started).toEqual(["a", "b"]);
    releaseA();
    releaseA(); // must not free a second slot
    expect(started).toEqual(["a", "b", "c"]);
});

it("skips tasks that were given up while waiting", () => {
    const acquire = createSlots(1);
    const started: string[] = [];
    const releaseA = acquire(() => started.push("a"));
    const giveUpB = acquire(() => started.push("b"));
    acquire(() => started.push("c"));
    giveUpB();
    releaseA();
    expect(started).toEqual(["a", "c"]);
});

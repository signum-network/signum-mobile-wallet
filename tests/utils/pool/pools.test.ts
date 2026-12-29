import {describe, expect, it} from "vitest";
import {getTargetIssue, parsePools, toMiningTarget} from "@/utils/pool/pools";

const nam = {id: "nam", name: "nam", url: "https://p.net", accountId: "11055356809051900004"};
const listed = {...nam, enabled: true};
const parse = (...mainnet: unknown[]) => parsePools({mainnet, testnet: []}, "mainnet").map(({id}) => id);

describe("parsePools", () => {
    it("reads pools and keeps the account id as is", () =>
        expect(parsePools({mainnet: [listed], testnet: []}, "mainnet")).toEqual([nam]));

    it("reads the given network only", () =>
        expect(parsePools({mainnet: [listed], testnet: []}, "testnet")).toEqual([]));

    it.each([
        {...listed, enabled: false},
        {...listed, accountId: undefined},
        {...listed, accountId: 110553568090519},
        {...listed, accountId: "S-S456"},
        {...listed, accountId: "0"},
        {...listed, name: " "},
        {...listed, url: "http://localhost:8000"},
        {...listed, url: "nonsense"},
        null,
        "x",
    ])("drops %j, but keeps the others", (bad) =>
        expect(parse(bad, {...listed, id: "ok"})).toEqual(["ok"]));

    it("keeps http pools", () =>
        expect(parse({...listed, url: "http://pool.btfg.space"})).toEqual(["nam"]));

    it.each([null, {}, {mainnet: {}}])("throws for %j", (data) =>
        expect(() => parsePools(data, "mainnet")).toThrow());
});

describe("toMiningTarget", () => {
    it.each([
        ["1", {kind: "solo"}],
        [nam.accountId, {kind: "pool", pool: nam}],
        ["2", {kind: "account", accountId: "2"}],
    ])("classifies recipient %s", (recipientId, expected) =>
        expect(toMiningTarget("1", recipientId, [nam])).toEqual(expected));
});

describe("getTargetIssue", () => {
    it.each([
        [{accountId: "2", publicKey: "aa"}, "current"],
        [{accountId: "0", publicKey: "aa"}, "burn"],
        [{accountId: "3"}, "noPublicKey"],
        // the node reports this key for smart contracts
        [{accountId: "3", publicKey: "0".repeat(64)}, "noPublicKey"],
        [{accountId: "3", publicKey: "aa"}, null],
    ])("finds the issue of %j", (target, issue) => expect(getTargetIssue(target, "2")).toBe(issue));
});

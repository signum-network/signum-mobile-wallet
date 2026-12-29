import {expect, it} from "vitest";
import {getOwnedNftsStatus} from "@/utils/nft/getOwnedNftsStatus";

const FETCHING = {hasData: false, isError: false, isPaused: false, hasNode: true};

it.each([
    ["loading", "the request is running", {}],
    ["error", "the request failed", {isError: true}],
    ["error", "the phone is offline", {isPaused: true}],
    ["error", "no node is available", {hasNode: false}],
    ["ready", "data arrived", {hasData: true}],
    ["ready", "only the refresh of existing data failed", {hasData: true, isError: true, hasNode: false}],
] as const)("is %s if %s", (expected, _case, state) => {
    expect(getOwnedNftsStatus({...FETCHING, ...state})).toBe(expected);
});

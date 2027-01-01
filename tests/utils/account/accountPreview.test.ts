import {describe, expect, it} from "vitest";
import {Crypto} from "@signumjs/crypto";
import {NodeJSCryptoAdapter} from "@signumjs/crypto/adapters";
import {AccountType} from "@/types/account";
import {
    getPreviewStatus,
    isResolvable,
    isUnknownAccountError,
    previewAccountId,
    suggestWalletName,
} from "@/utils/account/accountPreview";

// the app does this at startup with its native adapter
Crypto.init(new NodeJSCryptoAdapter());

describe("previewAccountId", () => {
    it("derives a different id for a mistyped seed", () => {
        const id = previewAccountId(AccountType.mnemonic, "some seed");
        expect(id).toMatch(/^\d+$/);
        expect(previewAccountId(AccountType.mnemonic, "some sead")).not.toBe(id);
    });

    it("ignores surrounding spaces of a seed", () => {
        const id = previewAccountId(AccountType.mnemonic, "some seed");
        expect(id).not.toBeNull();
        expect(previewAccountId(AccountType.mnemonic, " some seed ")).toBe(id);
    });

    it("returns null for an empty seed", () => {
        expect(previewAccountId(AccountType.mnemonic, "  ")).toBeNull();
    });

    it("reads addresses, but not aliases, for watch-only accounts", () => {
        expect(previewAccountId(AccountType.watchOnly, " S-RANK-AYKR-LJBJ-F864G ")).toBe("15494782160211780241");
        expect(previewAccountId(AccountType.watchOnly, "ohager")).toBeNull();
        expect(previewAccountId(AccountType.watchOnly, "")).toBeNull();
    });
});

describe("isResolvable", () => {
    it("skips empty, short and burn inputs", () => {
        expect(["", "0", "12"].some(isResolvable)).toBe(false);
        expect(isResolvable("123")).toBe(true);
    });
});

describe("isUnknownAccountError", () => {
    it("separates unknown accounts from node failures", () => {
        expect(isUnknownAccountError(new Error("unknownAccount"))).toBe(true);
        expect(isUnknownAccountError(new Error("incorrectAccount"))).toBe(true);
        expect(isUnknownAccountError(new Error("Network request failed"))).toBe(false);
        expect(isUnknownAccountError(null)).toBe(false);
    });
});

describe("getPreviewStatus", () => {
    const settled = {
        input: "123",
        debouncedInput: "123",
        hasAccount: false,
        isPending: false,
        isPaused: false,
        error: null as unknown,
    };

    it.each([
        ["idle", {input: "", debouncedInput: ""}],
        ["checking", {input: "1234", hasAccount: true}], // result belongs to the previous input
        ["checking", {isPending: true}],
        ["unreachable", {isPending: true, isPaused: true}],
        ["found", {hasAccount: true}],
        ["notFound", {}], // unresolved alias
        ["notFound", {error: new Error("unknownAccount")}],
        ["unreachable", {error: new Error("Network request failed")}],
    ])("is %s for %o", (status, change) => {
        expect(getPreviewStatus({...settled, ...change})).toBe(status);
    });
});

describe("suggestWalletName", () => {
    it("keeps the current name while checking", () => {
        expect(suggestWalletName("checking", "")).toBeNull();
    });

    it("drops a name that belonged to an earlier input", () => {
        expect(suggestWalletName("notFound", "")).toBe("");
        expect(suggestWalletName("unreachable", "")).toBe("");
        expect(suggestWalletName("idle", "")).toBe("");
    });

    it("suggests the found name, shortened to 30 characters", () => {
        expect(suggestWalletName("found", " Alice ")).toBe("Alice");
        expect(suggestWalletName("found", "a".repeat(31))).toBe(`${"a".repeat(30)}…`);
    });
});

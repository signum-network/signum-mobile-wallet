import {beforeEach, describe, expect, it, vi} from "vitest";
import type {LedgerServiceContext} from "@/services/ledgerService/ledgerServiceContext";
import {AccountInstanceService} from "@/services/ledgerService/accountService/AccountInstanceService";

const account = {
    getRewardRecipient: vi.fn(),
    getUnconfirmedAccountTransactions: vi.fn(),
    getAccountTransactionsFromSender: vi.fn(),
    setRewardRecipient: vi.fn(),
};
const service = new AccountInstanceService("1", {ledger: {account}} as unknown as LedgerServiceContext);

const assignTo = (recipient: string) => ({type: 20, subtype: 0, sender: "1", recipient});

const respond = ({unconfirmed = [], confirmed = []}: {unconfirmed?: object[]; confirmed?: object[]}) => {
    account.getRewardRecipient.mockResolvedValue({rewardRecipient: "2"});
    account.getUnconfirmedAccountTransactions.mockResolvedValue({unconfirmedTransactions: unconfirmed});
    account.getAccountTransactionsFromSender.mockResolvedValue({transactions: confirmed});
};

describe("reward assignment", () => {
    beforeEach(() => {
        Object.values(account).forEach((mock) => mock.mockReset());
    });

    it.each([
        ["no assignments", {}, null],
        ["an assignment that applies", {confirmed: [assignTo("2")]}, null],
        ["a confirmed assignment that does not apply yet", {confirmed: [assignTo("3")]}, "3"],
        ["an unconfirmed assignment", {unconfirmed: [assignTo("4")], confirmed: [assignTo("2")]}, "4"],
        ["an unconfirmed assignment of another account", {unconfirmed: [{...assignTo("1"), sender: "9"}]}, null],
        ["an unconfirmed commitment", {unconfirmed: [{type: 20, subtype: 1, sender: "1"}]}, null],
    ])("finds the pending change for %s", async (_name, transactions, pendingRecipientId) => {
        respond(transactions);
        await expect(service.fetchRewardAssignment()).resolves.toEqual({recipientId: "2", pendingRecipientId});
    });

    it("asks for own assignments only", async () => {
        respond({});
        await service.fetchRewardAssignment();
        expect(account.getAccountTransactionsFromSender).toHaveBeenCalledWith(
            expect.objectContaining({senderId: "1", type: 20, subtype: 0, firstIndex: 0, lastIndex: 0})
        );
    });

    it.each([
        "getRewardRecipient",
        "getUnconfirmedAccountTransactions",
        "getAccountTransactionsFromSender",
    ] as const)("rejects if %s fails", async (failing) => {
        respond({});
        account[failing].mockRejectedValue(new Error("node down"));
        await expect(service.fetchRewardAssignment()).rejects.toThrow("node down");
    });

    it("signs the assignment", async () => {
        account.setRewardRecipient.mockResolvedValue({transaction: "77"});
        await expect(service.joinPool({
            recipientId: "3", feePlanck: "1000000", publicKey: "pub", signPrivateKey: "priv",
        })).resolves.toBe("77");
        expect(account.setRewardRecipient).toHaveBeenCalledWith({
            recipientId: "3", feePlanck: "1000000", senderPublicKey: "pub", senderPrivateKey: "priv",
        });
    });
});

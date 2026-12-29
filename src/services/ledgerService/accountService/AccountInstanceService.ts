import {
  TransactionMiningSubtype,
  TransactionType,
  type GetAccountTransactionsArgs,
  type TransactionId,
} from "@signumjs/core";
import type { RewardAssignment } from "@/types/pool";
import type { LedgerServiceContext } from "../ledgerServiceContext";
import { LedgerSubService } from "../ledgerSubService";
import { handleError } from "../handleError";

export class AccountInstanceService extends LedgerSubService {
  constructor(private accountId: string, context: LedgerServiceContext) {
    super(context);
  }

  fetchTransactions({
    firstIndex,
    lastIndex,
    includeIndirect,
  }: Omit<GetAccountTransactionsArgs, "accountId">) {
    return handleError(async () =>
      this.context.ledger.account.getAccountTransactions({
        accountId: this.accountId,
        firstIndex,
        lastIndex,
        includeIndirect,
      })
    );
  }

  fetchPendingTransactions(includeIndirect?: boolean) {
    return handleError(async () =>
      this.context.ledger.account.getUnconfirmedAccountTransactions(
        this.accountId,
        includeIndirect
      )
    );
  }

  fetchTransactionDistributionAmount(transactionId: string) {
    return handleError(async () =>
      this.context.ledger.transaction.getDistributionAmountsFromTransaction(
        transactionId,
        this.accountId
      )
    );
  }

  fetchLastBlockFound() {
    return handleError(async () =>
      this.context.ledger.account
        .getAccountBlocks({
          accountId: this.accountId,
          firstIndex: 0,
          lastIndex: 0,
          includeTransactions: false,
        })
        .then((data) => data.blocks[0] ?? undefined)
    );
  }

  fetchLastAddCommitmentTransaction() {
    return handleError(async () =>
      this.context.ledger.account
        .getAccountTransactions({
          accountId: this.accountId,
          firstIndex: 0,
          lastIndex: 0,
          type: 20, // Mining-related transactions
          subtype: 1, // Add commitment sub-type
        })
        .then((data) => data.transactions[0] ?? undefined)
    );
  }

  /**
   * An assignment takes effect some blocks after its confirmation. Until then the node
   * reports the previous recipient, so the new one is read from the latest assignment.
   */
  fetchRewardAssignment(): Promise<RewardAssignment> {
    const type = TransactionType.Mining;
    const subtype = TransactionMiningSubtype.RewardRecipientAssignment;

    return handleError(async () => {
      const { account } = this.context.ledger;
      const [{ rewardRecipient }, { unconfirmedTransactions }, { transactions }] =
        await Promise.all([
          account.getRewardRecipient(this.accountId),
          account.getUnconfirmedAccountTransactions(this.accountId),
          account.getAccountTransactionsFromSender({
            senderId: this.accountId,
            type,
            subtype,
            firstIndex: 0,
            lastIndex: 0,
          }),
        ]);

      const unconfirmed = unconfirmedTransactions.find(
        (tx) =>
          tx.type === type &&
          tx.subtype === subtype &&
          tx.sender === this.accountId
      );
      const latestRecipient = (unconfirmed ?? transactions[0])?.recipient;

      return {
        recipientId: rewardRecipient,
        pendingRecipientId:
          latestRecipient && latestRecipient !== rewardRecipient
            ? latestRecipient
            : null,
      };
    });
  }

  joinPool({
    recipientId,
    feePlanck,
    publicKey,
    signPrivateKey,
  }: {
    recipientId: string;
    feePlanck: string;
    publicKey: string;
    signPrivateKey: string;
  }): Promise<string> {
    return handleError(async () => {
      const confirmation = await this.context.ledger.account.setRewardRecipient({
        recipientId,
        feePlanck,
        senderPublicKey: publicKey,
        senderPrivateKey: signPrivateKey,
      });
      // signed with the private key, so it is never an unsigned transaction
      return (confirmation as TransactionId).transaction;
    });
  }
}

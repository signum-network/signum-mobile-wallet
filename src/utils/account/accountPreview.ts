import { Address } from "@signumjs/core";
import { generateSignKeys } from "@signumjs/crypto";
import { AccountType } from "@/types/account";

export type PreviewStatus =
  | "idle"
  | "checking"
  | "found"
  | "notFound"
  | "unreachable";

/**
 * Account ID the input leads to, derived without any network access.
 * Null if there is nothing to derive, e.g. for an alias.
 */
export const previewAccountId = (
  type: AccountType,
  input: string
): string | null => {
  const value = input.trim();
  if (!value) return null;

  try {
    if (type === AccountType.mnemonic) {
      const { publicKey } = generateSignKeys(value);
      return Address.fromPublicKey(publicKey).getNumericId();
    }
    return Address.create(value).getNumericId();
  } catch {
    return null;
  }
};

export const isResolvable = (input: string): boolean =>
  input.length > 2 && input !== "0";

export const isUnknownAccountError = (error: unknown): boolean =>
  error instanceof Error &&
  (error.message === "unknownAccount" || error.message === "incorrectAccount");

interface PreviewStatusArgs {
  input: string;
  debouncedInput: string;
  hasAccount: boolean;
  isPending: boolean;
  isPaused: boolean;
  error: unknown;
}

export const getPreviewStatus = ({
  input,
  debouncedInput,
  hasAccount,
  isPending,
  isPaused,
  error,
}: PreviewStatusArgs): PreviewStatus => {
  if (!isResolvable(input)) return "idle";
  // the lookup result still belongs to the previous input
  if (input !== debouncedInput) return "checking";
  if (hasAccount) return "found";
  if (error) return isUnknownAccountError(error) ? "notFound" : "unreachable";
  // react-query pauses instead of failing while the device is offline
  if (isPaused) return "unreachable";
  return isPending ? "checking" : "notFound";
};

const MAX_WALLET_NAME_LENGTH = 30;

/**
 * Wallet name to fill in for the current input, or null to leave it as is.
 * Empty clears a name that was filled in for a previous input.
 */
export const suggestWalletName = (
  status: PreviewStatus,
  foundName: string
): string | null => {
  if (status === "checking") return null;
  const name = foundName.trim();
  return name.length > MAX_WALLET_NAME_LENGTH
    ? `${name.slice(0, MAX_WALLET_NAME_LENGTH)}…`
    : name;
};

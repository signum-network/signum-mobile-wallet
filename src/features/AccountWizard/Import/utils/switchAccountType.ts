import type { UseFormReturn } from "react-hook-form";
import type { AccountType } from "@/types/account";
import type { AccountImport } from "./types";

type Form = Pick<UseFormReturn<AccountImport>, "setValue">;

/**
 * The input must be cleared BEFORE the type changes. Otherwise a seed phrase
 * counts as watch-only input for a moment and is looked up as alias on the node.
 */
export const switchAccountType = (form: Form, type: AccountType) => {
  form.setValue("account", "");
  form.setValue("isAccountValid", false);
  form.setValue("mnemonicAccountAgreement", false);
  form.setValue("type", type);
};

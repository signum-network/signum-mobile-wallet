import {describe, expect, it} from "vitest";
import {createFormControl} from "react-hook-form";
import {AccountType} from "@/types/account";
import type {AccountImport} from "@/features/AccountWizard/Import/utils/types";
import {switchAccountType} from "@/features/AccountWizard/Import/utils/switchAccountType";

describe("switchAccountType", () => {
    it("never exposes the seed as watch-only input, which would be looked up on the node", () => {
        const form = createFormControl<AccountImport>({
            defaultValues: {
                type: AccountType.mnemonic,
                account: "",
                isAccountValid: false,
                walletName: "",
                mnemonicAccountAgreement: false,
            },
        });
        form.setValue("account", "MySecretPass123");
        form.setValue("mnemonicAccountAgreement", true);

        // everything a rendered screen would get to see
        const snapshots: Partial<AccountImport>[] = [];
        form.watch((values) => {
            snapshots.push({...values});
        });
        switchAccountType(form, AccountType.watchOnly);

        const watchOnly = snapshots.filter(({type}) => type === AccountType.watchOnly);
        expect(watchOnly.length).toBeGreaterThan(0);
        expect(watchOnly.map(({account}) => account)).toEqual(watchOnly.map(() => ""));
        expect(snapshots.at(-1)).toMatchObject({
            type: AccountType.watchOnly,
            account: "",
            mnemonicAccountAgreement: false,
        });
    });
});

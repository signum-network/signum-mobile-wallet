import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useQuery} from "@tanstack/react-query";
import {Address} from "@signumjs/core";
import {isResolvable, isUnknownAccountError} from "@/utils/account/accountPreview";

/**
 * Tries to resolve various input strings to account
 * Supports: numeric IDs, Reed-Solomon addresses, and aliases (SRC-47)
 * @param accountString
 */
export const useQueryAccountResolver = (accountString: string) => {
    const {currentNetwork} = useNodeHostStore()
    const {ledgerService} = useLedgerService()
    const {data: account, isLoading, isPending, fetchStatus, error} = useQuery({
            queryKey: ['resolveAccount', accountString, currentNetwork],
            queryFn: async () => {
                if (!ledgerService) return null;

                // check if account string is a valid address
                // if not, try to check as alias
                let resolvedAccountId = "";
                let aliasName = "";
                try {
                    resolvedAccountId = Address.create(accountString).getNumericId()

                } catch {
                    try {
                        resolvedAccountId = await ledgerService.alias.resolveAliasToAccountId(accountString)
                        aliasName = accountString;
                    } catch {
                        // noop
                    }
                }
                if (resolvedAccountId === "") return null;
                const account = await ledgerService.account.fetchAccount(resolvedAccountId)
                return {...account, aliasName}
            },
            enabled: isResolvable(accountString) && Boolean(ledgerService),
            // an unknown account stays unknown, so only retry node failures
            retry: (failureCount, error) => !isUnknownAccountError(error) && failureCount < 1,
        }
    )

    return {account, isLoading, isPending, isPaused: fetchStatus === "paused", error}
}

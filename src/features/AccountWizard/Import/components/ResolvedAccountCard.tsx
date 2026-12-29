import { useEffect, useMemo } from "react";
import { ActivityIndicator, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useFormContext } from "react-hook-form";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text } from "@/components/Text";
import { Card } from "@/components/Card";
import HashIconNativeSVG from "@/components/Account/Avatar/HashIconNativeSVG";
import type { AccountImport } from "../utils/types";
import { AccountType } from "@/types/account";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useQueryAccountResolver } from "@/hooks/useQueryAccountResolver";
import { asRSAddress } from "@/utils/account/asRSAddress";
import {
  getPreviewStatus,
  previewAccountId,
} from "@/utils/account/accountPreview";

const LOOKUP_DELAY_MS = 600;
const MAX_NAME_LENGTH = 30;

export const ResolvedAccountCard = () => {
  const { t } = useTranslation();
  const { iconColor } = useAppTheme();
  const { watch, setValue, formState } = useFormContext<AccountImport>();

  const type = watch("type");
  const account = watch("account") ?? "";
  const isMnemonic = type === AccountType.mnemonic;

  // Track if user already edited wallet name
  const isWalletNameDirty = formState.dirtyFields.walletName;

  const derivedAccountId = useMemo(
    () => previewAccountId(type, account),
    [type, account]
  );

  // Only watch-only input is passed on as typed (alias), never a seed phrase
  const lookupInput = derivedAccountId ?? (isMnemonic ? "" : account.trim());
  const debouncedInput = useDebouncedValue(lookupInput, LOOKUP_DELAY_MS);
  const {
    account: resolvedAccount,
    isPending,
    isPaused,
    error,
  } = useQueryAccountResolver(debouncedInput);

  const status = getPreviewStatus({
    input: lookupInput,
    debouncedInput,
    hasAccount: Boolean(resolvedAccount),
    isPending,
    isPaused,
    error,
  });

  const foundAccount = status === "found" ? resolvedAccount : null;
  const foundName = (foundAccount?.aliasName || foundAccount?.name || "").trim();

  useEffect(() => {
    // Do not overwrite if user already typed something
    if (isWalletNameDirty) return;
    if (status === "checking" || status === "unreachable") return;

    // An empty name also clears the one filled in for a previous input
    const walletName =
      foundName.length > MAX_NAME_LENGTH
        ? `${foundName.slice(0, MAX_NAME_LENGTH)}…`
        : foundName;
    setValue("walletName", walletName, {
      shouldValidate: false,
      shouldDirty: false,
    });
  }, [status, foundName, isWalletNameDirty, setValue]);

  if (status === "idle") return null;

  const accountId = derivedAccountId ?? foundAccount?.account;

  return (
    <Card>
      {accountId && (
        <View className="flex flex-row items-center gap-3 w-full">
          <HashIconNativeSVG seed={accountId} size={48} />
          <Text size="large" className="font-bold flex-1">
            {asRSAddress(accountId)}
          </Text>
        </View>
      )}

      <View className="flex flex-row items-center gap-2 w-full">
        {status === "checking" && (
          <>
            <ActivityIndicator size="small" color={iconColor.muted} />
            <Text color="muted" className="flex-1">
              {t("accountWizard.importAccount.importAccountChecking")}
            </Text>
          </>
        )}
        {status === "found" && (
          <>
            <Ionicons name="checkmark-circle" size={20} color={iconColor.green} />
            <Text color="success" className="flex-1">
              {t("accountWizard.importAccount.importAccountFound")}
            </Text>
          </>
        )}
        {status === "notFound" && (
          <>
            <Ionicons name="warning" size={20} color={iconColor.red} />
            <Text color="error" className="flex-1">
              {t(
                isMnemonic
                  ? "accountWizard.importAccount.importAccountNotFound"
                  : "accountDoesNotExists"
              )}
            </Text>
          </>
        )}
        {status === "unreachable" && (
          <>
            <Ionicons name="cloud-offline" size={20} color={iconColor.muted} />
            <Text color="muted" className="flex-1">
              {t("nodeUnavailable")}
            </Text>
          </>
        )}
      </View>

      {foundAccount?.name && (
        <Text color="primary">
          {t("accountWizard.importAccount.importAccountResolvedName", {
            name: foundAccount.name,
          })}
        </Text>
      )}

      {accountId && (
        <Text color="muted">
          {t("accountWizard.importAccount.importAccountResolvedAddressHint")}
        </Text>
      )}
    </Card>
  );
};

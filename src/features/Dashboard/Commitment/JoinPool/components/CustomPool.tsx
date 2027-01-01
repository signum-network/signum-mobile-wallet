import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { useTranslation } from "react-i18next";
import { CameraDialog } from "@/components/CameraDialog";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";
import { TextInput } from "@/components/TextInput";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useQueryAccountResolver } from "@/hooks/useQueryAccountResolver";
import type { TargetIssue } from "@/types/pool";
import { getPreviewStatus } from "@/utils/account/accountPreview";
import { asRSAddress } from "@/utils/account/asRSAddress";
import { getTargetIssue } from "@/utils/pool/pools";
import { TargetRow } from "./TargetRow";

export const ISSUE_TEXTS: Record<TargetIssue, string> = {
  current: "pool.alreadyCurrent",
  burn: "pool.burn",
  noPublicKey: "pool.noPublicKey",
};

interface Props {
  currentRecipientId: string;
  selectedId: string | null;
  /** Null as soon as the input changes */
  onSelect: (accountId: string | null) => void;
}

export const CustomPool = ({
  currentRecipientId,
  selectedId,
  onSelect,
}: Props) => {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const input = text.trim();
  const debouncedInput = useDebouncedValue(input, 500, "");
  const { account, isPending, isPaused, error } =
    useQueryAccountResolver(debouncedInput);

  const status = getPreviewStatus({
    input,
    debouncedInput,
    hasAccount: !!account,
    isPending,
    isPaused,
    error,
  });

  const found = status === "found" && account ? account : null;
  const issue =
    found &&
    getTargetIssue(
      { accountId: found.account, publicKey: found.publicKey },
      currentRecipientId
    );

  const changeText = (value: string) => {
    setText(value);
    onSelect(null);
  };

  return (
    <Card>
      <Text size="large" className="font-medium">
        {t("pool.custom")}
      </Text>

      <TextInput
        value={text}
        onChangeText={changeText}
        placeholder={t("pool.customDescription")}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
      />

      <CameraDialog
        expected="address"
        onCodeScanned={({ data }) => changeText(data)}
      />

      {status === "checking" && <ActivityIndicator />}
      {status === "notFound" && (
        <Text color="error">{t("pool.notFound")}</Text>
      )}
      {status === "unreachable" && (
        <Text color="error">{t("pool.lookupError")}</Text>
      )}
      {issue && <Text color="error">{t(ISSUE_TEXTS[issue])}</Text>}

      {found && !issue && (
        <TargetRow
          title={found.name || found.aliasName || found.account}
          subtitle={asRSAddress(found.account) ?? found.account}
          isSelected={found.account === selectedId}
          onPress={() => onSelect(found.account)}
        />
      )}
    </Card>
  );
};

import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { AccountDescriptor } from "@/components/AccountDescriptor";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";
import { SignaSymbol } from "@/components/SignaSymbol";
import { useNetworkFees } from "@/hooks/useNetworkFees";
import { useQueryAccount } from "@/hooks/useQueryAccount";
import { useWalletAccount } from "@/hooks/useWalletAccount";
import { formatNumber } from "@/utils/formatNumber";
import { getTargetIssue } from "@/utils/pool/pools";
import { ISSUE_TEXTS } from "./CustomPool";

interface Props {
  accountId: string;
  currentRecipientId: string;
  onConfirm: () => void;
}

export const ConfirmPool = ({
  accountId,
  currentRecipientId,
  onConfirm,
}: Props) => {
  const { t } = useTranslation();
  const {
    accountId: ownAccountId,
    accountData: { balance },
  } = useWalletAccount();
  const { cheap } = useNetworkFees({});
  const { data: target, isError } = useQueryAccount(accountId);

  const isSolo = accountId === ownAccountId;
  const issue =
    target &&
    getTargetIssue(
      { accountId, publicKey: target.publicKey },
      currentRecipientId
    );

  const availableBalance = Number(balance?.availableBalance?.getSigna?.() ?? 0);
  const fee = Number(cheap.getSigna());
  const canPayFee = availableBalance >= fee;
  const canConfirm = !!target && !issue && canPayFee;

  return (
    <Card>
      {isSolo && (
        <Text size="large" className="font-medium">
          {t("pool.solo")}
        </Text>
      )}
      <AccountDescriptor accountId={accountId} />

      <Text size="small" color="muted">
        {t(isSolo ? "pool.soloDescription" : "sign.poolAssignmentExplanation")}
      </Text>

      <View className="w-full flex flex-row justify-between">
        <Text color="muted">{t("fees")}</Text>
        <Text className="font-bold">
          {formatNumber({ value: fee })} <SignaSymbol />
        </Text>
      </View>

      {isError && !target && (
        <Text color="error">{t("pool.lookupError")}</Text>
      )}
      {issue && <Text color="error">{t(ISSUE_TEXTS[issue])}</Text>}
      {!canPayFee && <Text color="error">{t("notEnoughForFee")}</Text>}

      <Text color="muted" className="text-center" fullWidth>
        {t("transfer.pressTheButtonLonger")}
      </Text>

      <Button
        icon={<Ionicons name="send" size={24} color="white" />}
        type="primary"
        size="large"
        disabled={!canConfirm}
        title={t("transfer.confirmTransaction")}
        pressableProps={{ delayLongPress: 2000, onLongPress: onConfirm }}
        fullWidth
      />
    </Card>
  );
};

import { useCallback, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { WatchOnlyAccountCard } from "@/components/Account/WatchOnlyAccountCard";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { KeyboardAnimatedContainer } from "@/components/KeyboardAnimatedContainer";
import { SigningDialog } from "@/components/SigningDialog";
import { Skeleton } from "@/components/Skeleton";
import { Text } from "@/components/Text";
import { useLedgerService } from "@/hooks/useLedgerService";
import { useNetworkFees } from "@/hooks/useNetworkFees";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useRewardAssignment } from "@/hooks/useRewardAssignment";
import { useWalletAccount } from "@/hooks/useWalletAccount";
import { readSecretKey } from "@/utils/sec/handleSecretKeys";
import { DashboardScreenContainer } from "../../components/DashboardScreenContainer";
import { CompleteCard } from "../components/CompleteCard";
import { ConfirmPool } from "./components/ConfirmPool";
import { CustomPool } from "./components/CustomPool";
import { PoolList } from "./components/PoolList";
import { TargetRow } from "./components/TargetRow";

export const JoinPoolScreen = () => {
  const { t } = useTranslation();
  const { accountId } = useWalletAccount();
  const { currentNetwork } = useNodeHostStore();
  const scrollRef = useRef<ScrollView>(null);

  return (
    <>
      <AppHeader title={t("pool.change")} />

      <KeyboardAnimatedContainer noFormNavButton>
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled">
          <DashboardScreenContainer>
            <View className="flex flex-col w-full px-4 pt-4 pb-20 gap-4">
              {/* another account or network starts over without a selection */}
              <JoinPool
                key={`${accountId}-${currentNetwork}`}
                onConfirmShown={() => scrollRef.current?.scrollToEnd()}
              />
            </View>
          </DashboardScreenContainer>
        </ScrollView>
      </KeyboardAnimatedContainer>
    </>
  );
};

interface JoinPoolProps {
  onConfirmShown: () => void;
}

const JoinPool = ({ onConfirmShown }: JoinPoolProps) => {
  const { t } = useTranslation();
  const { ledgerService } = useLedgerService();
  const { accountId, publicKey, isWatchOnly } = useWalletAccount();
  const { currentNetwork } = useNodeHostStore();
  const { cheap } = useNetworkFees({});
  const { assignment, isError, refetch } = useRewardAssignment();
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const isSubmitting = useRef(false);

  useFocusEffect(
    useCallback(
      () => () => {
        setSelectedId(null);
        setTransactionId(null);
      },
      []
    )
  );

  const join = async (recipientId: string) => {
    if (isSubmitting.current) return;
    isSubmitting.current = true;
    setIsSigning(true);

    try {
      const secretKeys = await readSecretKey(publicKey);
      if (!ledgerService || !secretKeys) throw new Error("invalid data");

      const transaction = await ledgerService.account
        .with(accountId)
        .joinPool({
          recipientId,
          feePlanck: cheap.getPlanck(),
          publicKey,
          signPrivateKey: secretKeys.signPrivateKey,
        });

      setTransactionId(transaction);
      for (const key of [
        "fetchRewardAssignment",
        "fetchAccountTransactionsBasicOverview",
      ]) {
        queryClient.invalidateQueries({
          queryKey: [key, accountId, currentNetwork],
        });
      }
    } catch (error) {
      alert("Error: " + (error instanceof Error ? error.message : error));
    } finally {
      isSubmitting.current = false;
      setIsSigning(false);
    }
  };

  if (isWatchOnly) {
    return (
      <Card>
        <WatchOnlyAccountCard />
      </Card>
    );
  }

  if (transactionId !== null) {
    return (
      <CompleteCard transactionId={transactionId} message={t("pool.joined")} />
    );
  }

  if (isError) {
    return (
      <Card>
        <Text color="error">{t("pool.loadError")}</Text>
        <Button
          type="secondary"
          title={t("assets.retry")}
          fullWidth
          pressableProps={{ onPress: () => refetch() }}
        />
      </Card>
    );
  }

  if (!assignment) {
    return <Skeleton style={{ width: "100%", height: 160, borderRadius: 12 }} />;
  }

  // the node rejects another change until the pending one is in effect
  if (assignment.pendingRecipientId && !isSigning) {
    return (
      <Card>
        <Text color="muted">{t("pool.pendingDescription")}</Text>
      </Card>
    );
  }

  const currentRecipientId = assignment.recipientId;

  return (
    <>
      <SigningDialog visible={isSigning} />

      <PoolList
        currentRecipientId={currentRecipientId}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <CustomPool
        currentRecipientId={currentRecipientId}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      {currentRecipientId !== accountId && (
        <Card>
          <TargetRow
            title={t("pool.solo")}
            subtitle={t("pool.soloDescription")}
            isSelected={selectedId === accountId}
            onPress={() => setSelectedId(accountId)}
          />
        </Card>
      )}

      {selectedId && (
        // it is below the fold, and each selection has to bring it into view
        <View key={selectedId} className="w-full" onLayout={onConfirmShown}>
          <ConfirmPool
            accountId={selectedId}
            currentRecipientId={currentRecipientId}
            onConfirm={() => join(selectedId)}
          />
        </View>
      )}
    </>
  );
};

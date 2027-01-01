import {useCallback, useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {ScrollView, View, ActivityIndicator, Linking} from "react-native";
import {type Transaction, LedgerClientFactory} from "@signumjs/core";
import {useQueryClient} from "@tanstack/react-query";
import {SigningDialog} from "@/components/SigningDialog";
import {Text} from "@/components/Text";
import {Card} from "@/components/Card";
import {Button} from "@/components/Button";
import {readSecretKey} from "@/utils/sec/handleSecretKeys";
import {SuccessSection} from "./sections/SuccessSection";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {pendingDeepLinkStore, type SignDeepLinkParams} from "@/states/pendingDeepLinkStore";
import {TransactionPreviewSection} from "./sections/TransactionPreviewSection";
import {useAppTheme} from "@/hooks/useAppTheme";
import Ionicons from "@expo/vector-icons/Ionicons";
import {ConfirmationCard} from "@/components/ConfirmationCard";
import {SigningAccountCard} from "./components/SigningAccountCard";
import {useLedgerService} from "@/hooks/useLedgerService";

const SUCCESS_DISPLAY_MILLIS = 5_000;

type Props = {
    requestId: number;
    params: SignDeepLinkParams;
    /** Set once the transaction was broadcast */
    transactionId?: string;
}

type SignError = {
    messageKey: string;
    values?: Record<string, string>;
    detail?: string;
}

async function redirectToDApp(callbackUrl: string, result: Record<string, string>) {
    try {
        const url = new URL(callbackUrl);
        Object.entries(result).forEach(([key, value]) => url.searchParams.set(key, value));
        console.log("[DL-SIGNING] Redirecting to dApp...", url.toString());
        await Linking.openURL(url.toString());
    } catch (err) {
        // must never alter the outcome shown to the user, e.g. turn a broadcast transaction into a failure
        console.error("[DL-SIGNING] Could not redirect to dApp:", err);
    }
}

/**
 * Handles exactly one sign request. Must be keyed by request id, so another request gets a new instance.
 */
export const SignScreen = ({requestId, params, transactionId}: Props) => {
    const {transactionBytes, callbackUrl, nodeHost} = params;
    const {t} = useTranslation();
    const {currentNetwork, activeNodeHost} = useNodeHostStore();
    const queryClient = useQueryClient();
    const {iconColor} = useAppTheme();
    const {ledgerService} = useLedgerService()
    const [parsedTx, setParsedTx] = useState<Transaction | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSigning, setIsSigning] = useState(false);
    const [error, setError] = useState<SignError | null>(null);
    const {completePendingDeepLink, clearPendingDeepLink} = pendingDeepLinkStore()
    const isComplete = !!transactionId;

    useEffect(() => {
        parseTransaction(transactionBytes);
    }, [transactionBytes]);

    useEffect(() => {
        if (!isComplete) return;
        const timeout = setTimeout(() => clearPendingDeepLink(requestId), SUCCESS_DISPLAY_MILLIS);
        return () => clearTimeout(timeout);
    }, [isComplete, requestId, clearPendingDeepLink]);

    const parseTransaction = async (txb: string) => {
        try {
            if(!ledgerService) throw new Error("Ledger service not initialized")

            // Parsing produces the preview the user confirms, so it MUST run on the wallet's own trusted node.
            // Never parse on the dApp-provided node - a malicious node could return a spoofed preview while the
            // actual signed bytes do something else.
            const parsed = await ledgerService.account.parseTransactionBytes(txb)
            setParsedTx(parsed as Transaction);
        } catch (err: any) {
            console.error("Failed to parse transaction:", err);
            setError({messageKey: "sign.errors.parseFailed"});
        } finally {
            setIsLoading(false);
        }
    };

    const handleSign = useCallback(async () => {
        if (!parsedTx) return;

        try {
            const {senderPublicKey, sender} = parsedTx;
            console.log("Signing transaction...", senderPublicKey);
            const secretKeys = await readSecretKey(senderPublicKey);
            if (!secretKeys) {
                setError({messageKey: "sign.errors.unknownSigner"});
                redirectToDApp(callbackUrl, {status: "failed", error: "Unknown signer"});
                return;
            }

            setIsSigning(true);
            const {signPrivateKey: senderPrivateKey} = secretKeys;
            // Broadcast on the dApp's originating node (if provided) so the cashbackId - which is baked
            // into the unsigned bytes on that node - is accepted; the node rejects a foreign cashbackId.
            // Fall back to the wallet's node when the dApp did not send one.
            const broadcastNodeHost = nodeHost || activeNodeHost.url;
            console.log("[DL-SIGNING] Broadcasting via node:", broadcastNodeHost);
            const broadcastLedger = LedgerClientFactory.createClient({nodeHost: broadcastNodeHost});

            const confirmation = await broadcastLedger.transaction.signAndBroadcastTransaction({
                unsignedHexMessage: transactionBytes,
                senderPrivateKey,
                senderPublicKey,
            })

            console.log("[DL-SIGNING] Transaction successfully signed...", confirmation.transaction);

            completePendingDeepLink(requestId, confirmation.transaction);
            // delay the cache invalidation to get time from network - intentional timeout without cleanup -
            setTimeout(() => {
                queryClient.invalidateQueries({
                    queryKey: ["fetchAccountTransactionsBasicOverview", sender, currentNetwork],
                })
            }, SUCCESS_DISPLAY_MILLIS)
            redirectToDApp(callbackUrl, {transactionId: confirmation.transaction, status: "success"});
        } catch (err: any) {
            console.error("[DL-SIGNING] Failed to sign transaction:", err);
            setError({
                messageKey: "sign.errors.signingFailed",
                detail: err?.message || String(err),
            });
            redirectToDApp(callbackUrl, {status: "failed", error: err?.message ?? "Unknown error"});
        } finally {
            setIsSigning(false);
        }
    }, [parsedTx, requestId, transactionBytes, callbackUrl, nodeHost, currentNetwork, activeNodeHost.url]);

    const handleReject = () => {
        clearPendingDeepLink(requestId);
        redirectToDApp(callbackUrl, {status: "rejected"});
    }

    if (isLoading) {
        return (
            <ScrollView className="flex-1 p-4" contentContainerClassName="justify-center">
                <Card>
                    <View className="items-center gap-4 py-6 w-full">
                        <ActivityIndicator size="large" color={iconColor.primary}/>
                        <View className="gap-2">
                            <Text className="text-center text-lg font-semibold">
                                {t("sign.loadingTitle")}
                            </Text>
                            <Text className="text-center opacity-70">
                                {t("sign.loadingDescription")}
                            </Text>
                        </View>
                    </View>
                </Card>
            </ScrollView>
        );
    }

    if (error || !parsedTx) {
        return (
            <ScrollView className="flex-1 p-4" contentContainerClassName="justify-center">
                <Card>
                    <View className="items-center gap-6 py-6 w-full">
                        <View className="items-center gap-3 w-full">
                            <Ionicons
                                name="alert-circle-outline"
                                size={64}
                                color="#ef4444"
                            />
                            <View className="gap-2">
                                <Text className="text-center text-lg font-semibold">
                                    {t("sign.errorTitle")}
                                </Text>
                                <Text className="text-center opacity-70">
                                    {error ? t(error.messageKey, error.values) : t("sign.errors.parseFailed")}
                                </Text>
                                {error?.detail && (
                                    <Text size="small" className="text-center italic opacity-50">
                                        {error.detail}
                                    </Text>
                                )}
                            </View>
                        </View>
                        <Button
                            type="blackout"
                            title={t("sign.errorGoBack")}
                            pressableProps={{onPress: () => clearPendingDeepLink(requestId)}}
                            fullWidth
                        />
                    </View>
                </Card>
            </ScrollView>
        )
    }

    return (
        <ScrollView className="flex-1 p-4">
            <SigningDialog visible={isSigning}/>

            <View className="gap-4 w-full pb-12">
                {transactionId && <SuccessSection transactionId={transactionId}/>}

                <SigningAccountCard publicKey={parsedTx.senderPublicKey}/>

                <TransactionPreviewSection transaction={parsedTx}/>

                {!isComplete && (
                    <View className="flex flex-col gap-2">
                        <View>
                            <ConfirmationCard
                                onConfirm={handleSign}
                                isDisabled={isSigning}
                            />
                        </View>
                        <View>
                            <Button
                                type="secondary"
                                title={t("connectDApp.reject")}
                                pressableProps={{onPress: handleReject}}
                                fullWidth
                                disabled={isSigning}
                            />
                        </View>
                    </View>
                )}
            </View>
        </ScrollView>
    );
};

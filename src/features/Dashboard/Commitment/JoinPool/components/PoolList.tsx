import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Skeleton } from "@/components/Skeleton";
import { Text } from "@/components/Text";
import { usePools } from "@/hooks/usePools";
import { asRSAddress } from "@/utils/account/asRSAddress";
import { PoolStatusIndicator } from "../../components/PoolStatusIndicator";
import { TargetRow } from "./TargetRow";

interface Props {
  currentRecipientId: string;
  selectedId: string | null;
  onSelect: (accountId: string) => void;
}

export const PoolList = ({
  currentRecipientId,
  selectedId,
  onSelect,
}: Props) => {
  const { t } = useTranslation();
  const { pools, isError, refetch } = usePools();

  return (
    <Card>
      <Text size="large" className="font-medium">
        {t("pool.publicPools")}
      </Text>

      {isError && (
        <>
          <Text color="error">{t("pool.listError")}</Text>
          <Button
            type="secondary"
            title={t("assets.retry")}
            fullWidth
            pressableProps={{ onPress: () => refetch() }}
          />
        </>
      )}

      {!pools && !isError && (
        <Skeleton style={{ width: "100%", height: 72, borderRadius: 8 }} />
      )}

      {pools?.length === 0 && (
        <Text color="muted">{t("pool.listEmpty")}</Text>
      )}

      {pools?.map((pool) => (
        <TargetRow
          key={pool.id}
          title={pool.name}
          subtitle={asRSAddress(pool.accountId) ?? pool.accountId}
          isSelected={pool.accountId === selectedId}
          isCurrent={pool.accountId === currentRecipientId}
          onPress={() => onSelect(pool.accountId)}
        >
          <PoolStatusIndicator pool={pool} />
        </TargetRow>
      ))}
    </Card>
  );
};

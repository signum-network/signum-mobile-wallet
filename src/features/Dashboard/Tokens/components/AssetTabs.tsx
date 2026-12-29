import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "@/hooks/useAppTheme";
import { Button } from "@/components/Button";
import Ionicons from "@expo/vector-icons/Ionicons";

export type AssetTab = "tokens" | "nfts";

interface Props {
  active: AssetTab;
  onChange: (tab: AssetTab) => void;
}

const TABS = [
  { tab: "tokens", icon: "apps-outline", label: "assets.tokens" },
  { tab: "nfts", icon: "images-outline", label: "assets.nfts" },
] as const;

export const AssetTabs = ({ active, onChange }: Props) => {
  const { t } = useTranslation();
  const { iconColor, tokens } = useAppTheme();

  return (
    <View
      accessibilityRole="tablist"
      className="flex flex-row items-stretch self-center gap-2 rounded-full max-w-md w-full p-1 overflow-hidden border"
      style={{
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
      }}
    >
      {TABS.map(({ tab, icon, label }) => {
        const isActive = tab === active;
        return (
          <Button
            key={tab}
            icon={
              <Ionicons
                name={icon}
                size={24}
                color={isActive ? "white" : iconColor.muted}
              />
            }
            type={isActive ? "primary" : undefined}
            title={t(label)}
            extraClassNames="flex-1 px-4"
            size="medium"
            titleClassName="font-medium"
            pressableProps={{
              onPress: () => onChange(tab),
              accessibilityRole: "tab",
              accessibilityState: { selected: isActive },
            }}
          />
        );
      })}
    </View>
  );
};

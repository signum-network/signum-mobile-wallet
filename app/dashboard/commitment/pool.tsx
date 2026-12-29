import { ProtectedScreen } from "@/features/Dashboard/components/ProtectedScreen";
import { JoinPoolScreen } from "@/features/Dashboard/Commitment/JoinPool";

export default function Screen() {
  return (
    <ProtectedScreen>
      <JoinPoolScreen />
    </ProtectedScreen>
  );
}

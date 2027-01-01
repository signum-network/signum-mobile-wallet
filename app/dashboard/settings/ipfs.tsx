import { Fragment } from "react";
import { IpfsSettingsScreen } from "@/features/Dashboard/Settings/Ipfs";
import { AppAlert } from "@/features/Dashboard/components/AppAlert";

export default function Screen() {
  return (
    <Fragment>
      <AppAlert />
      <IpfsSettingsScreen />
    </Fragment>
  );
}

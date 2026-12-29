import { useEffect, useRef } from "react";
import { AppState } from "react-native";

/** Calls back whenever the app returns from the background */
export const useOnForeground = (callback: () => void) => {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    let wasInBackground = false;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") wasInBackground = true;
      if (state !== "active" || !wasInBackground) return;

      wasInBackground = false;
      callbackRef.current();
    });
    return () => subscription.remove();
  }, []);
};

import { useEffect, useState } from "react";

const SLOW_MS = 3000;

/** True once something has been waiting for a few seconds. */
export const useIsSlow = (isWaiting: boolean) => {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!isWaiting) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isWaiting]);
  return isSlow;
};

/** The free server sleeps while nobody visits. */
export const wakingMessage =
  "Waking up the server. This can take up to a minute.";

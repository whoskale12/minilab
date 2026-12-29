import { useEffect, useRef } from "react";

export const IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 menit dalam milidetik.

const ACTIVITY_EVENTS: Array<keyof DocumentEventMap> = [
  "mousemove",
  "keydown",
  "click",
];

export function useIdleLogout(isActive: boolean, onTimeout: () => void): void {
  const callbackRef = useRef(onTimeout);

  useEffect(() => {
    callbackRef.current = onTimeout;
  }, [onTimeout]);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    let timerId = window.setTimeout(() => {
      callbackRef.current();
    }, IDLE_TIMEOUT_MS);

    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        callbackRef.current();
      }, IDLE_TIMEOUT_MS);
    };

    for (const eventName of ACTIVITY_EVENTS) {
      document.addEventListener(eventName, resetTimer, { passive: true });
    }

    return () => {
      window.clearTimeout(timerId);
      for (const eventName of ACTIVITY_EVENTS) {
        document.removeEventListener(eventName, resetTimer);
      }
    };
  }, [isActive]);
}

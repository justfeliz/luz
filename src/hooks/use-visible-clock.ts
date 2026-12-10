import { useEffect, useState } from 'react';

// Tick only while visible, aligned to real time so minute boundaries remain exact.
export function useVisibleClock(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (document.visibilityState !== 'visible') return;
      timer = setTimeout(() => {
        setNow(Date.now());
        schedule();
      }, intervalMs - Date.now() % intervalMs);
    };
    const resume = () => {
      clearTimeout(timer);
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
        schedule();
      }
    };
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', resume); };
  }, [intervalMs]);
  return now;
}
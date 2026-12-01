import { useEffect, useRef } from 'react';

/**
 * Replays a short "shake" animation on the returned element ref
 * every time `signal` changes to a new truthy value.
 */
export default function useShake(signal) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!signal || !el) return undefined;

    el.classList.remove('shake');
    void el.offsetWidth; // force reflow so the animation restarts
    el.classList.add('shake');

    const handleEnd = (event) => {
      if (event.target === el) el.classList.remove('shake');
    };
    el.addEventListener('animationend', handleEnd);
    return () => el.removeEventListener('animationend', handleEnd);
  }, [signal]);

  return ref;
}

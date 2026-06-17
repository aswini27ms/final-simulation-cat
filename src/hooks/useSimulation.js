import { useEffect, useRef, useState } from 'react';

export function useSimulation(duration) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(2);
  const tRef = useRef(0);
  const lastRef = useRef(performance.now());
  const rafRef = useRef(null);

  useEffect(() => { tRef.current = t; }, [t]);

  useEffect(() => {
    lastRef.current = performance.now();
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }
    const tick = (now) => {
      const dt = (now - lastRef.current) / 1000;
      lastRef.current = now;
      let next = tRef.current + dt * speed;
      if (next >= duration) {
        next = duration;
        setT(next);
        setPlaying(false);
        return;
      }
      setT(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [playing, speed, duration]);

  const seek = (v) => {
    const clamped = Math.max(0, Math.min(duration, v));
    setT(clamped);
    tRef.current = clamped;
  };
  const reset = () => { setT(0); tRef.current = 0; setPlaying(true); };
  const toggle = () => setPlaying(p => !p);
  const step = (delta) => seek(tRef.current + delta);

  return { t, playing, speed, setSpeed, seek, reset, toggle, step, setPlaying };
}

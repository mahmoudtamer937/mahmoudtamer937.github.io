import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

/** Types `text` once. Screen readers get the whole sentence immediately. */
export function Typewriter({ text, className }: { text: string; className?: string }) {
  const still = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still) return setN(text.length);
    setN(0);
    const timer = window.setInterval(() => setN(v => { if (v >= text.length) { window.clearInterval(timer); return v; } return v + 1; }), 55);
    return () => window.clearInterval(timer);
  }, [text, still]);
  return (
    <span className={`relative block ${className ?? ''}`}>
      <span className="sr-only">{text}</span>
      {/* the invisible copy reserves the final height, so nothing jumps while typing */}
      <span aria-hidden="true" className="invisible block">{text}</span>
      <span aria-hidden="true" className="absolute inset-0">{text.slice(0, n)}{n < text.length && <span className="border-e-2 border-current" />}</span>
    </span>
  );
}

"use client";

import { useEffect, useState } from "react";
import { formatUsd } from "@/lib/cost-engine";

interface AnimatedMoneyProps {
  amount: number;
  className?: string;
}

export function AnimatedMoney({ amount, className }: AnimatedMoneyProps) {
  const [displayAmount, setDisplayAmount] = useState(amount);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let frame = 0;
    const startedAt = performance.now();
    const duration = 650;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayAmount(amount * eased);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [amount]);

  return (
    <>
      <span className={className} aria-hidden="true">
        {formatUsd(displayAmount)}
      </span>
      <span className="sr-only">{formatUsd(amount)}</span>
    </>
  );
}

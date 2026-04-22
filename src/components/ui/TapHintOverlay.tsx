// src/components/ui/TapHintOverlay.tsx
"use client";
import Lottie from "lottie-react";
import tapHint from "@/animations/lottieflow-attention-03-000000-easey.json";
import { cn } from "@/lib/utils";

export default function TapHintOverlay({ visible }: { visible: boolean }) {
  return (
    <div className={cn(
      "absolute inset-0 z-30 flex items-center justify-center pointer-events-none transition-opacity duration-700",
      visible ? "opacity-100" : "opacity-0"
    )}>
      <Lottie
        animationData={tapHint}
        loop={false}
        autoplay={visible}
        style={{ width: 72, height: 72 }}
      />
    </div>
  );
}
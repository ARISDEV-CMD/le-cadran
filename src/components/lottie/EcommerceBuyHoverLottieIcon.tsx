"use client";

import { cn } from "@/lib/utils";
import type { HTMLMotionProps, Variants } from "framer-motion";
import { motion, useAnimation, useReducedMotion } from "framer-motion";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";

export interface ShoppingCartIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface ShoppingCartIconProps extends HTMLMotionProps<"div"> {
  size?: number;
  duration?: number;
  isAnimated?: boolean;
  active?: boolean;
  playToken?: number;
  tone?: "light" | "dark";
}

const ShoppingCartIcon = forwardRef<ShoppingCartIconHandle, ShoppingCartIconProps>(
  (
    {
      onMouseEnter,
      onMouseLeave,
      className,
      size = 24,
      duration = 1,
      isAnimated = true,
      active = false,
      playToken,
      tone = "dark",
      ...props
    },
    ref,
  ) => {
    const controls = useAnimation();
    const reduced = useReducedMotion();
    const isControlled = useRef(false);
    const prevPlayToken = useRef(playToken);

    useImperativeHandle(ref, () => {
      isControlled.current = true;
      return {
        startAnimation: () =>
          reduced ? controls.start("normal") : controls.start("animate"),
        stopAnimation: () => controls.start("normal"),
      };
    });

    // Démarre l'animation quand active passe à true
    useEffect(() => {
      if (!isAnimated || reduced) return;
      if (active) {
        controls.start("animate");
      } else {
        controls.start("normal");
      }
    }, [active, controls, isAnimated, reduced]);

    // Redémarre l'animation à chaque nouveau playToken (feedback panier)
    useEffect(() => {
      if (playToken === undefined || playToken === prevPlayToken.current) return;
      prevPlayToken.current = playToken;
      if (!isAnimated || reduced) return;
      controls.start("normal").then(() => controls.start("animate"));
    }, [playToken, controls, isAnimated, reduced]);

    const handleEnter = useCallback(
      (e?: React.MouseEvent<HTMLDivElement>) => {
        if (!isAnimated || reduced) return;
        if (!isControlled.current) controls.start("animate");
        else onMouseEnter?.(e as any);
      },
      [controls, reduced, isAnimated, onMouseEnter],
    );

    const handleLeave = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isControlled.current) {
          controls.start("normal");
        } else {
          onMouseLeave?.(e as any);
        }
      },
      [controls, onMouseLeave],
    );

    const cartVariants: Variants = {
      normal: { y: 0, rotate: 0, scale: 1 },
      animate: {
        y: [0, -3, 0, -1, 0],
        rotate: [0, -4, 3, -2, 0],
        transition: {
          duration: 1.8 * duration,
          repeat: 0,
          ease: "easeInOut",
        },
      },
    };

    const wheelVariants: Variants = {
      normal: { rotate: 0 },
      animate: {
        rotate: [0, 360],
        transition: { duration: 1 * duration, ease: "linear", repeat: 0 },
      },
    };

    const strokeColor = tone === "light" ? "white" : "currentColor";

    return (
      <motion.div
        className={cn("inline-flex items-center justify-center", className)}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        {...props}
      >
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={controls}
          initial="normal"
        >
          <motion.circle cx="8" cy="21" r="1" variants={wheelVariants} />
          <motion.circle cx="19" cy="21" r="1" variants={wheelVariants} />
          <motion.path
            d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"
            variants={cartVariants}
          />
        </motion.svg>
      </motion.div>
    );
  },
);

ShoppingCartIcon.displayName = "ShoppingCartIcon";
export { ShoppingCartIcon };
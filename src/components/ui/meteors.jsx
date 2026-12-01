"use client";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import React from "react";

export const Meteors = ({
  number,
  className,
  meteorColor = "rgba(100, 116, 139, 0.9)",
  darkMeteorColor = "rgba(148, 163, 184, 0.9)",
  trailColor = "rgba(100, 116, 139, 0.7)",
  darkTrailColor = "rgba(148, 163, 184, 0.7)"
}) => {
  const meteors = new Array(number || 20).fill(true);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="absolute inset-0 overflow-hidden pointer-events-none">
      {meteors.map((el, idx) => {
        const meteorCount = number || 20;
        // Calculate position to evenly distribute meteors across container width
        const position = idx * (800 / meteorCount) - 400; // Spread across 800px range, centered

        return (
          <div
            key={"meteor" + idx}
            className={cn(
              "animate-meteor-effect absolute rotate-[45deg] z-10",
              className
            )}
            style={{
              top: "-40px", // Start above the container
              left: position + "px",
              animationDelay: Math.random() * 5 + "s", // Random delay between 0-5s
              animationDuration: Math.floor(Math.random() * (10 - 5) + 5) + "s", // Keep some randomness in duration
            }}>
            {/* Trail */}
            <div
              className="absolute top-1/2 left-0 h-[2px] w-[60px] -translate-y-[50%] transform"
              style={{
                background: `linear-gradient(to right, ${trailColor}, transparent)`,
              }}
            />
            <div
              className="absolute top-1/2 left-0 h-[2px] w-[60px] -translate-y-[50%] transform hidden dark:block"
              style={{
                background: `linear-gradient(to right, ${darkTrailColor}, transparent)`,
              }}
            />
            {/* Meteor */}
            <div
              className="absolute top-1/2 left-[60px] h-1.5 w-1.5 -translate-y-[50%] rounded-full"
              style={{
                backgroundColor: meteorColor,
                boxShadow: `0 0 6px ${meteorColor}, 0 0 12px ${meteorColor}`,
              }}
            />
            <div
              className="absolute top-1/2 left-[60px] h-1.5 w-1.5 -translate-y-[50%] rounded-full hidden dark:block"
              style={{
                backgroundColor: darkMeteorColor,
                boxShadow: `0 0 6px ${darkMeteorColor}, 0 0 12px ${darkMeteorColor}`,
              }}
            />
          </div>
        );
      })}
    </motion.div>
  );
};

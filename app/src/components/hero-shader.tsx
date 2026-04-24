"use client";

import { MeshGradient } from "@paper-design/shaders-react";

export function HeroShader() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
      <MeshGradient
        className="h-full w-full"
        colors={["#0a0a0a", "#1a0b2e", "#0f172a", "#c9724c", "#ffffff"]}
        distortion={0.8}
        swirl={0.3}
        speed={0.25}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80" />
    </div>
  );
}

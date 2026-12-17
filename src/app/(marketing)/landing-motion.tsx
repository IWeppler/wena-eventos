"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function LandingMotion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      document.querySelectorAll<HTMLElement>("#inicio [data-motion]").forEach((section) => {
        const hero = section.dataset.motion === "hero";
        const cards = section.dataset.motion === "cards";
        const trigger = cards ? section.querySelector("ul") : section;
        gsap.fromTo(section, { "--progress": 0 }, {
          "--progress": 1,
          ease: "none",
          scrollTrigger: {
            trigger,
            start: hero ? "top top" : cards ? "top 72%" : "top bottom",
            end: hero ? "bottom top" : cards ? "top 16%" : "clamp(top 30%)",
            scrub: cards ? 0.65 : true,
          },
        });
      });
    });
    return () => media.revert();
  }, []);
  return null;
}

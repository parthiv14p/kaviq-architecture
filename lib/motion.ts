"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase);
  CustomEase.create("cut", "0.65,0,0.2,1"); // the one curve used across the site
  ScrollTrigger.config({ ignoreMobileResize: true });
}
export const calm = () => typeof window !== "undefined" && document.documentElement.hasAttribute("data-calm");
export { gsap, ScrollTrigger, SplitText, useGSAP };

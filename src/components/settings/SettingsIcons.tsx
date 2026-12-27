import { createLucideIcon } from "lucide-react";

/** Thin reference icons use the same SVG contract as the existing navigation icons. */
export const TaskSettingsIcon = createLucideIcon("TaskSettings", [
  ["path", { d: "m15 3 2.5 5.5L23 11l-5.5 2.5L15 19l-2.5-5.5L7 11l5.5-2.5L15 3Z", key: "spark" }],
  ["path", { d: "m3 15 3-3m-4 8 6-6m-1 7 3-3", key: "trail" }],
]);
export const SettingsGearIcon = createLucideIcon("SettingsGear", [
  ["path", { d: "m9.5 3-.5 2-2 .9-1.8-.6-2.3 4 1.4 1.4v2.6l-1.4 1.4 2.3 4 1.8-.6 2 .9.5 2h5l.5-2 2-.9 1.8.6 2.3-4-1.4-1.4v-2.6l1.4-1.4-2.3-4-1.8.6-2-.9-.5-2h-5Z", key: "gear" }],
  ["circle", { cx: "12", cy: "12", r: "3", key: "center" }],
]);

import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import { expect } from "./chart/test-expect";
import { SITE_THEME_BOOT_SCRIPT, themeSkipsHtml } from "./site-theme";

type BootTheme = "light" | "dark" | null;

function runBoot(pathname: string, siteTheme: BootTheme, terminalTheme: BootTheme = null) {
  const classes: string[] = [];
  const styles: Array<{ id?: string; textContent?: string }> = [];
  const documentElement = {
    classList: { add: (name: string) => classes.push(name) },
    style: {} as Record<string, string>,
  };
  const document = {
    cookie: siteTheme ? `jenvu_theme=${siteTheme}` : "",
    documentElement,
    head: { appendChild: (node: { id?: string; textContent?: string }) => styles.push(node) },
    createElement: () => ({}),
  };
  const values: Record<string, string> = {};
  if (siteTheme) values["jenvu:theme"] = siteTheme;
  if (terminalTheme) values["jenvu:terminal:settings:v1"] = JSON.stringify({ pickedLook: terminalTheme });
  runInNewContext(SITE_THEME_BOOT_SCRIPT, {
    document,
    localStorage: { getItem: (key: string) => values[key] ?? null },
    location: { hostname: "localhost", pathname },
  });
  return { classes, documentElement, bootStyle: styles[0]?.textContent ?? "" };
}

describe("site theme", () => {
  it("leaves dashboard pages to their own black/white switch", () => {
    expect(themeSkipsHtml("/dashboard/usage")).toBe(true);
  });
  it("applies the black theme to public pages", () => {
    expect(themeSkipsHtml("/pricing")).toBe(false);
  });
  it("paints a dark Terminal black before React loads", () => {
    const result = runBoot("/dashboard/terminal", "light", "dark");
    expect(result.bootStyle).toContain("background:#000000!important");
    expect(result.documentElement.style.colorScheme).toBe("dark");
    expect(result.classes.includes("dark")).toBe(false);
  });
  it("keeps a light Terminal white even when the dashboard is dark", () => {
    const result = runBoot("/dashboard/terminal", "dark", "light");
    expect(result.bootStyle).toContain("background:#ffffff!important");
    expect(result.documentElement.style.colorScheme).toBe("light");
  });
  it("uses the dashboard theme on other dashboard pages", () => {
    const result = runBoot("/dashboard/usage", "dark");
    expect(result.bootStyle).toContain("background:#000000!important");
    expect(result.classes.includes("dark")).toBe(false);
  });
  it("retains the public dark class and black first paint", () => {
    const result = runBoot("/pricing", "dark");
    expect(result.bootStyle).toContain("background:#000000!important");
    expect(result.classes).toContain("dark");
  });
});

it("new visitors get the dark theme without changing saved white themes", () => {
  expect(runBoot("/pricing", null).classes).toContain("dark");
  expect(runBoot("/pricing", "light").classes.includes("dark")).toBe(false);
});

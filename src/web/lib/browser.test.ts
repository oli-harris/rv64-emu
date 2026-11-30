import { expect, it } from "vitest";
import { detectBrowser } from "./browser";

it("detects the browser and its engine from the user agent", () => {
  const chrome = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";
  const name = (userAgent: string) => {
    const browser = detectBrowser(userAgent);
    return browser && `${browser.name} (${browser.engine})`;
  };

  expect(name(chrome)).toBe("Chrome (V8)");
  expect(name(`${chrome} Edg/159.0.0.0`)).toBe("Edge (V8)");
  expect(name("Mozilla/5.0 (Macintosh; rv:159.0) Gecko/20100101 Firefox/159.0")).toBe("Firefox (SpiderMonkey)");
  expect(name("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/604.1")).toBe(
    "Safari (JavaScriptCore)"
  );
  expect(name("curl/8.0")).toBeUndefined();
});

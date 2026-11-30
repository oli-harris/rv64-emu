export type Browser = { name: string; engine: string; url: string }; // url: the engine's home page

// From the user-agent string, for display only. Order matters: Edge's says Chrome and Safari too, and Chrome's says
// Safari. shortcut: anything else (Opera, Brave) reports as the browser it copies
const browsers: [Browser, RegExp][] = [
  [{ name: "Edge", engine: "V8", url: "https://v8.dev/" }, /Edg\//],
  [{ name: "Firefox", engine: "SpiderMonkey", url: "https://spidermonkey.dev/" }, /Firefox\//],
  [{ name: "Chrome", engine: "V8", url: "https://v8.dev/" }, /Chrome\//],
  [
    { name: "Safari", engine: "JavaScriptCore", url: "https://docs.webkit.org/Deep%20Dive/JSC/JavaScriptCore.html" },
    /Safari\//,
  ],
];

export const detectBrowser = (userAgent: string): Browser | undefined =>
  browsers.find(([, pattern]) => pattern.test(userAgent))?.[0];

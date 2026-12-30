// @vitest-environment happy-dom
/**
 * LayerLoop: page tests.
 *
 * The two pages' heads, the product page's links and footer, the files every site carries, and
 * the version that three files repeat.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import type { Lesson } from "../src/app/engine/types";
import { callPython } from "./python-engine";

// The lesson titles come from the Python engine, which the product page lists by name.
let lessons: Lesson[] = [];
beforeAll(async () => {
  lessons = JSON.parse(await callPython("lessons")) as Lesson[];
});

const parse = (file: string) =>
  new DOMParser().parseFromString(readFileSync(file, "utf8"), "text/html");

const pages = {
  site: { file: "index.html", url: "https://nitzanm23.github.io/layerloop/" },
  app: {
    file: "app/index.html",
    url: "https://nitzanm23.github.io/layerloop/app/",
  },
};

describe.each(Object.entries(pages))("the %s page", (_, { file, url }) => {
  const page = parse(file);
  const meta = (name: string) =>
    page
      .querySelector(`meta[name="${name}"], meta[property="${name}"]`)
      ?.getAttribute("content");

  it("has a title in the brand's form, up to 60 characters", () => {
    expect(page.title).toMatch(/^LayerLoop \| /);
    expect(page.title.length).toBeLessThanOrEqual(60);
    expect(meta("og:title")).toBe(page.title);
  });

  it("has its description, author, theme color, and canonical address", () => {
    expect(meta("description")?.length).toBeGreaterThan(80);
    expect(meta("author")).toBe("NM Dev · Nitzan Mizrachi");
    expect(meta("theme-color")).toBe("#eceef1");
    expect(
      page.querySelector('link[rel="canonical"]')?.getAttribute("href"),
    ).toBe(url);
    expect(meta("og:url")).toBe(url);
    expect(meta("og:image")).toBe(
      "https://nitzanm23.github.io/layerloop/og-image.jpg",
    );
    expect(meta("twitter:card")).toBe("summary_large_image");
  });

  it("lists the icons in order: ico, SVG, then the touch icon", () => {
    const icons = [
      ...page.querySelectorAll(
        'link[rel="icon"], link[rel="apple-touch-icon"]',
      ),
    ];
    expect(
      icons.map((link) => link.getAttribute("href")?.split("/").pop()),
    ).toEqual(["favicon.ico", "favicon.svg", "apple-touch-icon.png"]);
    expect(icons[0]?.getAttribute("sizes")).toBe("32x32");
  });

  it("opens with the header comment right after the html tag", () => {
    const html = readFileSync(file, "utf8");
    expect(html).toMatch(
      /<html lang="en">\n {2}<!--\n {4}LayerLoop: [^\n]+\.\n {4}Sections: /,
    );
  });
});

describe("the product page", () => {
  const page = parse("index.html");

  it("links every installer under its stable name in the latest release", () => {
    const links = [
      ...page.querySelectorAll<HTMLAnchorElement>(".platform a"),
    ].map((a) => a.getAttribute("href"));
    const latest =
      "https://github.com/nitzanm23/layerloop/releases/latest/download/";
    expect(links).toEqual([
      `${latest}LayerLoop-macOS-AppleSilicon.dmg`,
      `${latest}LayerLoop-macOS-Intel.dmg`,
      `${latest}LayerLoop-Windows-Setup.exe`,
    ]);
  });

  it("shows the logo in the header with the name on the link, and the footer lines", () => {
    const brand = page.querySelector(".site-header .brand");
    expect(brand?.getAttribute("aria-label")).toBe("LayerLoop home");
    expect(brand?.querySelector("img")?.getAttribute("alt")).toBe("");
    expect(
      page.querySelector(".site-footer .footer-logo")?.getAttribute("alt"),
    ).toBe("");
    const footer = [...page.querySelectorAll(".site-footer p")].map((p) =>
      p.textContent?.replace(/\s+/g, " ").trim(),
    );
    expect(footer[0]).toBe(
      "Desktop and browser game · Portfolio demonstration",
    );
    expect(footer[1]).toMatch(/^© \d{4} LayerLoop\. Built by NM Dev\.$/);
  });

  it("shows the one Python engine and the three places it runs", () => {
    const places = [...page.querySelectorAll("#engine .place h3")].map(
      (heading) => heading.textContent,
    );
    expect(places).toEqual(["Desktop game", "Browser", "Command line"]);
    expect(page.querySelector('.site-nav a[href="#engine"]')).not.toBeNull();
  });

  it("links only to sections that exist", () => {
    const ids = new Set(
      [...page.querySelectorAll("[id]")].map((element) => element.id),
    );
    for (const link of page.querySelectorAll('a[href^="#"]'))
      expect(ids.has(link.getAttribute("href")!.slice(1))).toBe(true);
  });

  it("names the Academy's lessons as the game does", () => {
    const titles = [...page.querySelectorAll(".lesson-list strong")].map(
      (item) => item.textContent,
    );
    expect(titles).toEqual(lessons.map((lesson) => lesson.title));
  });

  it("gives every image its size and alternative text", () => {
    for (const image of page.querySelectorAll("img")) {
      expect(image.getAttribute("width")).toBeTruthy();
      expect(image.getAttribute("height")).toBeTruthy();
      expect(image.hasAttribute("alt")).toBe(true);
      const src = image.getAttribute("src")!;
      expect(existsSync(`public/${src.replace("./", "")}`)).toBe(true);
    }
  });
});

describe("the site files", () => {
  const visible = (folder: string) =>
    readdirSync(folder).filter((name) => !name.startsWith("."));

  it("include the brand files, icons, and screenshots the pages use", () => {
    expect(visible("public/brand").sort()).toEqual([
      "logo-dark.svg",
      "logo.svg",
      "mark.svg",
    ]);
    for (const file of [
      "favicon.ico",
      "favicon.svg",
      "apple-touch-icon.png",
      "og-image.jpg",
      "manifest.webmanifest",
      "sitemap.xml",
    ])
      expect(existsSync(`public/${file}`)).toBe(true);
  });

  it("list every page in the sitemap, the Hebrew one included, and every manifest icon exists", () => {
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    expect(
      [...sitemap.matchAll(/<loc>(.+)<\/loc>/g)].map((match) => match[1]),
    ).toEqual([pages.site.url, `${pages.site.url}he/`, pages.app.url]);
    const manifest = JSON.parse(
      readFileSync("public/manifest.webmanifest", "utf8"),
    ) as {
      icons: { src: string }[];
      theme_color: string;
      background_color: string;
    };
    for (const icon of manifest.icons)
      expect(existsSync(`public/${icon.src}`)).toBe(true);
    expect(manifest.theme_color).toBe("#eceef1");
    expect(manifest.background_color).toBe(manifest.theme_color);
  });
});

describe("the version", () => {
  it("is the same in the Python package, its pyproject, and package.json", () => {
    const pyproject = /^version = "(.+)"$/m.exec(
      readFileSync("python/pyproject.toml", "utf8"),
    );
    const init = /__version__ = "(.+)"/.exec(
      readFileSync("python/src/layerloop/__init__.py", "utf8"),
    );
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
      version: string;
    };
    expect(pyproject?.[1]).toBe(pkg.version);
    expect(init?.[1]).toBe(pkg.version);
  });
});

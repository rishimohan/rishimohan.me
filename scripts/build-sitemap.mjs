import { readFileSync, writeFileSync } from "fs";
import { globby } from "globby";
import matter from "gray-matter";
import prettier from "prettier";

async function generate() {
  const prettierConfig = await prettier.resolveConfig("./.prettierrc.js");
  const pages = await globby([
    "pages/*.js",
    "data/**/*.md",
    "!data/*.md",
    "!pages/_*.js",
    "!pages/api",
  ]);

  const sitemap = `
    <?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        ${pages
          .filter(
            (page) =>
              !page.endsWith(".md") ||
              matter(readFileSync(page, "utf8")).data.published !== false
          )
          .map((page) => {
            const path = page
              .replace("pages", "")
              .replace("data", "")
              .replace(".js", "")
              .replace(".md", "");
            const route = path === "/index" ? "" : path;

            return `
              <url>
                  <loc>${`https://rishimohan.me${route}`}</loc>
              </url>
            `;
          })
          .join("")}
    </urlset>
    `;

  const formatted = prettier.format(sitemap, {
    ...prettierConfig,
    parser: "html",
  });

  // eslint-disable-next-line no-sync
  writeFileSync("public/sitemap.xml", formatted);
}

generate();

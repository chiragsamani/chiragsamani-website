import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export default function (eleventyConfig) {
  // Cache-busting: /assets/css/site.css -> /assets/css/site.css?v=<content hash>
  eleventyConfig.addFilter("v", (url) => {
    try {
      const hash = createHash("md5").update(readFileSync("src" + url)).digest("hex").slice(0, 10);
      return `${url}?v=${hash}`;
    } catch (e) {
      return url;
    }
  });

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.addPassthroughCopy({ "src/assets/img/favicon.svg": "favicon.svg" });

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  eleventyConfig.addFilter("displayDate", (value) => {
    const d = new Date(value);
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  });

  eleventyConfig.addFilter("isoDate", (value) => new Date(value).toISOString().slice(0, 10));

  eleventyConfig.addFilter("byDateDesc", (list) =>
    [...list].sort((a, b) => new Date(b.date) - new Date(a.date))
  );

  eleventyConfig.addFilter("limit", (list, n) => list.slice(0, n));

  eleventyConfig.addFilter("authorities", (list) => [...new Set(list.map((u) => u.authority))]);

  eleventyConfig.addFilter("slugify2", (s) =>
    String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
  );

  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));

  // Server-render the next three deadlines (from the build date) so the page doesn't shift
  // when the browser recalculates them for today.
  eleventyConfig.addFilter("nextDeadlines", (data) => {
    const now = new Date(Date.now() + 330 * 60000);
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const items = (data.fixed || []).map((f) => {
      const [y, m, d] = f.date.split("-").map(Number);
      return { t: Date.UTC(y, m - 1, d), title: f.title };
    });
    for (let k = 0; k < 3; k++) {
      (data.monthly || []).forEach((r) => items.push({ t: Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + k, r.day), title: r.title }));
    }
    return items.filter((i) => i.t >= today).sort((a, b) => a.t - b.t).slice(0, 3).map((i) => {
      const d = new Date(i.t);
      const days = Math.round((i.t - today) / 86400000);
      return {
        iso: d.toISOString().slice(0, 10),
        label: `${d.getUTCDate()} ${months[d.getUTCMonth()]}`,
        title: i.title,
        left: days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : `In ${days} days`,
        soon: days <= 7,
      };
    });
  });

  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByGlob("src/blog/posts/*.md").sort((a, b) => b.date - a.date)
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}

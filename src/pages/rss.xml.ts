import { loadRenderers } from "astro:container"
import { render } from "astro:content"
import { getContainerRenderer as getMdxRenderer } from "@astrojs/mdx"
import { getContainerRenderer as getPreactRenderer } from "@astrojs/preact"
import rss from "@astrojs/rss"
import type { APIRoute } from "astro"
import { experimental_AstroContainer as AstroContainer } from "astro/container"
import { getPosts } from "~/posts"

/**
 * Turns a post's rendered HTML into markup that works inside a feed reader: drops the dark-mode
 * copy of themed images, removes interactive islands, and makes every link and image absolute.
 */
const toFeedHtml = (html: string, link: URL) => {
  return (
    html
      // `ThemedImage` renders a light and a dark image. Readers would show both, so keep the light one.
      .replace(/<img\b[^>]*class="hidden dark:block"[^>]*>/g, "")
      // Islands need the site's scripts to run, which readers never load, so link to the demo instead.
      .replace(
        /<astro-island\b[\s\S]*?<\/astro-island>/g,
        `<p><a href="${link}">Try the interactive demo on the website.</a></p>`,
      )
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "")
      .replace(
        /\s(href|src)="(\/[^/"][^"]*|\/)"/g,
        (_, attr, path) => ` ${attr}="${new URL(path, link)}"`,
      )
      .replace(/\ssrcset="[^"]*"/g, "")
  )
}

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts()
  const sorted = posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())

  const renderers = await loadRenderers([getMdxRenderer(), getPreactRenderer()])
  const container = await AstroContainer.create({ renderers })
  const siteUrl = site ?? new URL(import.meta.env.SITE)

  const items = await Promise.all(
    sorted.map(async post => {
      const { Content } = await render(post)
      const html = await container.renderToString(Content)
      const link = new URL(`/posts/${post.id}/`, siteUrl)

      return {
        title: post.data.title,
        pubDate: post.data.pubDate,
        description: post.data.description,
        link: link.href,
        content: toFeedHtml(html, link),
        categories: post.data.tags,
      }
    }),
  )

  return rss({
    title: "Piotr Kulpinski's Blog",
    description: "Notes on software, SEO, open source, and shipping small things.",
    site: siteUrl,
    items,
    customData: "<language>en-us</language>",
  })
}

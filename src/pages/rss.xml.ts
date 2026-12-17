import { getContainerRenderer as getMdxRenderer } from "@astrojs/mdx"
import { getContainerRenderer as getPreactRenderer } from "@astrojs/preact"
import rss from "@astrojs/rss"
import type { APIRoute } from "astro"
import { experimental_AstroContainer as AstroContainer } from "astro/container"
import { loadRenderers } from "astro:container"
import { render } from "astro:content"
import { parse } from "node-html-parser"
import { getPosts } from "~/posts"

/**
 * Turns a post's rendered HTML into markup that works inside a feed reader: drops the dark-mode
 * copy of themed images, removes interactive islands, and makes every link and image absolute.
 */
function toFeedHtml(html: string, link: URL) {
  // By default the parser keeps `<pre>` contents as raw text. Shiki's spans inside it need parsing.
  const root = parse(html, { blockTextElements: { script: true, noscript: true, style: true } })

  // `ThemedImage` renders a light and a dark image. Readers would show both, so keep the light one.
  for (const image of root.querySelectorAll("img")) {
    if (image.classList.contains("dark:block")) image.remove()
  }

  // Islands need the site's scripts to run, which readers never load, so link to the demo instead.
  for (const island of root.querySelectorAll("astro-island")) {
    island.replaceWith(`<p><a href="${link}">Try the interactive demo on the website.</a></p>`)
  }

  // Shiki wraps every token in a span colored with the site's CSS variables. Readers have neither the
  // variables nor, usually, inline styles, so plain code reads the same at a fraction of the size.
  for (const pre of root.querySelectorAll("pre.astro-code")) {
    const language = pre.getAttribute("data-language")
    const className = language ? ` class="language-${language}"` : ""
    const code = pre.text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    pre.replaceWith(`<pre><code${className}>${code}</code></pre>`)
  }

  for (const element of root.querySelectorAll("script, style")) {
    element.remove()
  }

  for (const element of root.querySelectorAll("[href], [src]")) {
    for (const attribute of ["href", "src"]) {
      const value = element.getAttribute(attribute)
      // Absolute URLs stay untouched, so the serializer leaves their attributes as they were.
      if (value && !URL.canParse(value)) element.setAttribute(attribute, new URL(value, link).href)
    }
  }

  // Responsive candidates point at relative paths, and readers do fine with the single `src`.
  for (const element of root.querySelectorAll("[srcset]")) {
    element.removeAttribute("srcset")
  }

  return root.toString()
}

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts()

  const renderers = await loadRenderers([getMdxRenderer(), getPreactRenderer()])
  const container = await AstroContainer.create({ renderers })
  const siteUrl = site ?? new URL(import.meta.env.SITE)

  const items = await Promise.all(
    posts.map(async post => {
      const { Content } = await render(post)
      const html = await container.renderToString(Content)
      const link = new URL(`/posts/${post.id}/`, siteUrl)

      // Keep the IDs readers saved before the domain move so old posts stay read.
      const legacyPost = post.data.pubDate < new Date("2026-12-17")

      return {
        title: post.data.title,
        pubDate: post.data.pubDate,
        description: post.data.description,
        link: link.href,
        customData: legacyPost
          ? `<guid isPermaLink="true">https://kulpinski.dev${link.pathname}</guid>`
          : undefined,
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

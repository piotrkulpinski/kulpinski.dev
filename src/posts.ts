import { sortBy } from "@underpin/utils"
import { getCollection } from "astro:content"

/**
 * Whether this build includes draft posts: in dev, and on Cloudflare Pages preview builds (every
 * branch except `main`). Production builds and local `astro build` leave drafts out.
 */
const includeDrafts =
  import.meta.env.DEV || (!!process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== "main")

/**
 * Returns the posts this build publishes, newest first.
 */
export async function getPosts() {
  const posts = await getCollection("posts", ({ data }) => includeDrafts || !data.isDraft)

  return sortBy(posts, post => post.data.pubDate, { order: "desc" })
}

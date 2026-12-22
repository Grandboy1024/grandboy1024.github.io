import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";
import { chineseNumber } from "./utils/postSeries";

export const BLOG_PATH = "src/content/posts";

const posts = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${BLOG_PATH}` }),
  schema: ({ image }) =>
    z
      .object({
        author: z.string().default(config.site.author),
        pubDatetime: z.date(),
        modDatetime: z.date().optional().nullable(),
        title: z.string(),
        series: z.string().trim().min(1).optional(),
        order: z.number().int().positive().optional(),
        featured: z.boolean().optional(),
        draft: z.boolean().optional(),
        tags: z.array(z.string()).default(["others"]),
        ogImage: image().or(z.string()).optional(),
        description: z.string(),
        canonicalURL: z.string().optional(),
        hideEditPost: z.boolean().optional(),
        hideToc: z.boolean().optional(),
        // An empty value means "not set", so the site timezone applies.
        timezone: z
          .string()
          .optional()
          .transform(tz => tz || undefined),
      })
      .refine(
        data => (data.series === undefined) === (data.order === undefined),
        {
          message: "系列文章需要同时填写 series 和 order",
        }
      )
      .transform(data => ({
        ...data,
        title: data.order
          ? `${chineseNumber(data.order)}、${data.title}`
          : data.title,
      })),
});

const pages = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    ogImage: z.string().optional(),
    canonicalURL: z.string().optional(),
  }),
});

export const collections = { posts, pages };

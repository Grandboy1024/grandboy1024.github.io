import type { CollectionEntry } from "astro:content";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import config from "@/config";
import { getPostUrl } from "./getPostPaths";
import { getWordCount } from "./getWordCount";
import { resolveTimezone } from "./resolveTimezone";
import { toTransitionName } from "./toTransitionName";

dayjs.extend(utc);
dayjs.extend(timezone);

export type PostSortOrder =
  | "reading"
  | "updated-desc"
  | "updated-asc"
  | "pub-desc"
  | "pub-asc"
  | "title-asc"
  | "title-desc";

export interface SerializedPost {
  title: string;
  description: string;
  url: string;
  transitionName: string;
  pubTimestamp: number;
  updatedTimestamp: number;
  datetimeIso: string;
  formattedDate: string;
  wordCount: string;
  isModified: boolean;
}

/**
 * Serializes post entries into lightweight metadata for client-side sorting,
 * per-page sizing, and infinite-scroll rendering.
 */
export async function serializePosts(
  posts: CollectionEntry<"posts">[],
  locale?: string
): Promise<SerializedPost[]> {
  const serialized = posts.map(async post => {
    const { id, data, filePath } = post;
    const {
      title,
      description,
      pubDatetime,
      modDatetime,
      timezone: postTz,
    } = data;
    const isModified = Boolean(modDatetime && modDatetime > pubDatetime);
    const activeDatetime =
      isModified && modDatetime ? modDatetime : pubDatetime;
    const tz = resolveTimezone(postTz ?? config.site.timezone);
    const dt = dayjs(activeDatetime).tz(tz);

    return {
      title,
      description,
      url: getPostUrl(id, filePath, locale),
      transitionName: toTransitionName(id),
      pubTimestamp: Math.floor(new Date(pubDatetime).getTime() / 1000),
      updatedTimestamp: Math.floor(
        new Date(modDatetime ?? pubDatetime).getTime() / 1000
      ),
      datetimeIso: dt.toISOString(),
      formattedDate: dt.format("D MMM, YYYY HH:mm"),
      wordCount: await getWordCount(post),
      isModified,
    };
  });
  return Promise.all(serialized);
}

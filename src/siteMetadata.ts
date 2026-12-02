import type { GravatarProfile } from "./types/gravatar";

export const SITE_METADATA = {
  title: "Meow!",
  discord: {
    siteName: "v1.2",
    crawlerUserAgent: "discordbot",
  },
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function renderDiscordMetadata(
  origin: string,
  profile: GravatarProfile | null,
): string {
  const title = profile?.displayName ?? SITE_METADATA.title;
  const description = profile?.aboutMe ?? "";
  const image = profile?.avatarUrl;
  const escapedTitle = escapeHtml(title);
  const escapedDescription = escapeHtml(description);
  const tags = [
    '<meta name="description" content="' + escapedDescription + '">',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escapeHtml(SITE_METADATA.discord.siteName)}">`,
    `<meta property="og:title" content="${escapedTitle}">`,
    `<meta property="og:description" content="${escapedDescription}">`,
    `<meta property="og:url" content="${escapeHtml(origin)}/">`,
  ];

  if (image) {
    const escapedImage = escapeHtml(image);
    tags.push(
      `<meta property="og:image" content="${escapedImage}">`,
      `<meta property="og:image:alt" content="${escapedTitle}">`,
    );
  }

  tags.push(
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${escapedTitle}">`,
    `<meta name="twitter:description" content="${escapedDescription}">`,
  );
  if (image) {
    tags.push(`<meta name="twitter:image" content="${escapeHtml(image)}">`);
  }

  return tags.join("\n    ");
}

export async function resolveDiscordMetadata(
  origin: string,
  userAgent: string,
  loadProfile: () => Promise<GravatarProfile>,
): Promise<string> {
  let profile: GravatarProfile | null = null;
  if (
    userAgent
      .toLowerCase()
      .includes(SITE_METADATA.discord.crawlerUserAgent)
  ) {
    try {
      profile = await loadProfile();
    } catch (error) {
      console.error("Could not load the Gravatar Discord preview.", error);
    }
  }

  return renderDiscordMetadata(origin, profile);
}

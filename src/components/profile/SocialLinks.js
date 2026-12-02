import { computed } from "vue";
import { useLocale } from "../../locales";
const ACCOUNT_ICONS = {
  github: "/icons/social/github.svg",
  gitlab: "/icons/social/gitlab.svg",
  twitch: "/icons/social/twitch.svg",
  twitter: "/icons/social/twitter.svg",
  x: "/icons/social/twitter.svg"
};
const supplementalLinks = [
  {
    label: "Spotify",
    href: "https://open.spotify.com/user/bz0ehekfzr3myv479smn7jay3",
    icon: "/icons/social/spotify.svg"
  },
  {
    label: "Telegram",
    href: "https://t.me/kittentm",
    icon: "/icons/social/telegram.svg"
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCEFgrhkxpa0ndxdYRf04n1A",
    icon: "/icons/social/youtube.svg"
  },
  {
    labelKey: "primaryGit",
    href: "https://git.crafterpika.cc/kittentm",
    icon: "/icons/social/forgejo.svg"
  },
  {
    labelKey: "spacebarGit",
    href: "https://source.mystiko.ink/kitten",
    icon: "/icons/social/git.svg"
  }
];
function useSocialLinks(props) {
  const { t } = useLocale();
  const links = computed(() => {
    const profileLinks = props.accounts.map((account) => ({
      label: account.shortname === "twitter" ? "Twitter" : account.name,
      href: account.url,
      icon: ACCOUNT_ICONS[account.shortname]
    }));
    const profileUrls = new Set(profileLinks.map((link) => link.href));
    return [
      ...profileLinks,
      ...supplementalLinks.filter((link) => !profileUrls.has(link.href))
    ].map((link) => ({
      ...link,
      label: link.labelKey ? t(link.labelKey) : link.label ?? ""
    }));
  });
  return { t, links };
}
export {
  useSocialLinks
};

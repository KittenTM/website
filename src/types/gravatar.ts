export interface GravatarAccount {
  display: string;
  name: string;
  shortname: string;
  url: string;
}

export interface GravatarProfile {
  aboutMe: string | null;
  accounts: GravatarAccount[];
  avatarUrl: string;
  currentLocation: string | null;
  displayName: string;
  profileUrl: string;
  pronouns: string | null;
}

/** 連絡先。url が null のものは表示しない（推測で URL を作らない） */
export type Contact = { label: string; handle: string; url: string | null };

export const CONTACTS: Contact[] = [
  {
    label: "MAIL",
    handle: "miuranosuketatsuya06@gmail.com",
    url: "mailto:miuranosuketatsuya06@gmail.com",
  },
  {
    label: "GITHUB",
    handle: "TatsuyaM2667",
    url: "https://github.com/TatsuyaM2667",
  },
  {
    label: "LINKEDIN",
    handle: "tatsuya-miura",
    url: "https://www.linkedin.com/in/tatsuya-miura-1bb48339a/",
  },
  { label: "X", handle: "@siryu2667", url: "https://x.com/siryu2667" },
  {
    label: "REDDIT",
    handle: "u/TatsuyaM2667",
    url: "https://www.reddit.com/user/TatsuyaM2667/",
  },
  {
    label: "INSTAGRAM",
    handle: "@tatsuya.m._.07",
    url: "https://www.instagram.com/tatsuya.m._.07/",
  },
  {
    label: "CRATES.IO",
    handle: "TatsuyaM2667",
    url: "https://crates.io/users/TatsuyaM2667",
  },
  {
    label: "NPM",
    handle: "tatsuyamiura2667",
    url: "https://www.npmjs.com/~tatsuyamiura2667",
  },
  {
    label: "AUR",
    handle: "Tatsuya-Muller",
    url: "https://aur.archlinux.org/packages?K=Tatsuya-Muller&SeB=m",
  },
];

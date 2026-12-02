const JAPANESE_CITIES: Record<string, string> = {
  Berlin: "ベルリン",
  Chicago: "シカゴ",
  Edinburgh: "エディンバラ",
  Fukuoka: "福岡",
  "Hong Kong": "香港",
  Kyoto: "京都",
  London: "ロンドン",
  "Los Angeles": "ロサンゼルス",
  Melbourne: "メルボルン",
  Montreal: "モントリオール",
  Naha: "那覇",
  "New York": "ニューヨーク",
  Osaka: "大阪",
  Paris: "パリ",
  Rome: "ローマ",
  Sapporo: "札幌",
  "San Francisco": "サンフランシスコ",
  Seattle: "シアトル",
  Seoul: "ソウル",
  Singapore: "シンガポール",
  Sydney: "シドニー",
  Taipei: "台北",
  Tokyo: "東京",
  Toronto: "トロント",
  Vancouver: "バンクーバー",
};

const JAPANESE_REGIONS: Record<string, string> = {
  Aichi: "愛知県",
  California: "カリフォルニア州",
  England: "イングランド",
  Fukuoka: "福岡県",
  Hokkaido: "北海道",
  Hiroshima: "広島県",
  Ishikawa: "石川県",
  Kagoshima: "鹿児島県",
  Kanagawa: "神奈川県",
  Kyoto: "京都府",
  Miyagi: "宮城県",
  Nagano: "長野県",
  Nara: "奈良県",
  Niigata: "新潟県",
  Okinawa: "沖縄県",
  Osaka: "大阪府",
  Scotland: "スコットランド",
  Tokyo: "東京都",
  Washington: "ワシントン州",
  Wales: "ウェールズ",
};

const JAPANESE_COUNTRIES: Record<string, string> = {
  Australia: "オーストラリア",
  Brazil: "ブラジル",
  Canada: "カナダ",
  China: "中国",
  France: "フランス",
  Germany: "ドイツ",
  India: "インド",
  Italy: "イタリア",
  Japan: "日本",
  "New Zealand": "ニュージーランド",
  "South Korea": "韓国",
  Spain: "スペイン",
  Taiwan: "台湾",
  "United Kingdom": "イギリス",
  "United States": "アメリカ合衆国",
};

const KATAKANA: Record<string, string> = {
  a: "ア",
  b: "ブ",
  c: "ク",
  d: "ド",
  e: "エ",
  f: "フ",
  g: "グ",
  h: "フ",
  i: "イ",
  j: "ジ",
  k: "ク",
  l: "ル",
  m: "ム",
  n: "ン",
  o: "オ",
  p: "プ",
  q: "ク",
  r: "ル",
  s: "ス",
  t: "ト",
  u: "ウ",
  v: "ヴ",
  w: "ウ",
  x: "クス",
  y: "イ",
  z: "ズ",
  ka: "カ",
  ki: "キ",
  ku: "ク",
  ke: "ケ",
  ko: "コ",
  ga: "ガ",
  gi: "ギ",
  gu: "グ",
  ge: "ゲ",
  go: "ゴ",
  sa: "サ",
  si: "シ",
  su: "ス",
  se: "セ",
  so: "ソ",
  za: "ザ",
  zi: "ジ",
  zu: "ズ",
  ze: "ゼ",
  zo: "ゾ",
  ta: "タ",
  ti: "ティ",
  tu: "トゥ",
  te: "テ",
  to: "ト",
  da: "ダ",
  di: "ディ",
  du: "ドゥ",
  de: "デ",
  do: "ド",
  na: "ナ",
  ni: "ニ",
  nu: "ヌ",
  ne: "ネ",
  no: "ノ",
  ha: "ハ",
  hi: "ヒ",
  hu: "フ",
  he: "ヘ",
  ho: "ホ",
  ba: "バ",
  bi: "ビ",
  bu: "ブ",
  be: "ベ",
  bo: "ボ",
  pa: "パ",
  pi: "ピ",
  pu: "プ",
  pe: "ペ",
  po: "ポ",
  ma: "マ",
  mi: "ミ",
  mu: "ム",
  me: "メ",
  mo: "モ",
  ya: "ヤ",
  yi: "イ",
  yu: "ユ",
  ye: "イェ",
  yo: "ヨ",
  ra: "ラ",
  ri: "リ",
  ru: "ル",
  re: "レ",
  ro: "ロ",
  wa: "ワ",
  wi: "ウィ",
  we: "ウェ",
  wo: "ウォ",
  va: "ヴァ",
  vi: "ヴィ",
  vu: "ヴ",
  ve: "ヴェ",
  vo: "ヴォ",
  kya: "キャ",
  kyu: "キュ",
  kyo: "キョ",
  sha: "シャ",
  shu: "シュ",
  sho: "ショ",
  cha: "チャ",
  chu: "チュ",
  cho: "チョ",
  rya: "リャ",
  ryu: "リュ",
  ryo: "リョ",
};

function romanizedNameToKatakana(name: string): string {
  const normalized = name
    .replace(/[æÆ]/g, "ae")
    .replace(/[œŒ]/g, "oe")
    .replace(/[ß]/g, "ss")
    .replace(/[øØ]/g, "o")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  let result = "";

  for (let index = 0; index < normalized.length;) {
    const remaining = normalized.slice(index);
    if (!/[a-z]/.test(normalized[index])) {
      result += normalized[index] === " " ? "・" : normalized[index];
      index += 1;
      continue;
    }

    if (remaining.startsWith("tion") || remaining.startsWith("sion")) {
      result += remaining.startsWith("tion") ? "ション" : "ジョン";
      index += 4;
      continue;
    }
    if (remaining.startsWith("sh")) {
      result += "シ";
      index += 2;
      continue;
    }
    if (remaining.startsWith("ch")) {
      result += "チ";
      index += 2;
      continue;
    }
    if (remaining.startsWith("ts")) {
      result += "ツ";
      index += 2;
      continue;
    }
    if (remaining.startsWith("ph")) {
      result += "フ";
      index += 2;
      continue;
    }
    if (remaining.startsWith("th")) {
      result += "ス";
      index += 2;
      continue;
    }
    if (remaining.startsWith("qu")) {
      result += "ク";
      index += 2;
      continue;
    }
    if (remaining.startsWith("wh")) {
      result += "ウ";
      index += 2;
      continue;
    }
    if (
      normalized[index] === normalized[index + 1] &&
      /[bcdfghjklmnpqrstvwxyz]/.test(normalized[index]) &&
      normalized[index] !== "n"
    ) {
      result += "ッ";
      index += 1;
      continue;
    }
    if (
      normalized[index] === "n" &&
      (index === normalized.length - 1 ||
        !/[aeiouy]/.test(normalized[index + 1]))
    ) {
      result += "ン";
      index += 1;
      continue;
    }

    const syllable = ["", "", ""]
      .map((_, length) => normalized.slice(index, index + 3 - length))
      .find((candidate) => candidate && KATAKANA[candidate]);
    if (syllable) {
      result += KATAKANA[syllable];
      index += syllable.length;
      continue;
    }

    const character = normalized[index];
    result += KATAKANA[character] ?? character;
    index += 1;
  }

  return result;
}

function localizeCountry(country: string): string {
  const knownTranslation = JAPANESE_COUNTRIES[country];
  if (knownTranslation) return knownTranslation;
  if (/^[A-Z]{2}$/.test(country)) {
    return new Intl.DisplayNames(["ja-JP"], { type: "region" }).of(country) ??
      country;
  }
  return romanizedNameToKatakana(country);
}

export function localizeVisitorLocation(
  location: string,
  locale: "en" | "ja",
): string {
  if (locale === "en") return location;

  const parts = location.split(",").map((part) => part.trim());
  return parts
    .map((part, index) => {
      if (index === parts.length - 1) return localizeCountry(part);
      if (index === 1) {
        return JAPANESE_REGIONS[part] ?? romanizedNameToKatakana(part);
      }
      return JAPANESE_CITIES[part] ?? romanizedNameToKatakana(part);
    })
    .join("、");
}

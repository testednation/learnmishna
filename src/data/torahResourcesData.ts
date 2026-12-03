import { TRACTATE_BY_SLUG } from '../services/offlineStore';

export type ResourceCategory =
  | 'Audio & Video Shiurim'
  | 'Classic Texts & Print'
  | 'Halachah & Practical'
  | 'Daily Cycles & Chassidus';

export interface AuthoritativeTorahResource {
  id: string;
  orderNumber: number;
  name: string;
  hebrewName?: string;
  category: ResourceCategory;
  organization: string;
  summary: string;
  highlights: string;
  homeUrl: string;
  buildChapterUrl: (slug: string, tractateName: string, chapter: number, mishnah?: number) => string;
  chapterLinkLabel: string;
}

export interface ClassicMefareshGuide {
  id: string;
  name: string;
  hebrewName: string;
  author: string;
  era: string;
  focus: string;
  bestFor: string;
  sefariaPrefix?: string;
}

export interface OrderHalachicMapping {
  orderId: string;
  orderName: string;
  orderHeName: string;
  bavliCoverage: string;
  yerushalmiCoverage: string;
  rambamBooks: string;
  shulchanAruch: string;
  starterSlug: string;
  starterLabel: string;
}

function cleanTractateQuery(slug: string, tractateName: string): string {
  return tractateName || slug.replace(/^Mishnah_/, '').replace(/_/g, ' ');
}

export const AUTHORITATIVE_TORAH_RESOURCES: AuthoritativeTorahResource[] = [
  {
    id: 'ou-allmishnah',
    orderNumber: 1,
    name: 'OU Torah · AllMishnah',
    hebrewName: 'כל המשנה',
    category: 'Audio & Video Shiurim',
    organization: 'Orthodox Union Torah Initiatives',
    summary:
      'Complete Mishnah-by-Mishnah audio and video shiurim covering all six orders with clear English explanations, Rabbi Moshe Walter, Rabbi Avi Zakutinsky, and Mishnah Yomit tracks.',
    highlights: 'Audio & video shiurim · Mishnah Yomit · Introductory overviews',
    homeUrl: 'https://outorah.org/series/3720',
    buildChapterUrl: (slug, tractateName, chapter) => {
      const q = encodeURIComponent(`Mishnah ${cleanTractateQuery(slug, tractateName)} ${chapter}`);
      return `https://outorah.org/search/?q=${q}`;
    },
    chapterLinkLabel: 'Find Shiurim on OU Torah',
  },
  {
    id: 'sefaria-library',
    orderNumber: 2,
    name: 'Sefaria Classical Library',
    hebrewName: 'ספריא',
    category: 'Classic Texts & Print',
    organization: 'Sefaria Open Torah Archive',
    summary:
      'Complete bilingual Mishnah linked line-by-line to Talmud Bavli, Yerushalmi, Tosefta, Bartenura, Tosafot Yom Tov, Rambam, Mishneh Torah, Shulchan Aruch, and community source sheets.',
    highlights: 'Line-by-line cross-references · Manuscripts · Classic Meforshim',
    homeUrl: 'https://www.sefaria.org/texts/Mishnah',
    buildChapterUrl: (slug, _name, chapter, mishnah) => {
      const ref = mishnah ? `${slug}.${chapter}.${mishnah}` : `${slug}.${chapter}`;
      return `https://www.sefaria.org/${encodeURIComponent(ref)}`;
    },
    chapterLinkLabel: 'Open Exact Passage on Sefaria',
  },
  {
    id: 'chabad-org',
    orderNumber: 3,
    name: 'Chabad.org · Mishnah & Daily Study',
    hebrewName: 'חב״ד',
    category: 'Daily Cycles & Chassidus',
    organization: 'Chabad-Lubavitch Media Center',
    summary:
      'Authoritative English Mishnah study guides, Rambam Mishneh Torah daily study, Pirkei Avot commentaries, and Chassidic insights illuminating the inner meaning of Mishnaic teachings.',
    highlights: 'Daily Rambam · Pirkei Avot · Chassidic explanations & stories',
    homeUrl: 'https://www.chabad.org/library/article_cdo/aid/371510/jewish/Mishnah-Study.htm',
    buildChapterUrl: (slug, tractateName, chapter) => {
      const q = encodeURIComponent(`Mishnah ${cleanTractateQuery(slug, tractateName)} chapter ${chapter}`);
      return `https://www.chabad.org/search/results.asp?searchWord=${q}`;
    },
    chapterLinkLabel: 'Search Chapter on Chabad.org',
  },
  {
    id: 'yutorah',
    orderNumber: 4,
    name: 'YUTorah Online',
    hebrewName: 'ישיבה יוניברסיטי',
    category: 'Audio & Video Shiurim',
    organization: 'Yeshiva University · RIETS',
    summary:
      'Over 350,000 recorded audio and written shiurim from Roshei Yeshiva and scholars, including complete tractate series on Berakhot, Shabbat, Avot, Bava Kamma, and Kodashim.',
    highlights: 'In-depth Yeshiva shiurim · Printable source sheets · Audio downloads',
    homeUrl: 'https://www.yutorah.org/',
    buildChapterUrl: (slug, tractateName, chapter) => {
      const q = encodeURIComponent(`Mishnah ${cleanTractateQuery(slug, tractateName)} ${chapter}`);
      return `https://www.yutorah.org/search/?q=${q}`;
    },
    chapterLinkLabel: 'Browse Shiurim on YUTorah',
  },
  {
    id: 'torahanytime',
    orderNumber: 5,
    name: 'TorahAnytime',
    category: 'Audio & Video Shiurim',
    organization: 'TorahAnytime Global Archive',
    summary:
      'Thousands of inspiring Mishnah Yomit, Pirkei Avot, and halachic video and audio classes from leading contemporary Maggidei Shiur and Rabbanim worldwide.',
    highlights: 'Daily Mishnah Yomit video · Practical halachah · Mobile audio',
    homeUrl: 'https://www.torahanytime.com/',
    buildChapterUrl: (slug, tractateName, chapter) => {
      const q = encodeURIComponent(`Mishnah ${cleanTractateQuery(slug, tractateName)} ${chapter}`);
      return `https://www.torahanytime.com/search?q=${q}`;
    },
    chapterLinkLabel: 'Watch Classes on TorahAnytime',
  },
  {
    id: 'kol-halashon',
    orderNumber: 6,
    name: 'Kol Halashon',
    hebrewName: 'קול הלשון',
    category: 'Audio & Video Shiurim',
    organization: 'Kol Halashon Torah Library',
    summary:
      'One of the world’s largest Yeshiva audio repositories offering complete Mishnayot cycles in English, Hebrew, and Yiddish, including classic Bartenura and Kehati readings.',
    highlights: 'English, Hebrew & Yiddish · Full Shas Mishnayot audio cycles',
    homeUrl: 'https://www2.kolhalashon.com/',
    buildChapterUrl: (slug, tractateName) => {
      const q = encodeURIComponent(`Mishnah ${cleanTractateQuery(slug, tractateName)}`);
      return `https://www2.kolhalashon.com/#/regularSite/searchResults/${q}`;
    },
    chapterLinkLabel: 'Listen on Kol Halashon',
  },
  {
    id: 'mishnah-yomit',
    orderNumber: 7,
    name: 'MishnahYomit.com',
    hebrewName: 'משנה יומית',
    category: 'Daily Cycles & Chassidus',
    organization: 'World Mishnah Yomit Program',
    summary:
      'Dedicated daily two-Mishnah study portal with structured calendars, concise English study guides, review quizzes, and Siyum resources following the global 6-year cycle.',
    highlights: 'Global 2-a-day cycle · Concise English summaries · Review aids',
    homeUrl: 'https://mishnahyomit.com/',
    buildChapterUrl: (slug, tractateName, chapter) => {
      const q = encodeURIComponent(`${cleanTractateQuery(slug, tractateName)} ${chapter}`);
      return `https://mishnahyomit.com/?s=${q}`;
    },
    chapterLinkLabel: 'View Study Notes on MishnahYomit',
  },
  {
    id: 'hebrewbooks',
    orderNumber: 8,
    name: 'HebrewBooks.org',
    hebrewName: 'ספרי עברית',
    category: 'Classic Texts & Print',
    organization: 'Society for the Preservation of Hebrew Books',
    summary:
      'Free archival scans of traditional Vilna/Romm printed Mishnayot with full classic margins: Yachin u’Boaz (Tiferet Yisrael), Tosafot Rabbi Akiva Eiger, and Melechet Shlomo.',
    highlights: 'Traditional Vilna print scans · Classic Acharonim · Printable PDFs',
    homeUrl: 'https://hebrewbooks.org/',
    buildChapterUrl: (slug, tractateName) => {
      const tr = TRACTATE_BY_SLUG[slug];
      const q = encodeURIComponent(`משניות ${tr?.heName || tractateName}`);
      return `https://hebrewbooks.org/home?q=${q}`;
    },
    chapterLinkLabel: 'Find Print Editions on HebrewBooks',
  },
  {
    id: 'alhatorah',
    orderNumber: 9,
    name: 'AlHaTorah.org',
    hebrewName: 'על התורה',
    category: 'Classic Texts & Print',
    organization: 'AlHaTorah Library',
    summary:
      'Scholarly digital beit midrash featuring parallel Rabbinic commentaries, Rishonim, concordances, and thematic topical essays connecting Mishnah to Tanakh and Halachah.',
    highlights: 'Parallel Rishonim · Concordance · Thematic Halachic indices',
    homeUrl: 'https://alhatorah.org/',
    buildChapterUrl: (slug, tractateName) => {
      const tr = TRACTATE_BY_SLUG[slug];
      const q = encodeURIComponent(tr?.heName || cleanTractateQuery(slug, tractateName));
      return `https://alhatorah.org/Search?q=${q}`;
    },
    chapterLinkLabel: 'Explore on AlHaTorah',
  },
  {
    id: 'torah-org-aish',
    orderNumber: 10,
    name: 'Torah.org & Aish.com',
    category: 'Halachah & Practical',
    organization: 'Project Genesis & Aish HaTorah',
    summary:
      'Accessible weekly essays and practical Jewish ethics drawn from Pirkei Avot, Shabbat, Berakhot, and the Six Orders — bridging classical Tannaitic wisdom with everyday life.',
    highlights: 'Pirkei Avot series · Practical halachah · Stories & essays',
    homeUrl: 'https://torah.org/',
    buildChapterUrl: (slug, tractateName) => {
      const q = encodeURIComponent(`Mishnah ${cleanTractateQuery(slug, tractateName)}`);
      return `https://torah.org/?s=${q}`;
    },
    chapterLinkLabel: 'Read Essays on Torah.org',
  },
];

export const CLASSIC_MEFORSHIM_GUIDE: ClassicMefareshGuide[] = [
  {
    id: 'bartenura',
    name: 'Rabbi Ovadia of Bartenura',
    hebrewName: 'רבי עובדיה מברטנורא',
    author: 'R. Ovadia ben Avraham (Bertinoro & Jerusalem)',
    era: 'c. 1445–1515 CE',
    focus:
      'The universal baseline commentary printed alongside every Mishnah. Synthesizes the Talmud’s conclusion and Rashi’s clarity into concise, lucid phrase-by-phrase explanations.',
    bestFor: 'First reading of any Mishnah to grasp plain meaning and accepted halachah.',
    sefariaPrefix: 'Bartenura_on_',
  },
  {
    id: 'rambam',
    name: 'Rambam · Peirush HaMishnayot',
    hebrewName: 'פירוש המשנה לרמב״ם',
    author: 'Rabbi Moshe ben Maimon (Maimonides)',
    era: '1138–1204 CE',
    focus:
      'Composed in Judeo-Arabic before his Mishneh Torah. Explains foundational legal principles, scientific and agricultural background, philosophical introductions (such as Shemonah Perakim on Avot), and final halachic rulings.',
    bestFor: 'Understanding overarching principles, definitions, and final halachic decisions.',
    sefariaPrefix: 'Rambam_on_',
  },
  {
    id: 'tosafot-yom-tov',
    name: 'Tosafot Yom Tov',
    hebrewName: 'תוספות יום טוב',
    author: 'Rabbi Yom-Tov Lipmann Heller (Prague & Krakow)',
    era: '1579–1654 CE',
    focus:
      'Expands and critically analyzes Bartenura just as Tosafot expands Rashi on the Talmud — reconciling textual nuances, alternative Rishonim, and subtle halachic questions.',
    bestFor: 'Deeper analytical study after reading Bartenura.',
    sefariaPrefix: 'Tosafot_Yom_Tov_on_',
  },
  {
    id: 'ikar-tosafot-yom-tov',
    name: 'Ikar Tosafot Yom Tov',
    hebrewName: 'עיקר תוספות יום טוב',
    author: 'Rabbi Meshulam ben Yoel HaKohen',
    era: '18th Century',
    focus:
      'An abridged, crisp distillation of Tosafot Yom Tov’s key resolutions and textual clarifications, historically printed in compact Mishnayot volumes.',
    bestFor: 'Quickly capturing Tosafot Yom Tov’s main point during daily learning.',
    sefariaPrefix: 'Ikar_Tosafot_Yom_Tov_on_',
  },
  {
    id: 'tiferet-yisrael',
    name: 'Tiferet Yisrael (Yachin & Boaz)',
    hebrewName: 'תפארת ישראל · יכין ובועז',
    author: 'Rabbi Yisrael Lifschutz (Danzig)',
    era: '1782–1860 CE',
    focus:
      'Divided into two layers: Yachin offers a clear, methodical phrase-by-phrase commentary (especially prized in Kodashim and Tohorot), while Boaz delves into deeper halachic analysis.',
    bestFor: 'Visualizing complex Temple, agricultural, and ritual purity Mishnayot.',
    sefariaPrefix: 'Yachin_on_',
  },
  {
    id: 'kehati',
    name: 'Mishnah Yomit / Kehati-Style Explanation',
    hebrewName: 'ביאור משנה יומית / קהתי',
    author: 'Modern Systematic Summaries (R. Pinchas Kehati & Dr. Joshua Kulp)',
    era: '20th–21st Century',
    focus:
      'Provides historical context, defines Mishnaic terms in clear prose, summarizes Talmudic discussions, and maps out each Tannaitic dispute clearly.',
    bestFor: 'Accessible English comprehension and fast daily review.',
  },
  {
    id: 'melechet-shlomo',
    name: 'Melechet Shlomo',
    hebrewName: 'מלאכת שלמה',
    author: 'Rabbi Shlomo Adeni (Yemen & Hebron)',
    era: '1567–1625 CE',
    focus:
      'Compiles textual variants from early manuscripts alongside quotes from rare Rishonim (such as Rash, Rosh, and Rabbi Yehosef Ashkenazi) across all six orders.',
    bestFor: 'Checking precise Mishnaic phrasing and early Sephardic/Ashkenazic traditions.',
  },
  {
    id: 'shenot-eliyahu',
    name: 'Shenot Eliyahu (Vilna Gaon)',
    hebrewName: 'שנות אליהו · הגר״א',
    author: 'Rabbi Eliyahu ben Shlomo Zalman (The Vilna Gaon)',
    era: '1720–1797 CE',
    focus:
      'Terse, laser-sharp insights primarily on Seder Zeraim, tracing Mishnaic rulings directly back to Talmud Yerushalmi and biblical foundations.',
    bestFor: 'Studying Seder Zeraim and agricultural laws of Eretz Yisrael.',
  },
];

export const SIX_ORDERS_HALACHIC_MAP: OrderHalachicMapping[] = [
  {
    orderId: 'zeraim',
    orderName: 'Zeraim (Seeds)',
    orderHeName: 'סדר זרעים',
    bavliCoverage: 'Berakhot only (1 of 11 tractates)',
    yerushalmiCoverage: 'Complete (all 11 tractates)',
    rambamBooks: 'Sefer Ahavah (Prayer/Blessings) & Sefer Zeraim (Agricultural Laws)',
    shulchanAruch: 'Orach Chaim (Berakhot) · Yoreh Deah §331–333 (Terumot, Maaserot, Orlah)',
    starterSlug: 'Mishnah_Berakhot',
    starterLabel: 'Berakhot 1:1',
  },
  {
    orderId: 'moed',
    orderName: 'Moed (Appointed Times)',
    orderHeName: 'סדר מועד',
    bavliCoverage: '11 of 12 tractates (all except Shekalim)',
    yerushalmiCoverage: 'Complete (all 12 tractates, incl. Shekalim)',
    rambamBooks: 'Sefer Zemanim (Shabbat, Festivals, Fasts, Megillah, Chanukah)',
    shulchanAruch: 'Orach Chaim §242–697 (Shabbat, Eruvin, Pesach, High Holidays, Sukkot)',
    starterSlug: 'Mishnah_Shabbat',
    starterLabel: 'Shabbat 1:1',
  },
  {
    orderId: 'nashim',
    orderName: 'Nashim (Family Law)',
    orderHeName: 'סדר נשים',
    bavliCoverage: 'Complete (all 7 tractates)',
    yerushalmiCoverage: 'Complete (all 7 tractates)',
    rambamBooks: 'Sefer Nashim (Marriage, Divorce, Yibbum) & Sefer Haflaah (Vows/Nazir)',
    shulchanAruch: 'Even HaEzer (Kiddushin, Ketubot, Gittin) · Yoreh Deah §203–239 (Nedarim)',
    starterSlug: 'Mishnah_Kiddushin',
    starterLabel: 'Kiddushin 1:1',
  },
  {
    orderId: 'nezikin',
    orderName: 'Nezikin (Civil & Criminal)',
    orderHeName: 'סדר נזיקין',
    bavliCoverage: '8 of 10 tractates (all except Eduyot & Pirkei Avot)',
    yerushalmiCoverage: '8 of 10 tractates (all except Eduyot & Avot)',
    rambamBooks: 'Sefer Nezikin, Kinyan, Mishpatim & Shoftim (Torts, Courts, Commerce)',
    shulchanAruch: 'Choshen Mishpat (Courts, Damages, Property, Loans) · Yoreh Deah (Avodah Zarah)',
    starterSlug: 'Pirkei_Avot',
    starterLabel: 'Pirkei Avot 1:1',
  },
  {
    orderId: 'kodashim',
    orderName: 'Kodashim (Sacred Offerings)',
    orderHeName: 'סדר קדשים',
    bavliCoverage: '9 of 11 tractates (all except Middot & Kinnim)',
    yerushalmiCoverage: 'Not extant',
    rambamBooks: 'Sefer Avodah, Sefer Korbanot & Sefer Kedushah (Shechitah / Chullin)',
    shulchanAruch: 'Yoreh Deah §1–111 (Chullin: Shechitah, Kashrut, Milk & Meat)',
    starterSlug: 'Mishnah_Chullin',
    starterLabel: 'Chullin 1:1',
  },
  {
    orderId: 'tohorot',
    orderName: 'Tohorot (Ritual Purity)',
    orderHeName: 'סדר טהרות',
    bavliCoverage: 'Niddah only (1 of 12 tractates)',
    yerushalmiCoverage: 'Niddah (first 3+ chapters)',
    rambamBooks: 'Sefer Taharah (Complete codification of all 12 tractates)',
    shulchanAruch: 'Yoreh Deah §183–201 (Niddah & Mikvaot) · Orach Chaim §158–165 (Yadayim)',
    starterSlug: 'Mishnah_Mikvaot',
    starterLabel: 'Mikvaot 7:1',
  },
];

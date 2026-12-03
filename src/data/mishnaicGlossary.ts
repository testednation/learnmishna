export type GlossaryCategory =
  | 'Halachic Concept'
  | 'Talmudic Logic'
  | 'Temple & Purity'
  | 'Agricultural'
  | 'Civil & Family'
  | 'Time & Prayer';

export interface GlossaryEntry {
  id: string;
  term: string;
  hebrew: string;
  category: GlossaryCategory;
  definition: string;
  matchTokens: string[];
}

export interface ShiurMeasurement {
  id: string;
  category: 'Volume' | 'Length' | 'Coins & Weight' | 'Time';
  name: string;
  hebrew: string;
  mishnaicRatio: string;
  modernEquivalent: string;
  commonUse: string;
}

export interface TannaEntry {
  id: string;
  name: string;
  hebrew: string;
  era: string;
  bio: string;
  searchTerms: string[];
}

export const MISHNAIC_GLOSSARY: GlossaryEntry[] = [
  {
    id: 'shema',
    term: 'Kriat Shema',
    hebrew: 'קְרִיאַת שְׁמַע',
    category: 'Time & Prayer',
    definition:
      'The twice-daily recitation of the three biblical paragraphs declaring God’s unity (Deuteronomy 6:4–9, 11:13–21; Numbers 15:37–41), morning and evening.',
    matchTokens: ['shema', 'שמע', 'קריאת שמע'],
  },
  {
    id: 'terumah',
    term: 'Terumah',
    hebrew: 'תְּרוּמָה',
    category: 'Agricultural',
    definition:
      'The consecrated portion of produce separated in the Land of Israel and given to a Kohen (priest), eaten only in a state of ritual purity.',
    matchTokens: ['terumah', 'heave-offering', 'תרומה', 'בתרומה'],
  },
  {
    id: 'maaser',
    term: 'Maaser',
    hebrew: 'מַעֲשֵׂר',
    category: 'Agricultural',
    definition:
      'A tenth (tithe) separated from agricultural produce: Maaser Rishon for the Levite, Maaser Sheni eaten in Jerusalem, or Maaser Ani for the poor.',
    matchTokens: ['maaser', 'tithe', 'מעשר'],
  },
  {
    id: 'peah',
    term: 'Peah',
    hebrew: 'פֵּאָה',
    category: 'Agricultural',
    definition:
      'The unharvested corner of a field or orchard left standing for the poor, with no fixed Torah minimum (though Sages set 1/60th).',
    matchTokens: ['peah', 'corner of the field', 'פאה'],
  },
  {
    id: 'demai',
    term: 'Demai',
    hebrew: 'דְּמַאי',
    category: 'Agricultural',
    definition:
      'Produce purchased from an unlearned person (am ha-aretz) about which there is doubt whether the required tithes were properly separated.',
    matchTokens: ['demai', 'דמאי'],
  },
  {
    id: 'kilayim',
    term: 'Kilayim',
    hebrew: 'כִּלְאַיִם',
    category: 'Agricultural',
    definition:
      'Forbidden mixtures: planting diverse species of seeds together, crossbreeding animals, plowing with different species, or wearing wool and linen (shaatnez).',
    matchTokens: ['kilayim', 'diverse kinds', 'כלאים'],
  },
  {
    id: 'sheviit',
    term: 'Sheviit (Shemittah)',
    hebrew: 'שְׁבִיעִית',
    category: 'Agricultural',
    definition:
      'The Sabbatical seventh year in the Land of Israel when fields lie fallow, produce is ownerless, and monetary loans are remitted.',
    matchTokens: ['sabbatical', 'sheviit', 'shemittah', 'שביעית'],
  },
  {
    id: 'orlah',
    term: 'Orlah',
    hebrew: 'עָרְלָה',
    category: 'Agricultural',
    definition:
      'Fruit grown during a tree’s first three years after planting, from which deriving any benefit is prohibited.',
    matchTokens: ['orlah', 'ערלה'],
  },
  {
    id: 'bikkurim',
    term: 'Bikkurim',
    hebrew: 'בִּכּוּרִים',
    category: 'Agricultural',
    definition:
      'First-ripening fruits of the Seven Species of the Land of Israel brought in joyful procession to the Beit HaMikdash.',
    matchTokens: ['bikkurim', 'first-fruits', 'first fruits', 'בכורים'],
  },
  {
    id: 'tefilah',
    term: 'Tefilah (Amidah)',
    hebrew: 'תְּפִלָּה',
    category: 'Time & Prayer',
    definition:
      'In Mishnaic usage, "Tefilah" refers specifically to the standing Eighteen Blessings (Shemoneh Esrei / Amidah).',
    matchTokens: ['amidah', 'eighteen', 'שמונה עשרה', 'התפלה'],
  },
  {
    id: 'chatzot',
    term: 'Chatzot',
    hebrew: 'חֲצוֹת',
    category: 'Time & Prayer',
    definition:
      'Halachic midnight (or midday), calculated as the exact midpoint between sunset and sunrise (or sunrise and sunset).',
    matchTokens: ['midnight', 'chatzot', 'חצות'],
  },
  {
    id: 'amud-hashachar',
    term: 'Amud HaShachar',
    hebrew: 'עַמּוּד הַשַּׁחַר',
    category: 'Time & Prayer',
    definition:
      'First light of dawn, marking the beginning of the halachic day for many mitzvot and the end of night-time obligations.',
    matchTokens: ['dawn', 'pillar of dawn', 'עמוד השחר'],
  },
  {
    id: 'melachah',
    term: 'Melachah (39 Labors)',
    hebrew: 'מְלָאכָה',
    category: 'Halachic Concept',
    definition:
      'Creative, purposeful acts of labor prohibited on Shabbat, derived from the 39 categories of work used to construct the Tabernacle (Mishkan).',
    matchTokens: ['melachah', 'labors', 'categories of labor', 'אבות מלאכות', 'מלאכה'],
  },
  {
    id: 'eruv',
    term: 'Eruv',
    hebrew: 'עֵרוּב',
    category: 'Halachic Concept',
    definition:
      'A rabbinic mechanism merging shared courtyards (eruv chatzeirot), extending walking boundaries (eruv techumin), or allowing holiday cooking for Shabbat (eruv tavshilin).',
    matchTokens: ['eruv', 'עירוב', 'ערוב'],
  },
  {
    id: 'muktzeh',
    term: 'Muktzeh',
    hebrew: 'מוּקְצֶה',
    category: 'Halachic Concept',
    definition:
      'Items set aside from Shabbat or Yom Tov use that may not be moved or handled on the holy day.',
    matchTokens: ['muktzeh', 'set aside', 'מוקצה'],
  },
  {
    id: 'shogeg-mezid',
    term: 'Shogeg vs. Mezid',
    hebrew: 'שׁוֹגֵג / מֵזִיד',
    category: 'Halachic Concept',
    definition:
      'Shogeg is an inadvertent transgression (forgetting the law or facts), typically requiring a sin-offering (chatat); Mezid is a deliberate violation.',
    matchTokens: ['inadvertent', 'unwitting', 'shogeg', 'deliberate', 'שוגג', 'מזיד'],
  },
  {
    id: 'chazakah',
    term: 'Chazakah',
    hebrew: 'חֲזָקָה',
    category: 'Civil & Family',
    definition:
      'A legal presumption of status quo, or acquiring/proving ownership of real estate through undisturbed possession and use (typically three years).',
    matchTokens: ['chazakah', 'presumption', 'חזקה'],
  },
  {
    id: 'kinyan',
    term: 'Kinyan',
    hebrew: 'קִנְיָן',
    category: 'Civil & Family',
    definition:
      'A formal halachic act of acquisition (such as lifting, pulling, payment, deed, or exchange) that legally transfers ownership or finalizes an obligation.',
    matchTokens: ['kinyan', 'acquired', 'acquisition', 'קנין', 'נקנה'],
  },
  {
    id: 'ketubah',
    term: 'Ketubah',
    hebrew: 'כְּתֻבָּה',
    category: 'Civil & Family',
    definition:
      'The Jewish marriage contract detailing the husband’s obligations during marriage and financial settlement (minimum 200 zuz for a virgin, 100 for a widow/divorcee).',
    matchTokens: ['ketubah', 'marriage contract', 'כתובה', 'כתובתה'],
  },
  {
    id: 'get',
    term: 'Get',
    hebrew: 'גֵּט',
    category: 'Civil & Family',
    definition:
      'A formal bill of divorce written specifically for the couple (lishmah) and delivered from husband to wife.',
    matchTokens: ['bill of divorce', 'get', 'גט'],
  },
  {
    id: 'neder',
    term: 'Neder',
    hebrew: 'נֶדֶר',
    category: 'Civil & Family',
    definition:
      'A verbal vow that places a prohibition upon an object (as if consecrated), or commits a person to a donation.',
    matchTokens: ['vow', 'neder', 'נדר', 'נדרים'],
  },
  {
    id: 'nezikin',
    term: 'Avot Nezikin',
    hebrew: 'אָבוֹת נְזִיקִין',
    category: 'Civil & Family',
    definition:
      'The four primary categories of tort damages: Ox (shor), Pit (bor), Grazing/Tooth (maveh), and Fire (hever).',
    matchTokens: ['damages', 'tort', 'אבות נזיקין', 'נזיקין'],
  },
  {
    id: 'shomer',
    term: 'Arbaah Shomrim',
    hebrew: 'אַרְבָּעָה שׁוֹמְרִים',
    category: 'Civil & Family',
    definition:
      'The four categories of guardians (bailees): unpaid custodian, paid custodian, borrower, and renter — each with distinct liability rules.',
    matchTokens: ['guardian', 'bailee', 'custodian', 'שומר', 'שומרים'],
  },
  {
    id: 'sanhedrin',
    term: 'Sanhedrin',
    hebrew: 'סַנְהֶדְרִין',
    category: 'Civil & Family',
    definition:
      'The rabbinic high court: the Great Sanhedrin of 71 judges in the Chamber of Hewn Stone, or Lesser Sanhedrins of 23 judges for capital cases.',
    matchTokens: ['sanhedrin', 'סנהדרין'],
  },
  {
    id: 'kodashim',
    term: 'Kodashim (Offerings)',
    hebrew: 'קָדָשִׁים',
    category: 'Temple & Purity',
    definition:
      'Sacred Temple offerings, divided into Kodshei Kodashim (most holy, eaten by male Kohanim in the Courtyard) and Kodashim Kalim (lesser holy, eaten in Jerusalem).',
    matchTokens: ['offering', 'sacrifice', 'sacred', 'קדשים', 'קדש'],
  },
  {
    id: 'tumah-taharah',
    term: 'Tumah & Taharah',
    hebrew: 'טֻמְאָה וְטָהֳרָה',
    category: 'Temple & Purity',
    definition:
      'Ritual impurity and ritual purity — spiritual statuses governing entry to the Temple and handling consecrated foods (terumah and sacrifices), purified via mikveh.',
    matchTokens: ['impure', 'unclean', 'pure', 'tumah', 'טמא', 'טהור', 'טומאה'],
  },
  {
    id: 'mikveh',
    term: 'Mikveh',
    hebrew: 'מִקְוֶה',
    category: 'Temple & Purity',
    definition:
      'A ritual immersion pool holding at least 40 se’ah of naturally gathered (non-drawn) rainwater or spring water.',
    matchTokens: ['mikveh', 'immersion', 'מקוה', 'מקואות'],
  },
  {
    id: 'ohel',
    term: 'Tum’at Ohel',
    hebrew: 'טֻמְאַת אֹהֶל',
    category: 'Temple & Purity',
    definition:
      'Corpse impurity transmitted under a shared roof or overhang measuring at least one cubic tefach (handbreadth).',
    matchTokens: ['tent', 'overshadow', 'ohel', 'אוהל', 'אהל'],
  },
  {
    id: 'kal-vachomer',
    term: 'Kal VaChomer',
    hebrew: 'קַל וָחֹמֶר',
    category: 'Talmudic Logic',
    definition:
      'An a fortiori argument ("all the more so"): if a stringency applies in a lenient case, it certainly applies in a stricter case.',
    matchTokens: ['kal vachomer', 'all the more so', 'קל וחומר'],
  },
  {
    id: 'stam-mishnah',
    term: 'Stam Mishnah',
    hebrew: 'סְתָם מִשְׁנָה',
    category: 'Talmudic Logic',
    definition:
      'An unattributed (anonymous) ruling in the Mishnah, generally reflecting the authoritative majority view edited by Rabbi Yehudah HaNasi (often following Rabbi Meir).',
    matchTokens: ['anonymous', 'stam'],
  },
  {
    id: 'tanna-kamma',
    term: 'Tanna Kamma',
    hebrew: 'תַּנָּא קַמָּא',
    category: 'Talmudic Logic',
    definition:
      'The "first Tanna" whose anonymous opening opinion is followed by a named Sage who disputes or qualifies it.',
    matchTokens: ['first tanna', 'sages say', 'חכמים אומרים'],
  },
  {
    id: 'lekhatchilah-bedieved',
    term: 'Lekhatchilah / Bedieved',
    hebrew: 'לְכַתְּחִלָּה / בְּדִיעֲבַד',
    category: 'Talmudic Logic',
    definition:
      'Lekhatchilah is the ideal standard required initially; Bedieved is what remains valid after the fact if already performed.',
    matchTokens: ['initially', 'after the fact', 'לכתחלה', 'בדיעבד'],
  },
  {
    id: 'derech-eretz',
    term: 'Derech Eretz',
    hebrew: 'דֶּרֶךְ אֶרֶץ',
    category: 'Halachic Concept',
    definition:
      'Proper worldly conduct, ethical refinement, courtesy, and earning an honest livelihood — paired with Torah study in Pirkei Avot.',
    matchTokens: ['derech eretz', 'worldly occupation', 'דרך ארץ'],
  },
  {
    id: 'kiddush-hashem',
    term: 'Kiddush HaShem',
    hebrew: 'קִדּוּשׁ הַשֵּׁם',
    category: 'Halachic Concept',
    definition:
      'Sanctification of God’s Name through noble, honest, and devoted conduct that brings honor to Torah.',
    matchTokens: ['sanctify', 'name of heaven', 'שם שמים'],
  },
  {
    id: 'kezayit',
    term: 'KeZayit',
    hebrew: 'כְּזַיִת',
    category: 'Halachic Concept',
    definition:
      'An olive’s bulk — the standard minimum volume for eating obligations (matzah, maror, birkat hamazon) and prohibitions (~17–30 ml).',
    matchTokens: ['olive', 'kezayit', 'כזית'],
  },
  {
    id: 'reviit',
    term: "Revi'it",
    hebrew: 'רְבִיעִית',
    category: 'Halachic Concept',
    definition:
      'A quarter-log of liquid (~86–150 ml, ~3–5 fl oz) — the standard cup size for Kiddush, Four Cups at the Seder, and liquid rulings.',
    matchTokens: ['reviit', "revi'it", 'quarter-log', 'רביעית'],
  },
  {
    id: 'amah',
    term: 'Amah (Cubit)',
    hebrew: 'אַמָּה',
    category: 'Halachic Concept',
    definition:
      'A cubit equal to 6 handbreadths (tefachim), roughly 48–58 cm (19–23 inches), used for sukkah, eruv, Temple dimensions, and distances.',
    matchTokens: ['cubit', 'amah', 'אמה', 'אמות'],
  },
  {
    id: 'tefach',
    term: 'Tefach (Handbreadth)',
    hebrew: 'טֶפַח',
    category: 'Halachic Concept',
    definition:
      'A handbreadth equal to 4 thumb-widths (etzbaot), roughly 8–9.6 cm (3.1–3.8 inches).',
    matchTokens: ['handbreadth', 'tefach', 'טפח', 'טפחים'],
  },
];

export const SHIURIM_MEASUREMENTS: ShiurMeasurement[] = [
  // Volume
  {
    id: 'v-kezayit',
    category: 'Volume',
    name: 'KeZayit (Olive-bulk)',
    hebrew: 'כְּזַיִת',
    mishnaicRatio: '1/2 (or 1/3) egg',
    modernEquivalent: '27–30 ml (~1 fl oz)',
    commonUse: 'Matzah, maror, minimum eating measure',
  },
  {
    id: 'v-kebeitzah',
    category: 'Volume',
    name: 'KeBeitzah (Egg-bulk)',
    hebrew: 'כְּבֵיצָה',
    mishnaicRatio: '1 egg (standard unit)',
    modernEquivalent: '54–58 ml (~1.9 fl oz)',
    commonUse: 'Bread for netilat yadayim, food purity',
  },
  {
    id: 'v-reviit',
    category: 'Volume',
    name: "Revi'it (Quarter-Log)",
    hebrew: 'רְבִיעִית',
    mishnaicRatio: '1.5 eggs (1/4 log)',
    modernEquivalent: '86–150 ml (3–5 fl oz)',
    commonUse: 'Kiddush cup, Four Cups, wine & liquids',
  },
  {
    id: 'v-log',
    category: 'Volume',
    name: 'Log',
    hebrew: 'לֹג',
    mishnaicRatio: '6 eggs (4 revi’iyot)',
    modernEquivalent: '345–600 ml',
    commonUse: 'Meal-offering oil, leper purification',
  },
  {
    id: 'v-kav',
    category: 'Volume',
    name: 'Kav',
    hebrew: 'קַב',
    mishnaicRatio: '4 log (24 eggs)',
    modernEquivalent: '1.38–2.4 L',
    commonUse: 'Challah threshold (~1.25 kav = 1 omer)',
  },
  {
    id: 'v-seah',
    category: 'Volume',
    name: "Se'ah",
    hebrew: 'סְאָה',
    mishnaicRatio: '6 kav (144 eggs)',
    modernEquivalent: '8.3–14.4 L',
    commonUse: 'Mikveh minimum is 40 se’ah (~330–575 L)',
  },
  // Length
  {
    id: 'l-etzba',
    category: 'Length',
    name: 'Etzba (Thumb-width)',
    hebrew: 'אֶצְבַּע',
    mishnaicRatio: '1/4 tefach',
    modernEquivalent: '2.0–2.4 cm (~0.8–0.95 in)',
    commonUse: 'Base linear unit',
  },
  {
    id: 'l-tefach',
    category: 'Length',
    name: 'Tefach (Handbreadth)',
    hebrew: 'טֶפַח',
    mishnaicRatio: '4 etzbaot',
    modernEquivalent: '8.0–9.6 cm (~3.1–3.8 in)',
    commonUse: 'Sukkah walls, ohel impurity, eruv partitions',
  },
  {
    id: 'l-amah',
    category: 'Length',
    name: 'Amah (Cubit)',
    hebrew: 'אַמָּה',
    mishnaicRatio: '6 tefachim',
    modernEquivalent: '48–58 cm (~19–23 in)',
    commonUse: 'Four amot private space, sukkah height (20 amot)',
  },
  {
    id: 'l-mil',
    category: 'Length',
    name: 'Mil (Talmudic Mile)',
    hebrew: 'מִיל',
    mishnaicRatio: '2,000 amot',
    modernEquivalent: '960–1,152 m (~0.6–0.7 mi)',
    commonUse: 'Shabbat walking boundary (Techum Shabbat)',
  },
  // Coins & Weight
  {
    id: 'c-perutah',
    category: 'Coins & Weight',
    name: 'Perutah',
    hebrew: 'פְּרוּטָה',
    mishnaicRatio: 'Smallest copper coin',
    modernEquivalent: '~0.025 g pure silver value',
    commonUse: 'Minimum monetary value for kiddushin & theft',
  },
  {
    id: 'c-issar',
    category: 'Coins & Weight',
    name: 'Issar',
    hebrew: 'אִסָּר',
    mishnaicRatio: '8 perutot',
    modernEquivalent: '1/24 dinar',
    commonUse: 'Small commerce in Mishnaic markets',
  },
  {
    id: 'c-dinar',
    category: 'Coins & Weight',
    name: 'Dinar / Zuz',
    hebrew: 'דִּינָר / זוּז',
    mishnaicRatio: '192 perutot (6 ma’ot)',
    modernEquivalent: '~4.25–4.8 g silver',
    commonUse: 'Daily laborer’s wage; ketubah unit (200 zuz)',
  },
  {
    id: 'c-sela',
    category: 'Coins & Weight',
    name: 'Sela (Biblical Shekel)',
    hebrew: 'סֶלַע',
    mishnaicRatio: '4 dinarim (zuzim)',
    modernEquivalent: '~17–19.2 g silver',
    commonUse: 'Pidyon HaBen (5 sela’im), Temple half-shekel',
  },
  {
    id: 'c-maneh',
    category: 'Coins & Weight',
    name: 'Maneh',
    hebrew: 'מָנֶה',
    mishnaicRatio: '100 dinarim (25 sela’im)',
    modernEquivalent: '~425–480 g silver',
    commonUse: 'Major commercial & ketubah sums',
  },
  // Time
  {
    id: 't-shaah',
    category: 'Time',
    name: 'Shaah Zemanit',
    hebrew: 'שָׁעָה זְמַנִּית',
    mishnaicRatio: '1/12 of daylight period',
    modernEquivalent: 'Varies by season (~45–75 min)',
    commonUse: 'Deadlines for Shema (3 hrs), Tefilah (4 hrs), Chametz',
  },
  {
    id: 't-mil',
    category: 'Time',
    name: 'Hiluch Mil',
    hebrew: 'הִלּוּךְ מִיל',
    mishnaicRatio: 'Time to walk 2,000 amot',
    modernEquivalent: '18 (or 24) minutes',
    commonUse: 'Dough leavening (chametz), twilight spans',
  },
  {
    id: 't-onah',
    category: 'Time',
    name: 'Onah (Day / Night Span)',
    hebrew: 'עוֹנָה',
    mishnaicRatio: '12 seasonal hours',
    modernEquivalent: 'One daytime or one nighttime',
    commonUse: 'Family purity & time-bound assessments',
  },
];

export const NOTABLE_TANNAIM: TannaEntry[] = [
  {
    id: 'hillel',
    name: 'Hillel',
    hebrew: 'הלל',
    era: 'Zugot (5th Pair)',
    bio: 'Nasi of the Sanhedrin known for humility, loving peace, and foundational rulings of Beit Hillel.',
    searchTerms: ['hillel', 'הלל'],
  },
  {
    id: 'shammai',
    name: 'Shammai',
    hebrew: 'שמאי',
    era: 'Zugot (5th Pair)',
    bio: 'Av Beit Din alongside Hillel, famed for precision and welcoming every person cheerfully.',
    searchTerms: ['shammai', 'שמאי'],
  },
  {
    id: 'yochanan-ben-zakkai',
    name: 'Rabban Yochanan ben Zakkai',
    hebrew: 'רבן יוחנן בן זכאי',
    era: '1st Gen. Tanna',
    bio: 'Established the academy at Yavneh after the Second Temple’s destruction, preserving Torah leadership.',
    searchTerms: ['yochanan ben zakkai', 'johanan ben zakkai', 'יוחנן בן זכאי'],
  },
  {
    id: 'rabban-gamliel',
    name: 'Rabban Gamliel',
    hebrew: 'רבן גמליאל',
    era: '1st–2nd Gen. Tanna',
    bio: 'Nasi at Yavneh who standardized daily prayer and calendar unity across Israel.',
    searchTerms: ['gamliel', 'gamaliel', 'גמליאל'],
  },
  {
    id: 'rabbi-eliezer',
    name: 'Rabbi Eliezer',
    hebrew: 'רבי אליעזר',
    era: '2nd Gen. Tanna',
    bio: 'Rabbi Eliezer ben Hyrcanus, "a plastered cistern that loses not a drop," master of received tradition.',
    searchTerms: ['rabbi eliezer', 'r. eliezer', 'רבי אליעזר'],
  },
  {
    id: 'rabbi-yehoshua',
    name: 'Rabbi Yehoshua',
    hebrew: 'רבי יהושע',
    era: '2nd Gen. Tanna',
    bio: 'Rabbi Yehoshua ben Chananya, Levite sage renowned for wisdom, balance, and debating Rabbi Eliezer.',
    searchTerms: ['rabbi yehoshua', 'rabbi joshua', 'רבי יהושע'],
  },
  {
    id: 'rabbi-akiva',
    name: 'Rabbi Akiva',
    hebrew: 'רבי עקיבא',
    era: '3rd Gen. Tanna',
    bio: 'Began learning at age 40 and became the foremost architect of Mishnaic halachah and teacher of the 4th generation.',
    searchTerms: ['akiva', 'akiba', 'עקיבא', 'עקיבה'],
  },
  {
    id: 'rabbi-tarfon',
    name: 'Rabbi Tarfon',
    hebrew: 'רבי טרפון',
    era: '3rd Gen. Tanna',
    bio: 'Kohen and sage of Lod ("The day is short, the work is great..."), known for honoring his mother.',
    searchTerms: ['tarfon', 'טרפון'],
  },
  {
    id: 'rabbi-meir',
    name: 'Rabbi Meir',
    hebrew: 'רבי מאיר',
    era: '4th Gen. Tanna',
    bio: 'Foremost disciple of Rabbi Akiva whose curriculum forms the backbone of anonymous Mishnayot.',
    searchTerms: ['rabbi meir', 'r. meir', 'רבי מאיר'],
  },
  {
    id: 'rabbi-yehudah',
    name: 'Rabbi Yehudah',
    hebrew: 'רבי יהודה',
    era: '4th Gen. Tanna',
    bio: 'Rabbi Yehudah bar Ilai, "head of speakers everywhere," cited hundreds of times across all Six Orders.',
    searchTerms: ['rabbi yehudah', 'rabbi judah', 'רבי יהודה'],
  },
  {
    id: 'rabbi-yose',
    name: 'Rabbi Yose',
    hebrew: 'רבי יוסי',
    era: '4th Gen. Tanna',
    bio: 'Rabbi Yose ben Chalafta of Sepphoris, whose reasoned rulings are generally accepted as halachah.',
    searchTerms: ['rabbi yose', 'rabbi yosi', 'רבי יוסי'],
  },
  {
    id: 'rabbi-shimon',
    name: 'Rabbi Shimon',
    hebrew: 'רבי שמעון',
    era: '4th Gen. Tanna',
    bio: 'Rabbi Shimon bar Yochai, master of halachic reasoning (seeking the rationale of Torah laws) and inner wisdom.',
    searchTerms: ['rabbi shimon', 'rabbi simeon', 'רבי שמעון'],
  },
  {
    id: 'ben-zoma',
    name: 'Ben Zoma',
    hebrew: 'בן זומא',
    era: '3rd Gen. Tanna',
    bio: 'Renowned expositor of Scripture and author of the four famous questions in Pirkei Avot 4:1.',
    searchTerms: ['ben zoma', 'בן זומא'],
  },
  {
    id: 'rabbi',
    name: 'Rabbi Yehudah HaNasi',
    hebrew: 'רבי יהודה הנשיא',
    era: '5th Gen. Tanna',
    bio: 'Called simply "Rabbi" (Rebbi), redactor and compiler of the Six Orders of the Mishnah (~200 CE).',
    searchTerms: ['rabbi says', 'yehudah hanasi', 'רבי אומר'],
  },
];

/**
 * Strips Hebrew niqqud / cantillation marks so searches match vocalized or unvocalized Hebrew cleanly.
 */
export function stripHebrewNiqqud(input: string): string {
  return input.replace(/[\u0591-\u05C7]/g, '');
}

/**
 * Detects up to `limit` glossary terms referenced in a given Mishnah's Hebrew or English text.
 */
export function findGlossaryTermsInText(
  he: string,
  en: string,
  limit = 5
): GlossaryEntry[] {
  const cleanHe = stripHebrewNiqqud(he || '');
  const cleanEn = (en || '').toLowerCase();
  const matches: GlossaryEntry[] = [];

  for (const entry of MISHNAIC_GLOSSARY) {
    const hit = entry.matchTokens.some((tok) => {
      if (/[\u0590-\u05FF]/.test(tok)) {
        return cleanHe.includes(tok);
      }
      // Word-boundary check for short English words like "get"
      if (tok.length <= 4) {
        const rx = new RegExp(`\\b${tok}\\b`, 'i');
        return rx.test(cleanEn);
      }
      return cleanEn.includes(tok.toLowerCase());
    });
    if (hit) {
      matches.push(entry);
      if (matches.length >= limit) break;
    }
  }

  return matches;
}

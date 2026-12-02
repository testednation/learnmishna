export const HEBREW_ALPHABET = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');

export const FINAL_LETTER_MAP: Record<string, string> = {
  ך: 'כ',
  ם: 'מ',
  ן: 'נ',
  ף: 'פ',
  ץ: 'צ',
};

export const HEBREW_LETTER_NAMES: Record<string, string> = {
  א: 'Alef',
  ב: 'Bet',
  ג: 'Gimel',
  ד: 'Dalet',
  ה: 'He',
  ו: 'Vav',
  ז: 'Zayin',
  ח: 'Chet',
  ט: 'Tet',
  י: 'Yod',
  כ: 'Kaf',
  ך: 'Kaf Sofit',
  ל: 'Lamed',
  מ: 'Mem',
  ם: 'Mem Sofit',
  נ: 'Nun',
  ן: 'Nun Sofit',
  ס: 'Samekh',
  ע: 'Ayin',
  פ: 'Pe',
  ף: 'Pe Sofit',
  צ: 'Tzadi',
  ץ: 'Tzadi Sofit',
  ק: 'Qof',
  ר: 'Resh',
  ש: 'Shin',
  ת: 'Tav',
};

export function stripNikud(text: string): string {
  return text.replace(/[\u0591-\u05C7]/g, '');
}

export function normalizeHebrewLetter(ch: string): string {
  if (FINAL_LETTER_MAP[ch]) return FINAL_LETTER_MAP[ch];
  return ch;
}

export function extractFirstHebrewLetter(heText: string): string {
  const clean = stripNikud(heText);
  for (const ch of clean) {
    if (FINAL_LETTER_MAP[ch]) return FINAL_LETTER_MAP[ch];
    if (HEBREW_ALPHABET.includes(ch)) return ch;
  }
  return '';
}

export function extractHebrewLettersForAcrostic(
  heName: string
): Array<{ display: string; normalized: string }> {
  const clean = stripNikud(heName);
  const result: Array<{ display: string; normalized: string }> = [];
  for (const ch of clean) {
    if (FINAL_LETTER_MAP[ch]) {
      result.push({ display: ch, normalized: FINAL_LETTER_MAP[ch] });
    } else if (HEBREW_ALPHABET.includes(ch)) {
      result.push({ display: ch, normalized: ch });
    }
  }
  return result;
}

export function numberToHebrew(num: number): string {
  if (num <= 0 || num > 999) return String(num);
  const hundreds = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
  const tens = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const ones = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];

  const h = Math.floor(num / 100);
  const rem = num % 100;
  let result = hundreds[h];

  if (rem === 15) {
    result += 'טו';
  } else if (rem === 16) {
    result += 'טז';
  } else {
    result += tens[Math.floor(rem / 10)] + ones[rem % 10];
  }

  return result;
}

export interface NameEntry {
  english: string;
  hebrew: string;
  variants?: string[];
  gender: 'M' | 'F' | 'U';
  meaning?: string;
}

export const HEBREW_NAME_DICTIONARY: NameEntry[] = [
  // Patriarchs, Matriarchs & Classic Biblical Male Names
  { english: 'Abraham', hebrew: 'אברהם', variants: ['avraham', 'avram', 'abe', 'avi', 'bram'], gender: 'M', meaning: 'Father of many nations' },
  { english: 'Isaac', hebrew: 'יצחק', variants: ['yitzchak', 'yitzhak', 'itzik', 'ike', 'izzy'], gender: 'M', meaning: 'He will laugh' },
  { english: 'Jacob', hebrew: 'יעקב', variants: ['yaakov', 'yakov', 'jake', 'jack', 'kobi', 'yankel'], gender: 'M', meaning: 'Supplanter / held the heel' },
  { english: 'Israel', hebrew: 'ישראל', variants: ['yisrael', 'srulik', 'israeli', 'izzy'], gender: 'M', meaning: 'Wrestles with God' },
  { english: 'Moses', hebrew: 'משה', variants: ['moshe', 'moish', 'moyshe', 'morris', 'murray', 'moss'], gender: 'M', meaning: 'Drawn from water' },
  { english: 'Aaron', hebrew: 'אהרן', variants: ['aharon', 'aron', 'arie', 'harry'], gender: 'M', meaning: 'Exalted / mountain of strength' },
  { english: 'David', hebrew: 'דוד', variants: ['dovid', 'dave', 'dudu', 'dudi'], gender: 'M', meaning: 'Beloved' },
  { english: 'Solomon', hebrew: 'שלמה', variants: ['shlomo', 'shlomi', 'sol', 'saul', 'zalman'], gender: 'M', meaning: 'Peaceful' },
  { english: 'Joseph', hebrew: 'יוסף', variants: ['yosef', 'yossi', 'joe', 'joey', 'yossele'], gender: 'M', meaning: 'He will add' },
  { english: 'Benjamin', hebrew: 'בנימין', variants: ['binyamin', 'ben', 'benny', 'benji'], gender: 'M', meaning: 'Son of the right hand' },
  { english: 'Samuel', hebrew: 'שמואל', variants: ['shmuel', 'sam', 'sammy', 'shmulik'], gender: 'M', meaning: 'Heard by God' },
  { english: 'Daniel', hebrew: 'דניאל', variants: ['dan', 'danny', 'dani'], gender: 'M', meaning: 'God is my judge' },
  { english: 'Michael', hebrew: 'מיכאל', variants: ['micha', 'mike', 'mickey', 'miki'], gender: 'M', meaning: 'Who is like God' },
  { english: 'Gabriel', hebrew: 'גבריאל', variants: ['gavriel', 'gabe', 'gabi'], gender: 'M', meaning: 'God is my strength' },
  { english: 'Raphael', hebrew: 'רפאל', variants: ['refael', 'rafi', 'ralph'], gender: 'M', meaning: 'God has healed' },
  { english: 'Joshua', hebrew: 'יהושע', variants: ['yehoshua', 'josh', 'shuki'], gender: 'M', meaning: 'God is salvation' },
  { english: 'Jonathan', hebrew: 'יהונתן', variants: ['yehonatan', 'yonatan', 'yoni', 'jon', 'john', 'jonah'], gender: 'M', meaning: 'God has given' },
  { english: 'Nathan', hebrew: 'נתן', variants: ['natan', 'nate', 'nosson'], gender: 'M', meaning: 'He gave' },
  { english: 'Nathaniel', hebrew: 'נתנאל', variants: ['netanel', 'natanel'], gender: 'M', meaning: 'Gift of God' },
  { english: 'Elijah', hebrew: 'אליהו', variants: ['eliyahu', 'eli', 'elias', 'ellis'], gender: 'M', meaning: 'My God is the Lord' },
  { english: 'Elisha', hebrew: 'אלישע', variants: ['elishah'], gender: 'M', meaning: 'God is salvation' },
  { english: 'Isaiah', hebrew: 'ישעיהו', variants: ['yeshayahu', 'shaya', 'shai'], gender: 'M', meaning: 'Salvation of God' },
  { english: 'Jeremiah', hebrew: 'ירמיהו', variants: ['yirmiyahu', 'jeremy', 'jerry'], gender: 'M', meaning: 'Exalted by God' },
  { english: 'Ezekiel', hebrew: 'יחזקאל', variants: ['yechezkel', 'chezkel', 'zeke'], gender: 'M', meaning: 'God strengthens' },
  { english: 'Ezra', hebrew: 'עזרא', variants: ['ezri'], gender: 'M', meaning: 'Help' },
  { english: 'Nehemiah', hebrew: 'נחמיה', variants: ['nechemya', 'nehemia'], gender: 'M', meaning: 'Comforted by God' },
  { english: 'Judah', hebrew: 'יהודה', variants: ['yehuda', 'jude', 'yudl', 'julius', 'leon'], gender: 'M', meaning: 'Praise / gratitude' },
  { english: 'Reuben', hebrew: 'ראובן', variants: ['reuven', 'ruben', 'ruby', 'robert'], gender: 'M', meaning: 'Behold, a son' },
  { english: 'Simeon', hebrew: 'שמעון', variants: ['shimon', 'simon', 'shimi'], gender: 'M', meaning: 'He has heard' },
  { english: 'Levi', hebrew: 'לוי', variants: ['levy', 'leib', 'louis', 'lewis'], gender: 'M', meaning: 'Joined / attached' },
  { english: 'Asher', hebrew: 'אשר', variants: ['osher', 'arthur', 'anshel'], gender: 'M', meaning: 'Happy / blessed' },
  { english: 'Gad', hebrew: 'גד', variants: ['gadi'], gender: 'M', meaning: 'Fortune' },
  { english: 'Naphtali', hebrew: 'נפתלי', variants: ['naftali', 'herz', 'hertz'], gender: 'M', meaning: 'My struggle' },
  { english: 'Ephraim', hebrew: 'אפרים', variants: ['efraim', 'efrat', 'frank'], gender: 'M', meaning: 'Fruitful' },
  { english: 'Menachem', hebrew: 'מנחם', variants: ['menashe', 'manasseh', 'manny', 'mendel'], gender: 'M', meaning: 'Comforter' },
  { english: 'Mordechai', hebrew: 'מרדכי', variants: ['mordecai', 'motti', 'mort', 'morty', 'mark', 'marcus', 'max'], gender: 'M', meaning: 'Mordechai' },
  { english: 'Chaim', hebrew: 'חיים', variants: ['haim', 'chayim', 'hyman', 'hy', 'charles', 'victor'], gender: 'M', meaning: 'Life' },
  { english: 'Aryeh', hebrew: 'אריה', variants: ['arie', 'ari', 'arieh', 'leo', 'leonard', 'leib'], gender: 'M', meaning: 'Lion' },
  { english: 'Dov', hebrew: 'דב', variants: ['ber', 'berel', 'bernard', 'barry', 'boris'], gender: 'M', meaning: 'Bear' },
  { english: 'Zev', hebrew: 'זאב', variants: ['zeev', 'wolf', 'velvel', 'william'], gender: 'M', meaning: 'Wolf' },
  { english: 'Tzvi', hebrew: 'צבי', variants: ['zvi', 'hirsch', 'hershel', 'henry', 'harry', 'herman'], gender: 'M', meaning: 'Deer / beauty' },
  { english: 'Baruch', hebrew: 'ברוך', variants: ['barukh', 'benedict', 'bruce', 'bernard'], gender: 'M', meaning: 'Blessed' },
  { english: 'Meir', hebrew: 'מאיר', variants: ['meyer', 'mayer', 'martin', 'marvin'], gender: 'M', meaning: 'One who illuminates' },
  { english: 'Akiva', hebrew: 'עקיבא', variants: ['akiba', 'kiva'], gender: 'M', meaning: 'Protected' },
  { english: 'Shalom', hebrew: 'שלום', variants: ['sholom', 'sidney', 'stanley'], gender: 'M', meaning: 'Peace' },
  { english: 'Simcha', hebrew: 'שמחה', variants: ['simha', 'seymour', 'sidney'], gender: 'U', meaning: 'Joy' },
  { english: 'Yitzchak', hebrew: 'יצחק', variants: ['itzhak', 'isadore', 'irving'], gender: 'M', meaning: 'Laughter' },
  { english: 'Elazar', hebrew: 'אלעזר', variants: ['eleazar', 'eliezer', 'lazar', 'larry', 'lester'], gender: 'M', meaning: 'God has helped' },
  { english: 'Eliezer', hebrew: 'אליעזר', variants: ['leizer', 'leslie'], gender: 'M', meaning: 'My God is help' },
  { english: 'Gershon', hebrew: 'גרשון', variants: ['gershom', 'george', 'gary', 'gerald'], gender: 'M', meaning: 'Stranger there' },
  { english: 'Gideon', hebrew: 'גדעון', variants: ['gidon'], gender: 'M', meaning: 'Mighty warrior' },
  { english: 'Hillel', hebrew: 'הלל', variants: ['hilary'], gender: 'M', meaning: 'Praise' },
  { english: 'Noah', hebrew: 'נח', variants: ['noach', 'noam'], gender: 'M', meaning: 'Rest / comfort' },
  { english: 'Adam', hebrew: 'אדם', variants: ['alan', 'allen', 'albert'], gender: 'M', meaning: 'Human / earth' },
  { english: 'Seth', hebrew: 'שת', variants: ['shet'], gender: 'M', meaning: 'Appointed' },
  { english: 'Saul', hebrew: 'שאול', variants: ['shaul', 'paul'], gender: 'M', meaning: 'Asked for' },
  { english: 'Caleb', hebrew: 'כלב', variants: ['kalev'], gender: 'M', meaning: 'Whole-hearted' },
  { english: 'Boaz', hebrew: 'בועז', variants: ['boas'], gender: 'M', meaning: 'Strength is in him' },
  { english: 'Amos', hebrew: 'עמוס', variants: [], gender: 'M', meaning: 'Carried by God' },
  { english: 'Joel', hebrew: 'יואל', variants: ['yoel'], gender: 'M', meaning: 'The Lord is God' },
  { english: 'Jonah', hebrew: 'יונה', variants: ['yonah', 'yona'], gender: 'M', meaning: 'Dove' },
  { english: 'Micah', hebrew: 'מיכה', variants: ['micha'], gender: 'M', meaning: 'Who is like God' },
  { english: 'Zechariah', hebrew: 'זכריה', variants: ['zachary', 'zach', 'zack', 'zeke'], gender: 'M', meaning: 'God remembers' },
  { english: 'Yair', hebrew: 'יאיר', variants: ['jair'], gender: 'M', meaning: 'He will enlighten' },
  { english: 'Itamar', hebrew: 'איתמר', variants: ['ithamar'], gender: 'M', meaning: 'Island of palms' },
  { english: 'Eitan', hebrew: 'איתן', variants: ['ethan', 'eytan'], gender: 'M', meaning: 'Strong / enduring' },
  { english: 'Omer', hebrew: 'עומר', variants: ['omar'], gender: 'M', meaning: 'Sheaf of grain' },
  { english: 'Uri', hebrew: 'אורי', variants: ['uriya', 'uriel'], gender: 'M', meaning: 'My light' },
  { english: 'Lior', hebrew: 'ליאור', variants: ['leor'], gender: 'U', meaning: 'My light' },
  { english: 'Avi', hebrew: 'אבי', variants: ['avner', 'avinoam', 'avraham'], gender: 'M', meaning: 'My father' },
  { english: 'Avner', hebrew: 'אבנר', variants: ['abner'], gender: 'M', meaning: 'Father of light' },
  { english: 'Nissim', hebrew: 'נסים', variants: ['nisim'], gender: 'M', meaning: 'Miracles' },
  { english: 'Ovadia', hebrew: 'עובדיה', variants: ['obadiah', 'ovadiah'], gender: 'M', meaning: 'Servant of God' },
  { english: 'Pinchas', hebrew: 'פנחס', variants: ['phineas', 'pinkus', 'philip', 'phil'], gender: 'M', meaning: 'Pinchas' },
  { english: 'Pesach', hebrew: 'פסח', variants: ['paul', 'peter'], gender: 'M', meaning: 'Passover' },
  { english: 'Yechiel', hebrew: 'יחיאל', variants: ['yechiel', 'jehiel'], gender: 'M', meaning: 'May God live' },
  { english: 'Yigal', hebrew: 'יגאל', variants: ['yigael'], gender: 'M', meaning: 'He will redeem' },
  { english: 'Zelig', hebrew: 'זעליג', variants: ['selig'], gender: 'M', meaning: 'Blessed' },
  { english: 'Kalman', hebrew: 'קלמן', variants: ['kalonymus', 'carl', 'kenneth'], gender: 'M', meaning: 'Good name' },
  { english: 'Shraga', hebrew: 'שרגא', variants: ['feivel', 'philip'], gender: 'M', meaning: 'Candle / light' },
  { english: 'Yerachmiel', hebrew: 'ירחמיאל', variants: ['rachmiel', 'richard'], gender: 'M', meaning: 'God will have mercy' },
  { english: 'Alexander', hebrew: 'אלכסנדר', variants: ['alex', 'sender', 'sander'], gender: 'M', meaning: 'Defender' },
  { english: 'Matityahu', hebrew: 'מתתיהו', variants: ['matthew', 'matt', 'matti'], gender: 'M', meaning: 'Gift of God' },
  { english: 'Yochanan', hebrew: 'יוחנן', variants: ['yohanan', 'john', 'ian'], gender: 'M', meaning: 'God is gracious' },
  { english: 'Yedidya', hebrew: 'ידידיה', variants: ['jedidiah', 'edward'], gender: 'M', meaning: 'Beloved of God' },
  { english: 'Tuvia', hebrew: 'טוביה', variants: ['tobias', 'toby', 'ted', 'theodore'], gender: 'M', meaning: 'God is good' },
  { english: 'Binyamin', hebrew: 'בנימין', variants: [], gender: 'M', meaning: 'Son of the right hand' },
  { english: 'Chanoch', hebrew: 'חנוך', variants: ['enoch', 'henoch'], gender: 'M', meaning: 'Dedicated' },
  { english: 'Yosef', hebrew: 'יוסף', variants: [], gender: 'M', meaning: 'He will add' },
  { english: 'Yisrael', hebrew: 'ישראל', variants: [], gender: 'M', meaning: 'Israel' },
  { english: 'Shaya', hebrew: 'שעיה', variants: ['shai', 'shay'], gender: 'M', meaning: 'Gift / salvation' },
  { english: 'Ronen', hebrew: 'רונן', variants: ['ron', 'ronald', 'ronny'], gender: 'M', meaning: 'Song / joy' },
  { english: 'Eran', hebrew: 'ערן', variants: ['eric'], gender: 'M', meaning: 'Awake / vigilant' },
  { english: 'Gil', hebrew: 'גיל', variants: ['gili', 'gilad'], gender: 'U', meaning: 'Joy' },
  { english: 'Tal', hebrew: 'טל', variants: ['tali', 'talia'], gender: 'U', meaning: 'Dew' },
  { english: 'Noam', hebrew: 'נועם', variants: ['noah'], gender: 'U', meaning: 'Pleasantness' },
  { english: 'Amit', hebrew: 'עמית', variants: [], gender: 'U', meaning: 'Friend / companion' },
  { english: 'Yuval', hebrew: 'יובל', variants: [], gender: 'U', meaning: 'Stream' },

  // Matriarchs & Classic Female Names
  { english: 'Sarah', hebrew: 'שרה', variants: ['sara', 'sari', 'sadie', 'sally', 'shirley', 'sylvia'], gender: 'F', meaning: 'Princess' },
  { english: 'Rebecca', hebrew: 'רבקה', variants: ['rivka', 'rivkah', 'becky', 'becca', 'rita'], gender: 'F', meaning: 'To tie / captivate' },
  { english: 'Rachel', hebrew: 'רחל', variants: ['rachelle', 'raquel', 'rochel', 'ruthie', 'rae', 'ray'], gender: 'F', meaning: 'Ewe / gentle' },
  { english: 'Leah', hebrew: 'לאה', variants: ['lea', 'lia', 'lillian', 'lily', 'linda', 'lois'], gender: 'F', meaning: 'Delicate / weary' },
  { english: 'Miriam', hebrew: 'מרים', variants: ['mary', 'mimi', 'mira', 'marilyn', 'marcia', 'martha', 'molly'], gender: 'F', meaning: 'Beloved / sea of bitterness' },
  { english: 'Esther', hebrew: 'אסתר', variants: ['esti', 'etty', 'edna', 'evelyn', 'elaine', 'esther'], gender: 'F', meaning: 'Star / hidden' },
  { english: 'Ruth', hebrew: 'רות', variants: ['rut', 'ruthie', 'ruti'], gender: 'F', meaning: 'Companion / friend' },
  { english: 'Naomi', hebrew: 'נעמי', variants: ['noemi', 'norma', 'nancy'], gender: 'F', meaning: 'Pleasantness' },
  { english: 'Hannah', hebrew: 'חנה', variants: ['chana', 'chanah', 'anna', 'anne', 'ann', 'annie', 'hannah'], gender: 'F', meaning: 'Grace' },
  { english: 'Deborah', hebrew: 'דבורה', variants: ['devorah', 'devora', 'deborah', 'debbie', 'debra', 'dora', 'dorothy'], gender: 'F', meaning: 'Bee' },
  { english: 'Judith', hebrew: 'יהודית', variants: ['yehudit', 'judy', 'julia', 'julie'], gender: 'F', meaning: 'Praised / Woman of Judea' },
  { english: 'Abigail', hebrew: 'אביגיל', variants: ['avigail', 'abby', 'gail'], gender: 'F', meaning: 'My father’s joy' },
  { english: 'Tamar', hebrew: 'תמר', variants: ['tamara', 'tami', 'tammy'], gender: 'F', meaning: 'Date palm' },
  { english: 'Dinah', hebrew: 'דינה', variants: ['dina', 'diana', 'diane', 'donna'], gender: 'F', meaning: 'Judged / vindicated' },
  { english: 'Yael', hebrew: 'יעל', variants: ['jael', 'yaeli'], gender: 'F', meaning: 'Mountain goat' },
  { english: 'Shoshana', hebrew: 'שושנה', variants: ['shoshanah', 'susan', 'suzanne', 'rose', 'rosalie', 'roslyn', 'sue'], gender: 'F', meaning: 'Rose / lily' },
  { english: 'Chava', hebrew: 'חוה', variants: ['hava', 'eve', 'eva', 'evelyn', 'helen'], gender: 'F', meaning: 'Life / living' },
  { english: 'Chaya', hebrew: 'חיה', variants: ['haya', 'chayah', 'clara', 'claire', 'vivian'], gender: 'F', meaning: 'Alive / life' },
  { english: 'Bracha', hebrew: 'ברכה', variants: ['beracha', 'betty', 'beatrice', 'barbara', 'bernice'], gender: 'F', meaning: 'Blessing' },
  { english: 'Batya', hebrew: 'בתיה', variants: ['basya', 'bathia', 'beth', 'betty', 'barbara'], gender: 'F', meaning: 'Daughter of God' },
  { english: 'Batsheva', hebrew: 'בת שבע', variants: ['bathsheba', 'sheva'], gender: 'F', meaning: 'Daughter of an oath' },
  { english: 'Elisheva', hebrew: 'אלישבע', variants: ['elizabeth', 'elisa', 'lisa', 'liz', 'ella', 'ellie'], gender: 'F', meaning: 'God is my oath' },
  { english: 'Malka', hebrew: 'מלכה', variants: ['malkah', 'molly', 'mildred', 'marjorie', 'queenie'], gender: 'F', meaning: 'Queen' },
  { english: 'Zipporah', hebrew: 'צפורה', variants: ['tziporah', 'tzipora', 'tzipi', 'feige', 'fanny', 'florence'], gender: 'F', meaning: 'Bird' },
  { english: 'Penina', hebrew: 'פנינה', variants: ['pnina', 'pearl', 'paula', 'pauline', 'phyllis'], gender: 'F', meaning: 'Pearl' },
  { english: 'Hadassah', hebrew: 'הדסה', variants: ['hadas', 'hadassa', 'helen', 'harriet'], gender: 'F', meaning: 'Myrtle tree' },
  { english: 'Yocheved', hebrew: 'יוכבד', variants: ['jochebed', 'joan', 'joanne', 'joyce'], gender: 'F', meaning: 'Glory of God' },
  { english: 'Shifra', hebrew: 'שפרה', variants: ['shiphrah', 'sharon', 'sheila', 'sophie', 'sophia'], gender: 'F', meaning: 'Beautiful / pleasing' },
  { english: 'Puah', hebrew: 'פועה', variants: ['pua'], gender: 'F', meaning: 'Splendid' },
  { english: 'Aviva', hebrew: 'אביבה', variants: ['aviv', 'april'], gender: 'F', meaning: 'Springtime' },
  { english: 'Ilana', hebrew: 'אילנה', variants: ['elana', 'alana', 'elaine'], gender: 'F', meaning: 'Tree' },
  { english: 'Aliza', hebrew: 'עליזה', variants: ['eliza', 'alice'], gender: 'F', meaning: 'Joyful' },
  { english: 'Dalia', hebrew: 'דליה', variants: ['dahlia', 'delia'], gender: 'F', meaning: 'Branch' },
  { english: 'Michal', hebrew: 'מיכל', variants: ['michelle', 'mika'], gender: 'F', meaning: 'Brook / who is like God' },
  { english: 'Maya', hebrew: 'מאיה', variants: ['maia'], gender: 'F', meaning: 'Water' },
  { english: 'Noa', hebrew: 'נעה', variants: ['noah', 'nora'], gender: 'F', meaning: 'Movement' },
  { english: 'Shira', hebrew: 'שירה', variants: ['shir', 'shirley'], gender: 'F', meaning: 'Song / poetry' },
  { english: 'Rina', hebrew: 'רינה', variants: ['rinnah', 'renee', 'irene'], gender: 'F', meaning: 'Joyful song' },
  { english: 'Tova', hebrew: 'טובה', variants: ['tovah', 'toby', 'tillie'], gender: 'F', meaning: 'Good' },
  { english: 'Golda', hebrew: 'גולדה', variants: ['goldie', 'gloria', 'grace'], gender: 'F', meaning: 'Gold' },
  { english: 'Gittel', hebrew: 'גיטל', variants: ['gita', 'gertrude', 'gladys'], gender: 'F', meaning: 'Good' },
  { english: 'Fruma', hebrew: 'פרומה', variants: ['frances', 'frieda'], gender: 'F', meaning: 'Pious' },
  { english: 'Sheindel', hebrew: 'שיינדל', variants: ['shaindel', 'shane', 'jean', 'jane', 'janet'], gender: 'F', meaning: 'Beautiful' },
  { english: 'Bluma', hebrew: 'בלומה', variants: ['blossom', 'blanche', 'bella', 'belle'], gender: 'F', meaning: 'Flower' },
  { english: 'Pesha', hebrew: 'פעשא', variants: ['pessel', 'patricia', 'peggy'], gender: 'F', meaning: 'Pearl / noble' },
  { english: 'Raizel', hebrew: 'רייזל', variants: ['rochel', 'rose', 'rachel'], gender: 'F', meaning: 'Rose' },
  { english: 'Zelda', hebrew: 'זלדה', variants: ['selma'], gender: 'F', meaning: 'Blessed / happy' },
  { english: 'Nechama', hebrew: 'נחמה', variants: ['nehama', 'nadine'], gender: 'F', meaning: 'Comfort' },
  { english: 'Menucha', hebrew: 'מנוחה', variants: ['minnie'], gender: 'F', meaning: 'Rest / peace' },
  { english: 'Yaffa', hebrew: 'יפה', variants: ['yafa', 'jaffa', 'judith'], gender: 'F', meaning: 'Beautiful' },
  { english: 'Orly', hebrew: 'אורלי', variants: ['orli', 'ora'], gender: 'F', meaning: 'My light' },
  { english: 'Ayelet', hebrew: 'איילת', variants: ['ayala'], gender: 'F', meaning: 'Gazelle / morning star' },
  { english: 'Keren', hebrew: 'קרן', variants: ['karen', 'carol', 'carolyn'], gender: 'F', meaning: 'Ray of light' },
  { english: 'Liat', hebrew: 'ליאת', variants: ['leah'], gender: 'F', meaning: 'You are mine' },
  { english: 'Nava', hebrew: 'נאוה', variants: ['navah'], gender: 'F', meaning: 'Beautiful / pleasant' },
  { english: 'Sima', hebrew: 'סימה', variants: ['selma', 'sylvia'], gender: 'F', meaning: 'Treasure' },
  { english: 'Tehila', hebrew: 'תהילה', variants: ['tehilla'], gender: 'F', meaning: 'Praise' },
  { english: 'Zahava', hebrew: 'זהבה', variants: ['zehava'], gender: 'F', meaning: 'Golden' },
  { english: 'Nitzan', hebrew: 'ניצן', variants: [], gender: 'U', meaning: 'Flower bud' },
  { english: 'Orit', hebrew: 'אורית', variants: ['ora'], gender: 'F', meaning: 'Light' },
];

export interface NameConversionResult {
  hebrew: string;
  english: string;
  matchedEntries: NameEntry[];
  isExactMatch: boolean;
}

/**
 * Phonetic fallback transliterator for unlisted English names -> Hebrew letters.
 */
export function transliterateEnglishToHebrew(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return '';

  let out = '';
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    const ch = clean[i];

    if (pair === 'sh') {
      out += 'ש';
      i += 2;
      continue;
    }
    if (pair === 'ch' || pair === 'kh') {
      out += 'ח';
      i += 2;
      continue;
    }
    if (pair === 'tz' || pair === 'ts') {
      out += 'צ';
      i += 2;
      continue;
    }
    if (pair === 'th') {
      out += 'ת';
      i += 2;
      continue;
    }
    if (pair === 'ph') {
      out += 'פ';
      i += 2;
      continue;
    }
    if (pair === 'ee' || pair === 'ie') {
      out += 'י';
      i += 2;
      continue;
    }
    if (pair === 'oo' || pair === 'ou') {
      out += 'ו';
      i += 2;
      continue;
    }

    const isStart = i === 0;
    const isEnd = i === clean.length - 1;

    switch (ch) {
      case 'a':
        if (isStart) out += 'א';
        else if (isEnd) out += 'ה';
        break;
      case 'e':
        if (isStart) out += 'א';
        break;
      case 'i':
      case 'y':
        out += 'י';
        break;
      case 'o':
      case 'u':
        if (isStart) out += 'או';
        else out += 'ו';
        break;
      case 'b':
        out += 'ב';
        break;
      case 'c':
        out += clean[i + 1] === 'e' || clean[i + 1] === 'i' ? 'ס' : 'ק';
        break;
      case 'd':
        out += 'ד';
        break;
      case 'f':
        out += 'פ';
        break;
      case 'g':
        out += 'ג';
        break;
      case 'h':
        out += 'ה';
        break;
      case 'j':
        out += 'י';
        break;
      case 'k':
        out += 'כ';
        break;
      case 'l':
        out += 'ל';
        break;
      case 'm':
        out += 'מ';
        break;
      case 'n':
        out += 'נ';
        break;
      case 'p':
        out += 'פ';
        break;
      case 'q':
        out += 'ק';
        break;
      case 'r':
        out += 'ר';
        break;
      case 's':
        out += 'ס';
        break;
      case 't':
        out += 'ט';
        break;
      case 'v':
      case 'w':
        out += 'ו';
        break;
      case 'x':
        out += 'קס';
        break;
      case 'z':
        out += 'ז';
        break;
    }
    i++;
  }

  // Apply final letters (sofit) at end of word
  if (out.endsWith('כ')) out = out.slice(0, -1) + 'ך';
  else if (out.endsWith('מ')) out = out.slice(0, -1) + 'ם';
  else if (out.endsWith('נ')) out = out.slice(0, -1) + 'ן';
  else if (out.endsWith('פ')) out = out.slice(0, -1) + 'ף';
  else if (out.endsWith('צ')) out = out.slice(0, -1) + 'ץ';

  return out;
}

/**
 * Phonetic transliterator for Hebrew -> English when name isn't in dictionary.
 */
export function transliterateHebrewToEnglish(hebrew: string): string {
  const clean = stripNikud(hebrew).trim();
  if (!clean) return '';

  const map: Record<string, string> = {
    א: 'a',
    ב: 'b',
    ג: 'g',
    ד: 'd',
    ה: 'h',
    ו: 'o',
    ז: 'z',
    ח: 'ch',
    ט: 't',
    י: 'y',
    כ: 'k',
    ך: 'ch',
    ל: 'l',
    מ: 'm',
    ם: 'm',
    נ: 'n',
    ן: 'n',
    ס: 's',
    ע: 'a',
    פ: 'p',
    ף: 'f',
    צ: 'tz',
    ץ: 'tz',
    ק: 'k',
    ר: 'r',
    ש: 'sh',
    ת: 't',
  };

  return clean
    .split(/\s+/)
    .map((word) => {
      const dictHit = HEBREW_NAME_DICTIONARY.find((e) => stripNikud(e.hebrew) === word);
      if (dictHit) return dictHit.english;
      const trans = word
        .split('')
        .map((c) => map[c] ?? '')
        .join('');
      return trans ? trans.charAt(0).toUpperCase() + trans.slice(1) : '';
    })
    .filter(Boolean)
    .join(' ');
}

export function isHebrewString(text: string): boolean {
  return /[\u0590-\u05FF]/.test(text);
}

/**
 * Convert an English (or multi-word English) name to Hebrew, matching dictionary entries first.
 */
export function convertEnglishNameToHebrew(input: string): NameConversionResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { hebrew: '', english: '', matchedEntries: [], isExactMatch: false };
  }

  // If user typed Hebrew already, map back to English
  if (isHebrewString(trimmed)) {
    const words = stripNikud(trimmed).split(/\s+/);
    const matched: NameEntry[] = [];
    const englishParts = words.map((w) => {
      const found = HEBREW_NAME_DICTIONARY.find((e) => stripNikud(e.hebrew) === w);
      if (found) {
        matched.push(found);
        return found.english;
      }
      return transliterateHebrewToEnglish(w);
    });
    return {
      hebrew: trimmed,
      english: englishParts.join(' '),
      matchedEntries: matched,
      isExactMatch: matched.length === words.length,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  const matchedEntries: NameEntry[] = [];
  let allMatched = true;

  const hebrewWords = words.map((rawWord) => {
    const lower = rawWord.toLowerCase().replace(/[^a-z'-]/g, '');
    if (lower === 'ben' || lower === 'son') return 'בן';
    if (lower === 'bat' || lower === 'bas' || lower === 'daughter') return 'בת';

    const exact = HEBREW_NAME_DICTIONARY.find(
      (e) =>
        e.english.toLowerCase() === lower ||
        (e.variants && e.variants.some((v) => v.toLowerCase() === lower))
    );
    if (exact) {
      matchedEntries.push(exact);
      return exact.hebrew;
    }

    allMatched = false;
    return transliterateEnglishToHebrew(lower);
  });

  return {
    hebrew: hebrewWords.join(' '),
    english: trimmed,
    matchedEntries,
    isExactMatch: allMatched,
  };
}

export function searchNameDictionary(query: string, limit = 8): NameEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const isHe = isHebrewString(q);

  const scored: Array<{ entry: NameEntry; score: number }> = [];
  for (const entry of HEBREW_NAME_DICTIONARY) {
    let score = 0;
    if (isHe) {
      const h = stripNikud(entry.hebrew);
      if (h === q) score = 100;
      else if (h.startsWith(q)) score = 80;
      else if (h.includes(q)) score = 50;
    } else {
      const en = entry.english.toLowerCase();
      if (en === q) score = 100;
      else if (en.startsWith(q)) score = 85;
      else if (entry.variants?.some((v) => v.toLowerCase() === q)) score = 95;
      else if (entry.variants?.some((v) => v.toLowerCase().startsWith(q))) score = 75;
      else if (en.includes(q)) score = 40;
    }
    if (score > 0) scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const unique: NameEntry[] = [];
  for (const item of scored) {
    const key = `${item.entry.english}-${item.entry.hebrew}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item.entry);
      if (unique.length >= limit) break;
    }
  }
  return unique;
}

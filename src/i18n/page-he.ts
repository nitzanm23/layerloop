/**
 * LayerLoop: the Hebrew text of the product page.
 *
 * One entry for every data-i18n and data-i18n-attr key in index.html. scripts/hebrew-page.ts
 * puts these into a copy of the page at build time, which becomes /he/. Values may hold inline
 * HTML where the English element does. Links into the game carry ?lang=he, so the game opens
 * in Hebrew too. A test fails if a key is missing here or no longer used by the page.
 */

/** Keeps an algorithm left to right inside Hebrew text, as R U R' U' is written everywhere. */
const ltr = (moves: string) => `\u2066${moves}\u2069`;

/** The little face beside each layer's heading, the same markup as the English page. */
const face = (lit: number) =>
  `<span class="face" data-lit="${lit}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>`;

const CHIPS =
  '<span class="chips" aria-hidden="true"><span class="chip done">✓</span><span class="chip done">✓</span><span class="chip now">R\'</span><span class="chip">U\'</span><span class="chip">R</span><span class="chip">U</span></span>';

export const PAGE_HE: Record<string, string> = {
  // --- Head ---
  "meta.title": "LayerLoop | לומדים לפתור את הקובייה עם מאמן",
  "meta.description":
    "LayerLoop מלמד לפתור את קוביית ה־3x3 עם מאמן שמראה כל שלב בשיטת השכבות ומסביר למה. משחקים ב־2D או ב־3D, לומדים בשמונה שיעורים, בדפדפן או ב־Mac וב־Windows.",
  "meta.ogDescription":
    "לומדים לפתור את קוביית ה־3x3 עם מאמן שמראה כל שלב ומסביר למה, ב־2D או ב־3D. בדפדפן, וכמשחק למחשב ל־Mac ול־Windows.",
  "meta.imageAlt":
    "LayerLoop במחשב נייד ובטלפון: קובייה בתלת־ממד, ולידה השלב הבא של המאמן",
  "meta.url": "https://nitzanm23.github.io/layerloop/he/",
  "meta.locale": "he_IL",
  "meta.localeAlternate": "en_US",

  // --- Header ---
  "page.a1": "דילוג לתוכן",
  menu: "תפריט",
  "header.label6": "דף הבית של LayerLoop",
  "header.label7": "ניווט בעמוד",
  "header.a1": "איך משחקים",
  "header.a2": "המאמן",
  "header.a3": "האקדמיה",
  "header.a4": "הורדה",
  "header.a5": "לשחק עכשיו",
  "switch.href": "../",
  "switch.lang": "en",
  "switch.text": "English",
  "app.href": "../app/?lang=he",

  // --- Hero ---
  "hero.h11": "פותרים את הקובייה, שכבה אחרי שכבה.",
  "hero.p2":
    "LayerLoop מלמד לפתור את קוביית ה־3x3, עם מאמן לצדכם. הוא מראה את השלב הבא בשיטת המתחילים, מאיר את החלקים שהוא מזיז, מסביר למה, ומסכם כל פתרון. משחקים ב־2D או ב־3D, בדפדפן או במחשב.",
  "hero.a3": "לשחק בדפדפן",
  "hero.a4": "להורדה ל־Mac או ל־Windows",
  "hero.p5": "בחינם, בלי חשבון. ההתקדמות שלכם נשמרת במכשיר.",
  "hero.fallback":
    "כש־JavaScript פועל, כאן מתערבבת קובייה והמאמן פותר אותה, שלב אחרי שלב.",

  // --- How it plays ---
  "how.h21": "איך משחקים",
  "how.h32": "מסובבים את הקובייה",
  "how.p3":
    "גוררים מדבקה כדי לסובב את השכבה שלה, מקישים על לוח המהלכים, או לוחצים על האות של פאה: U, R, F, D, L או B, עם Shift כדי לסובב לאחור. ביטול מהלך תמיד בחינם.",
  "how.h34": "הולכים אחרי המאמן",
  "how.p5":
    "המאמן מראה את השלב הבא: למה הוא הבא בתור, אילו חלקים הוא מזיז, ואת המהלכים שלו כשבבים שמסומנים בזמן שמשחקים אותם. אפשר לבקש אותו בכל רגע, או לתת לו להדריך פתרון שלם.",
  "how.h36": "קוראים את הסיכום",
  "how.p7":
    "פתרון נגמר בניקוד מתוך 100, עם הכלל של כל חלק כתוב לידו, כל מהלך בצבע לפי הכרעת המאמן, והערה על מה לנסות בפעם הבאה.",

  // --- The method ---
  "method.h21": "שמונה שלבים, כל אחד קטן",
  "method.p2":
    "LayerLoop מלמד את שיטת השכבות, הדרך שבה רוב האנשים לומדים את הקובייה. לכל שלב יש מטרה אחת ולכל היותר אלגוריתם אחד, והפס שמעל המאמן מראה איפה אתם.",
  "method.h33": `${face(1)}שכבה 1, לבנה`,
  "method.li4": "<strong>חיננית</strong> הצלעות הלבנות למעלה סביב הצהוב",
  "method.li5": "<strong>צלב לבן</strong> כל צלע למטה אל המרכז שלה",
  "method.li6": `<strong>פינות לבנות</strong> ${ltr("R U R' U'")} עד שהיא נכנסת`,
  "method.h37": `${face(2)}שכבה 2, האמצעית`,
  "method.li8": "<strong>שכבה אמצעית</strong> צלע אחת שמאלה או ימינה",
  "method.h39": `${face(3)}שכבה 3, צהובה`,
  "method.li10": `<strong>צלב צהוב</strong> ${ltr("F R U R' U' F'")}`,
  "method.li11": `<strong>צלעות צהובות</strong> ${ltr("R U R' U R U2 R' U")}`,
  "method.li12": `<strong>מקומות הפינות</strong> ${ltr("U R U' L' U R' U' L")}`,
  "method.li13": `<strong>סיבוב הפינות</strong> ${ltr("R' D' R D")}, וסומכים עליו`,

  // --- The coach ---
  "coach.h21": "שני מאמנים, שניהם כתובים ב־Python",
  "coach.p2":
    "בפתרון שלם, המאמן מתכנן את המסלול של שיטת השכבות מכל מצב שבו הקובייה נמצאת. משחקים בדרך שלכם, והוא מתכנן מחדש משם. פס השלבים זז רק קדימה, כך שאלגוריתם ששובר שכבה לרגע אף פעם לא נראה כמו צעד אחורה.",
  "coach.p3":
    "בחידות, המאמן יודע את המספר המדויק של המהלכים המינימליים. הוא שומר את כל 46,741 המצבים שנמצאים עד ארבעה סיבובים מפתרון, ומחפש עוד ארבעה מהמצב שלכם, ולכן הוא יודע אחרי כל סיבוב אם הוא היה מהטובים ביותר.",
  "coach.p4":
    '<span class="verdict verdict-best">על המסלול</span> הצלב הלבן הושלם. הבא בתור, הפינות הלבנות, מעל המקומות שלהן.',
  "coach.p5": `<span class="verdict verdict-off">דרך משלכם</span> יצאתם מהמסלול של המאמן (הוא תכנן ${ltr("R'")}), ולכן הוא מתכנן מחדש מכאן. גם הדרך שלכם נחשבת.`,
  "coach.p6": `<span class="verdict verdict-detour">עיקוף</span> זה מוסיף 2 מהלכים: נותרו 3 מהלכים. ${ltr("F'")} או ${ltr("B2")} היה עדיף.`,
  "coach.figcaption7": `${CHIPS} המהלכים של השלב כשבבים. הם מסומנים בזמן שמשחקים אותם, כך שאלגוריתם נקרא כמו משפט.`,
  "coach.label8": "דוגמאות להערות של המאמן",

  // --- 2D or 3D ---
  "views.h21": "2D או 3D, אותו משחק",
  "views.p2":
    "אפשר להחליף תצוגה באמצע פתרון. הפריסה השטוחה מראה את כל שש הפאות בבת אחת. הקובייה בתלת־ממד מצוירת עם Three.js ונטענת רק כשבוחרים בה. גוררים את הרקע כדי להסתכל מסביב.",
  "views.figcaption3": "2D, כל הפאות בבת אחת",
  "views.figcaption4": "3D, עם אור וצל אמיתיים",
  "views.alt5":
    "הפריסה השטוחה של הקובייה, עם החלקים של השלב הבא של המאמן מוארים וחץ על הפאה שצריך לסובב",
  "views.alt6":
    "הקובייה בתלת־ממד עם מדבקות מבריקות וחלקים מעוגלים, ליד הלוח של המאמן",

  // --- The Academy ---
  "academy.h21": "האקדמיה",
  "academy.p2":
    "שמונה שיעורים קצרים לוקחים אתכם מהסיבוב הראשון ועד קובייה פתורה. בכל אחד יש משהו לקרוא, הדגמה שמתקדמת מהלך אחרי מהלך, קובייה לעבוד עליה עם המאמן, ושאלה אחת.",
  "academy.p3":
    "הניקוד מתייחס לפתרון הזה ולאופן שבו שיחקתם. המהירות אף פעם לא נספרת.",
  "academy.li4": `<strong>סיבובים והלולאה</strong> הכתיב, ולמה שש פעמים ${ltr("R U R' U'")} מחזירות את הקובייה.`,
  "academy.li5":
    "<strong>מרכזים, צלעות ופינות</strong> עשרים חלקים, ולכל אחד בית אחד.",
  "academy.li6":
    "<strong>החיננית והצלב הלבן</strong> השכבה הראשונה מתחילה למעלה.",
  "academy.li7": `<strong>פינות לבנות: ${ltr("R U R' U'")}</strong> לולאה אחת, מעל כל מקום.`,
  "academy.li8":
    "<strong>השכבה האמצעית</strong> מתאימים מרכז, ואז הולכים שמאלה או ימינה.",
  "academy.li9": "<strong>הצלב הצהוב</strong> נקודה, L, קו, צלב.",
  "academy.li10": "<strong>צלעות ופינות במקום</strong> החלפה ומחזור.",
  "academy.li11": `<strong>סומכים על הלולאה: ${ltr("R' D' R D")}</strong> הפינות האחרונות מסתובבות בזמן שהתחתית נראית שבורה.`,

  // --- Ways to play ---
  "modes.h21": "דרכים לשחק",
  "modes.dt2": "פתרון מודרך",
  "modes.dd3": "ערבוב מלא, והשלב הבא של המאמן תמיד על המסך.",
  "modes.dt4": "החידה היומית",
  "modes.dd5": "שישה או שבעה מהלכים מפתרון, אותה חידה לכולם בכל יום.",
  "modes.dt6": "חידות",
  "modes.dd7":
    "שנים־עשר ערבובים קצרים, משני מהלכים עד שבעה, עם ניקוד מול המספר המדויק של המהלכים המינימליים.",
  "modes.dt8": "פתרון חופשי",
  "modes.dd9": "פתרון משלכם. המאמן מחכה עד שתשאלו.",

  // --- One Python engine ---
  "engine.h21": "מנוע Python אחד בשלושה מקומות",
  "engine.p2":
    "המהלכים של הקובייה, המסלול של שיטת השכבות, החיפוש אחרי הכי מעט מהלכים וההערות של המאמן הם חבילת Python אחת. המשחק סביבה כתוב ב־TypeScript, ב־2D או ב־3D. כל מקום שבו LayerLoop רץ שואל את אותו מנוע, ולכן המאמן אומר אותו דבר בכל מקום.",
  "engine.h33": "משחק למחשב",
  "engine.p4":
    "חלון pywebview סביב המשחק, עם Python שרץ במחשב שלכם, וההתקדמות נשמרת בקובץ.",
  "engine.h35": "דפדפן",
  "engine.p6":
    "אותו משחק, עם Python שקומפל ל־WebAssembly על ידי Pyodide ורץ ב־Web Worker, כך שהלוח אף פעם לא מחכה לו.",
  "engine.h37": "שורת הפקודה",
  "engine.p8":
    "החבילה לבדה: המסלול של השיטה שלב אחרי שלב, המספר המדויק של המהלכים המינימליים, החידה היומית, או ערבוב חדש.",

  // --- Download ---
  "download.h21": "הורדה",
  "download.p2":
    "גרסה 1.1. המשחק למחשב זהה למשחק בדפדפן, בחלון משלו, וההתקדמות נשמרת בקובץ במחשב שלכם. תוכניות ההתקנה עוד לא חתומות בתעודת מפתחים בתשלום, ולכן המחשב ישאל פעם אחת לפני ההפעלה הראשונה.",
  "download.p3": "macOS 14 Sonoma ואילך",
  "download.a4": "Apple silicon (M1 ואילך)",
  "download.li5":
    "פותחים את קובץ ה־\u200e.dmg וגוררים את LayerLoop לתיקיית Applications.",
  // The right to left mark keeps "LayerLoop." and "macOS" from reading as one English run.
  "download.li6":
    "פותחים את LayerLoop.\u200f macOS יודיע שהוא לא יכול לבדוק את האפליקציה, וסוגרים את ההודעה (Done).",
  "download.li7":
    "בהגדרות המערכת פותחים את „פרטיות ואבטחה” (Privacy &amp; Security), גוללים למטה ולוחצים על „פתיחה בכל זאת” (Open Anyway) ליד LayerLoop.",
  "download.p8": "Windows 10 או 11, 64 סיביות",
  "download.a9": "להורדת תוכנית ההתקנה",
  "download.li10": "מריצים את LayerLoop-Windows-Setup.exe.",
  "download.li11":
    "אם מופיע Microsoft Defender SmartScreen, לוחצים על „מידע נוסף” (More info) ובוחרים להפעיל בכל זאת (Run anyway).",
  "download.li12": "מסיימים את ההתקנה ופותחים את LayerLoop מתפריט התחל.",
  "download.p13":
    'כל הגרסאות, עם השינויים בכל אחת, נמצאות ב<a href="https://github.com/nitzanm23/layerloop/releases">דף הגרסאות</a>. קוד המקור נמצא ב־<a href="https://github.com/nitzanm23/layerloop">GitHub</a>. למשחק <a href="../app/?lang=he">בדפדפן</a> לא צריך להתקין כלום.',

  // --- Footer ---
  "footer.p1": "משחק למחשב ולדפדפן · הדגמה לתיק עבודות",
  "footer.built": "LayerLoop. נבנה על ידי",
};

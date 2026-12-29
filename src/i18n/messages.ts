/**
 * LayerLoop: everything the game's screens say, in English and Hebrew.
 *
 * The screens are built in code, so their words live here: the menus, the game, the lessons'
 * frame, the dialogs, and the messages. What the coach says, the lessons themselves, the review
 * and the names of games and stages come from the Python engine, in the same language
 * (layerloop/words.py). Messages that take values are functions, so TypeScript checks that both
 * languages take the same values and that neither misses one. Moves keep their notation (R U R'
 * U') in both languages.
 */

import type { Lang } from "./lang";

export type { Lang };

type Verdict = "best" | "detour" | "undo" | "far" | "off";

export interface Messages {
  moves(count: number): string;
  stars(count: number, of: number): string;
  verdicts: Record<Verdict, string>;
  /** The badge for a move on the coach's route, where "best" means on the route. */
  onRoute: string;
  faces: Record<string, string>;
  boot: { starting: string; failed: string; retry: string };
  bar: {
    home: string;
    settings: string;
    about: string;
    menu: string;
    back: string;
  };
  home: {
    title: string;
    lede: string;
    free: string;
    nextLesson: string;
    start: string;
    guided: string;
    modes: string;
    academy: string;
    academyText: string;
    lessonsDone(count: number, total: number): string;
    guidedText: string;
    guidedStatus: string;
    daily: string;
    dailyText(moves: number): string;
    notSolved: string;
    puzzles: string;
    puzzlesText: string;
    solved(count: number, total: number): string;
    freeText: string;
    solves(count: number): string;
    notTried: string;
  };
  lists: {
    puzzlesText: string;
    today: string;
    set: string;
    puzzle(number: number): string;
    academyText: string;
    notStarted: string;
    best(moves: number): string;
    allPuzzles: string;
    morePuzzles: string;
    anotherGuided: string;
    anotherScramble: string;
  };
  play: {
    trace: string;
    coach: string;
    moves: string;
    left: string;
    route: string;
    time: string;
    undo: string;
    redo: string;
    hint: string;
    show: string;
    stop: string;
    restart: string;
    noGame(id: string): string;
    lessonStart: string;
    exactStart(moves: number): string;
    guidedStart: string;
    freeStart: string;
    fewest(moves: number): string;
    coachRoute(moves: number): string;
    shortcuts: string;
    stages: string;
    turn(move: string): string;
    face(face: string): string;
    turns: string;
    stepMoves: string;
    played(move: string): string;
    undone(move: string): string;
    redone(move: string): string;
    next(move: string): string;
    startingOver: string;
    stopped: string;
    coachFinished: string;
    mark(move: string, verdict: string): string;
    stage(done: number, total: number, goal: string): string;
    solved: string;
  };
  review: {
    outOf: string;
    line(moves: number, name: string, reference: number): string;
    parts: string;
    trace: string;
    finePrint: string;
    perfect: string;
    solved: string;
    menu: string;
    again: string;
    legend: Record<Verdict, string>;
  };
  lesson: {
    back: string;
    academy: string;
    of(number: number, total: number): string;
    steps: string;
    nav: string;
    kinds: Record<"read" | "watch" | "task" | "quiz", string>;
    stepDot(number: number, kind: string): string;
    finish: string;
    skip: string;
    next: string;
    oneMove: string;
    again: string;
    moves: string;
    watched: string;
    pause: string;
    done: string;
    playOn: string;
    play: string;
    coachFinished: string;
    within(moves: number, reference: number): string;
    over(moves: number, reference: number): string;
    taskDone(moves: number): string;
    right: string;
    wrong: string;
    tryAgain: string;
    complete: string;
    starFinish: string;
    starQuestion: string;
    noStarQuestion: string;
    starTask: string;
    noStarTask: string;
    following(number: number, title: string): string;
    toGuided: string;
    all: string;
  };
  settings: {
    title: string;
    done: string;
    view: string;
    viewNote: string;
    coach: string;
    coachNote: string;
    letters: string;
    lettersNote: string;
    speed: string;
    slow: string;
    normal: string;
    fast: string;
    sound: string;
    volume: string;
    motion: string;
    system: string;
    full: string;
    reduced: string;
    language: string;
    languageNote: string;
  };
  about: { title: string; text: string; source: string; close: string };
  help: {
    title: string;
    text: string;
    caption: string;
    close: string;
    keys: [string, string][];
  };
  cube: {
    net: string;
    arrow(face: string, move: string): string;
  };
  credit: { kind: string; built(year: number): string };
}

export const en: Messages = {
  moves: (count) => (count === 1 ? "1 move" : `${count} moves`),
  stars: (count, of) => `${count} of ${of} stars`,
  verdicts: {
    best: "Best move",
    detour: "Detour",
    undo: "Took back",
    far: "Out of reach",
    off: "Own way",
  },
  onRoute: "On the route",
  faces: {
    U: "up",
    D: "down",
    F: "front",
    B: "back",
    R: "right",
    L: "left",
  },
  boot: {
    starting: "Starting the Python engine",
    failed: "The game's Python engine didn't start",
    retry: "Try again",
  },
  bar: {
    home: "Home",
    settings: "Settings",
    about: "About LayerLoop",
    menu: "Menu",
    back: "Back to the menu",
  },
  home: {
    title: "Solve the cube, one layer at a time.",
    lede: "A coach that knows the way. It shows the next step of the beginner's method, says why, and tells you how each turn went. Eight short lessons take you from your first turn to a solved cube.",
    free: "Free solve",
    nextLesson: "Next lesson",
    start: "Start learning",
    guided: "Guided solve",
    modes: "Ways to play",
    academy: "Academy",
    academyText:
      "Eight lessons: the notation, the pieces, then each stage of the method.",
    lessonsDone: (count, total) => `${count} of ${total} lessons`,
    guidedText:
      "A full scramble, with the coach showing each step and the pieces it moves.",
    guidedStatus: "A new scramble each time",
    daily: "Daily puzzle",
    dailyText: (moves) =>
      `${moves} moves from solved, the same for everyone today. Find the fewest.`,
    notSolved: "Not solved yet",
    puzzles: "Puzzles",
    puzzlesText:
      "Twelve short scrambles, from 2 to 7 moves, with the exact fewest moves.",
    solved: (count, total) => `${count} of ${total} solved`,
    freeText:
      "Your own solve. The coach stays quiet until you ask, and reviews it at the end.",
    solves: (count) => `${count} solved`,
    notTried: "Not tried yet",
  },
  lists: {
    puzzlesText:
      "Short scrambles, two to seven moves from solved. The coach knows the exact fewest moves for every one, so it can tell you after each turn whether it was one of the best.",
    today: "Today",
    set: "The set",
    puzzle: (number) => `Puzzle ${number}`,
    academyText:
      "Eight short lessons, from the first turn to a solved cube. Each has something to read, a demonstration, a cube to work on, and one question.",
    notStarted: "Not started",
    best: (moves) => `Best ${moves}`,
    allPuzzles: "All puzzles",
    morePuzzles: "More puzzles",
    anotherGuided: "Another guided solve",
    anotherScramble: "Another scramble",
  },
  play: {
    trace: "Your moves, colored by the coach's verdict",
    coach: "Coach",
    moves: "Moves",
    left: "Left",
    route: "Route",
    time: "Time",
    undo: "Undo",
    redo: "Redo",
    hint: "Hint",
    show: "Show me",
    stop: "Stop",
    restart: "Start over",
    noGame: (id) => `There is no game ${id}.`,
    lessonStart:
      "Your turn. Drag a sticker, press a face key, or use the pad below.",
    exactStart: (moves) =>
      `Solve it in ${moves} moves, the fewest possible. The coach knows the exact count after every turn.`,
    guidedStart:
      "The coach shows each step below: why it's next, and its moves. Play them and watch the pieces go home.",
    freeStart:
      "Solve it your own way. The coach tracks the stages, and H shows the next step when you want it.",
    fewest: (moves) => `Fewest moves: ${moves}`,
    coachRoute: (moves) => `The coach's route: ${moves} moves`,
    shortcuts: "Keyboard shortcuts",
    stages: "The method's stages",
    turn: (move) => `Turn ${move}`,
    face: (face) => `${face} face`,
    turns: "Turns",
    stepMoves: "The step's moves",
    played: (move) => `${move}.`,
    undone: (move) => `Undone: ${move} taken back. Undo is free.`,
    redone: (move) => `Redone: ${move}.`,
    next: (move) => `Next: ${move}. Here's the step it starts.`,
    startingOver: "Starting over. The count is back to zero.",
    stopped: "Stopped. Carry on from here.",
    coachFinished:
      "Finished by the coach. Start over to try it yourself, and it will count.",
    mark: (move, verdict) => `${move}, ${verdict.toLowerCase()}`,
    stage: (done, total, goal) => ` ${done} of ${total}. ${goal}`,
    solved: "Solved",
  },
  review: {
    outOf: "/ 100",
    line: (moves, name, reference) =>
      `${moves} moves. ${name.replace(/^./, (c) => c.toUpperCase())}: ${reference}.`,
    parts: "How the score is made",
    trace: "Every move, colored by the coach's verdict",
    finePrint: "Speed never counts. This scores this game, not you.",
    perfect: "Perfect",
    solved: "Solved",
    menu: "Menu",
    again: "Play again",
    legend: {
      best: "Best",
      detour: "Detour",
      off: "Own way",
      undo: "Took back",
      far: "Out of reach",
    },
  },
  lesson: {
    back: "Back",
    academy: "Academy",
    of: (number, total) => `Lesson ${number} of ${total}`,
    steps: "Steps",
    nav: "Lesson steps",
    kinds: { read: "read", watch: "watch", task: "task", quiz: "quiz" },
    stepDot: (number, kind) => `Step ${number}: ${kind}`,
    finish: "Finish",
    skip: "Skip",
    next: "Next",
    oneMove: "One move",
    again: "Again",
    moves: "Moves",
    watched:
      "That's the whole demonstration. Play it again, or go on to try it yourself.",
    pause: "Pause",
    done: "Done",
    playOn: "Play on",
    play: "Play",
    coachFinished:
      "The coach finished it. Start over and do it yourself to complete the task.",
    within: (moves, reference) =>
      `Done in ${moves} moves, within the coach's ${reference}. Task complete.`,
    over: (moves, reference) =>
      `Done in ${moves} moves. The coach needed ${reference}: start over to try for it, or go on.`,
    taskDone: (moves) => `Done in ${moves} moves. Task complete.`,
    right: "Right. ",
    wrong: "Not quite. ",
    tryAgain: "Look at the rule again and try another answer.",
    complete: "Lesson complete",
    starFinish: "One star for finishing the lesson.",
    starQuestion: "One star for getting the question right the first time.",
    noStarQuestion:
      "The first answer was wrong, so no star for the question. Retake the lesson to earn it.",
    starTask: "One star for doing the task within the coach's number of moves.",
    noStarTask: "No star for the task: it took more moves than the coach's.",
    following: (number, title) => `Lesson ${number}: ${title}`,
    toGuided: "Put it to work: a guided solve",
    all: "All lessons",
  },
  settings: {
    title: "Settings",
    done: "Done",
    view: "View",
    viewNote: "3D needs WebGL",
    coach: "Coach after each move",
    coachNote: "Says how each move went, and why",
    letters: "Letters on the centers",
    lettersNote: "U R F D L B, to match the notation",
    speed: "Turn speed",
    slow: "Slow",
    normal: "Normal",
    fast: "Fast",
    sound: "Sound",
    volume: "Volume",
    motion: "Motion",
    system: "System",
    full: "Full",
    reduced: "Reduced",
    language: "Language",
    languageNote: "A game in progress starts again",
  },
  about: {
    title: "About LayerLoop",
    text: "Learn to solve the 3x3 cube, one layer at a time, with a coach that explains every step. The rules, the method, and the coach are written in Python.",
    source: "Source code on GitHub",
    close: "Close",
  },
  help: {
    title: "How to move",
    text: "Hold the cube with yellow on top and green facing you. A letter names a face: U up, D down, F front, B back, R right, L left. A letter alone turns that face clockwise, as you look at it. An apostrophe turns it counterclockwise, and a 2 turns it twice. Drag a sticker, tap the pad under the cube, or use the keys.",
    caption: "Keyboard shortcuts",
    close: "Close",
    keys: [
      ["U R F D L B", "Turn that face clockwise"],
      ["Shift + a face", "Turn it counterclockwise"],
      ["Drag a sticker", "Turn its layer the way you drag"],
      ["Drag the background", "Look around the cube (3D)"],
      ["Backspace, Ctrl+Z", "Undo (free)"],
      ["Shift+Ctrl+Z", "Redo"],
      ["H", "Hint with a reason"],
      ["Enter", "Play the coach's next move"],
      ["N", "Start over"],
      ["V", "Switch between 2D and 3D"],
      ["?", "These shortcuts"],
    ],
  },
  cube: {
    net: "The cube, unfolded",
    arrow: (face, move) => `Next: turn the ${face} face, ${move}`,
  },
  credit: {
    kind: "Desktop and browser game · Portfolio demonstration",
    built: (year) => `© ${year} LayerLoop. Built by `,
  },
};

/** Keeps a move or a run of moves left to right inside Hebrew text. */
const ltr = (text: string) => `\u2066${text}\u2069`;

/** Hebrew addresses the player in the plural, which is the usual gender neutral form. */
export const he: Messages = {
  moves: (count) => (count === 1 ? "מהלך אחד" : `${count} מהלכים`),
  stars: (count, of) => `${count} מתוך ${of} כוכבים`,
  verdicts: {
    best: "מהלך מיטבי",
    detour: "עיקוף",
    undo: "ביטול",
    far: "מחוץ לטווח",
    off: "דרך משלכם",
  },
  onRoute: "על המסלול",
  faces: {
    U: "העליונה",
    D: "התחתונה",
    F: "הקדמית",
    B: "האחורית",
    R: "הימנית",
    L: "השמאלית",
  },
  boot: {
    starting: "מפעיל את מנוע ה־Python",
    failed: "מנוע ה־Python של המשחק לא עלה",
    retry: "לנסות שוב",
  },
  bar: {
    home: "דף הבית",
    settings: "הגדרות",
    about: "אודות LayerLoop",
    menu: "תפריט",
    back: "חזרה לתפריט",
  },
  home: {
    title: "פותרים את הקובייה, שכבה אחרי שכבה.",
    lede: "מאמן שמכיר את הדרך. הוא מראה את השלב הבא בשיטת המתחילים, מסביר למה, ואומר איך הלך כל סיבוב. שמונה שיעורים קצרים לוקחים אתכם מהסיבוב הראשון ועד קובייה פתורה.",
    free: "פתרון חופשי",
    nextLesson: "השיעור הבא",
    start: "להתחיל ללמוד",
    guided: "פתרון מודרך",
    modes: "דרכים לשחק",
    academy: "האקדמיה",
    academyText: "שמונה שיעורים: הכתיב, החלקים, ואז כל שלב בשיטה.",
    lessonsDone: (count, total) => `${count} מתוך ${total} שיעורים`,
    guidedText: "ערבוב מלא, והמאמן מראה כל שלב ואת החלקים שהוא מזיז.",
    guidedStatus: "ערבוב חדש בכל פעם",
    daily: "החידה היומית",
    dailyText: (moves) =>
      `${moves} מהלכים מפתרון, אותה חידה לכולם היום. מצאו את הדרך הקצרה ביותר.`,
    notSolved: "עוד לא נפתרה",
    puzzles: "חידות",
    puzzlesText:
      "שנים־עשר ערבובים קצרים, מ־2 עד 7 מהלכים, עם המספר המדויק של המהלכים המינימליים.",
    solved: (count, total) => `${count} מתוך ${total} נפתרו`,
    freeText: "פתרון משלכם. המאמן שותק עד שתשאלו, ומסכם בסוף.",
    solves: (count) => (count === 1 ? "פתרון אחד" : `${count} פתרונות`),
    notTried: "עוד לא ניסיתם",
  },
  lists: {
    puzzlesText:
      "ערבובים קצרים, שניים עד שבעה מהלכים מפתרון. המאמן יודע את המספר המדויק של המהלכים המינימליים בכל אחד, ולכן הוא יכול לומר אחרי כל סיבוב אם הוא היה מהטובים ביותר.",
    today: "היום",
    set: "הסדרה",
    puzzle: (number) => `חידה ${number}`,
    academyText:
      "שמונה שיעורים קצרים, מהסיבוב הראשון ועד קובייה פתורה. בכל אחד יש משהו לקרוא, הדגמה, קובייה לעבוד עליה ושאלה אחת.",
    notStarted: "עוד לא התחיל",
    best: (moves) => `שיא: ${moves}`,
    allPuzzles: "כל החידות",
    morePuzzles: "עוד חידות",
    anotherGuided: "עוד פתרון מודרך",
    anotherScramble: "עוד ערבוב",
  },
  play: {
    trace: "המהלכים שלכם, בצבע לפי הכרעת המאמן",
    coach: "מאמן",
    moves: "מהלכים",
    left: "נותרו",
    route: "מסלול",
    time: "זמן",
    // The usual Hebrew pair for undo and redo, short enough to fit on a phone beside the others.
    undo: "בטל",
    redo: "בצע שוב",
    hint: "רמז",
    show: "הראו לי",
    stop: "עצירה",
    restart: "מההתחלה",
    noGame: (id) => `אין משחק ${id}.`,
    lessonStart: "תורכם. גררו מדבקה, הקישו על מקש של פאה או השתמשו בלוח למטה.",
    exactStart: (moves) =>
      `פתרו אותה ב־${moves} מהלכים, המספר הקטן ביותר האפשרי. המאמן יודע את הספירה המדויקת אחרי כל סיבוב.`,
    guidedStart:
      "המאמן מראה כל שלב למטה: למה הוא הבא בתור, ואת המהלכים שלו. שחקו אותם וצפו בחלקים חוזרים הביתה.",
    freeStart:
      "פתרו בדרך שלכם. המאמן עוקב אחרי השלבים, ו־H מראה את השלב הבא כשתרצו.",
    fewest: (moves) => `הכי מעט מהלכים: ${moves}`,
    coachRoute: (moves) => `המסלול של המאמן: ${moves} מהלכים`,
    shortcuts: "קיצורי מקלדת",
    stages: "שלבי השיטה",
    turn: (move) => `סיבוב ${move}`,
    face: (face) => `פאה ${face}`,
    turns: "סיבובים",
    stepMoves: "המהלכים של השלב",
    played: (move) => `${ltr(move)}.`,
    undone: (move) => `בוטל: ${ltr(move)} הוחזר. ביטול מהלך הוא בחינם.`,
    redone: (move) => `בוצע מחדש: ${ltr(move)}.`,
    next: (move) => `הבא בתור: ${ltr(move)}. הנה השלב שהוא פותח.`,
    startingOver: "מתחילים מחדש. הספירה חזרה לאפס.",
    stopped: "נעצר. המשיכו מכאן.",
    coachFinished: "המאמן סיים. התחילו מחדש כדי לנסות בעצמכם, וזה ייספר.",
    mark: (move, verdict) => `${move}, ${verdict}`,
    stage: (done, total, goal) => ` ${done} מתוך ${total}. ${goal}`,
    solved: "נפתר",
  },
  review: {
    outOf: "/ 100",
    line: (moves, name, reference) => `${moves} מהלכים. ${name}: ${reference}.`,
    parts: "איך הניקוד מחושב",
    trace: "כל המהלכים, בצבע לפי הכרעת המאמן",
    finePrint: "המהירות אף פעם לא נספרת. הניקוד שופט את המשחק הזה, לא אתכם.",
    perfect: "מושלם",
    solved: "נפתר",
    menu: "תפריט",
    again: "לשחק שוב",
    legend: {
      best: "מיטבי",
      detour: "עיקוף",
      off: "דרך משלכם",
      undo: "ביטול",
      far: "מחוץ לטווח",
    },
  },
  lesson: {
    back: "חזרה",
    academy: "האקדמיה",
    of: (number, total) => `שיעור ${number} מתוך ${total}`,
    steps: "שלבים",
    nav: "שלבי השיעור",
    kinds: { read: "קריאה", watch: "הדגמה", task: "משימה", quiz: "שאלה" },
    stepDot: (number, kind) => `שלב ${number}: ${kind}`,
    finish: "סיום",
    skip: "דילוג",
    next: "הבא",
    oneMove: "מהלך אחד",
    again: "שוב",
    moves: "מהלכים",
    watched: "זו כל ההדגמה. אפשר לצפות בה שוב, או להמשיך ולנסות בעצמכם.",
    pause: "השהיה",
    done: "סיום",
    playOn: "להמשיך",
    play: "הפעלה",
    coachFinished:
      "המאמן סיים. התחילו מחדש ועשו את זה בעצמכם כדי להשלים את המשימה.",
    within: (moves, reference) =>
      `בוצע ב־${moves} מהלכים, לא יותר מ־${reference} המהלכים של המאמן. המשימה הושלמה.`,
    over: (moves, reference) =>
      `בוצע ב־${moves} מהלכים. למאמן הספיקו ${reference}: התחילו מחדש כדי לנסות להשתוות, או המשיכו.`,
    taskDone: (moves) => `בוצע ב־${moves} מהלכים. המשימה הושלמה.`,
    right: "נכון. ",
    wrong: "לא בדיוק. ",
    tryAgain: "הסתכלו שוב על הכלל ונסו תשובה אחרת.",
    complete: "השיעור הושלם",
    starFinish: "כוכב אחד על סיום השיעור.",
    starQuestion: "כוכב אחד על תשובה נכונה לשאלה בפעם הראשונה.",
    noStarQuestion:
      "התשובה הראשונה הייתה שגויה, ולכן אין כוכב על השאלה. עשו את השיעור שוב כדי להרוויח אותו.",
    starTask: "כוכב אחד על ביצוע המשימה בתוך מספר המהלכים של המאמן.",
    noStarTask: "אין כוכב על המשימה: היא לקחה יותר מהלכים משל המאמן.",
    following: (number, title) => `שיעור ${number}: ${title}`,
    toGuided: "לנסות את זה: פתרון מודרך",
    all: "כל השיעורים",
  },
  settings: {
    title: "הגדרות",
    done: "סיום",
    view: "תצוגה",
    viewNote: "3D דורש WebGL",
    coach: "מאמן אחרי כל מהלך",
    coachNote: "אומר איך הלך כל מהלך, ולמה",
    letters: "אותיות על המרכזים",
    lettersNote: "U R F D L B, כמו בכתיב",
    speed: "מהירות סיבוב",
    slow: "איטית",
    normal: "רגילה",
    fast: "מהירה",
    sound: "צליל",
    volume: "עוצמה",
    motion: "תנועה",
    system: "לפי המערכת",
    full: "מלאה",
    reduced: "מופחתת",
    language: "שפה",
    languageNote: "משחק פעיל יתחיל מחדש",
  },
  about: {
    title: "אודות LayerLoop",
    text: "לומדים לפתור את קוביית ה־3x3, שכבה אחרי שכבה, עם מאמן שמסביר כל שלב. הכללים, השיטה והמאמן כתובים ב־Python.",
    source: "קוד המקור ב־GitHub",
    close: "סגירה",
  },
  help: {
    title: "איך מזיזים",
    text: "מחזיקים את הקובייה עם הצהוב למעלה והירוק מולכם. אות מציינת פאה: U למעלה, D למטה, F מקדימה, B מאחור, R מימין, L משמאל. אות לבדה מסובבת את הפאה עם כיוון השעון, כשמסתכלים עליה. גרש מסובב אותה נגד כיוון השעון, ו־2 מסובב אותה פעמיים. גוררים מדבקה, מקישים על הלוח שמתחת לקובייה, או משתמשים במקשים.",
    caption: "קיצורי מקלדת",
    close: "סגירה",
    keys: [
      ["U R F D L B", "סיבוב הפאה עם כיוון השעון"],
      ["Shift + פאה", "סיבוב נגד כיוון השעון"],
      ["גרירת מדבקה", "סיבוב השכבה שלה לכיוון הגרירה"],
      ["גרירת הרקע", "הסתכלות מסביב לקובייה (3D)"],
      ["Backspace, Ctrl+Z", "ביטול מהלך (בחינם)"],
      ["Shift+Ctrl+Z", "ביצוע מחדש"],
      ["H", "רמז עם הסבר"],
      ["Enter", "המהלך הבא של המאמן"],
      ["N", "התחלה מחדש"],
      ["V", "מעבר בין 2D ל־3D"],
      ["?", "הקיצורים האלה"],
    ],
  },
  cube: {
    net: "הקובייה, פרוסה",
    arrow: (face, move) => `הבא בתור: סובבו את הפאה ${face}, ${ltr(move)}`,
  },
  credit: {
    kind: "משחק למחשב ולדפדפן · הדגמה לתיק עבודות",
    built: (year) => `© ${year} LayerLoop. נבנה על ידי `,
  },
};

export const MESSAGES: Record<Lang, Messages> = { en, he };

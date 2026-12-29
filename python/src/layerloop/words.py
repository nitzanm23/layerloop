"""Everything the engine writes for a player, in English and Hebrew.

The method's reasons, the coach's verdicts, the review, and the names of games and stages are put
together from these templates, so the rules stay in one place and each language only says them
its own way. A template names its values in braces. Both languages get the same values, and a
test checks that every template in one language has a partner in the other that uses only those.

Hebrew addresses the player in the plural, the usual gender neutral form. Moves keep the
notation every cuber reads (U, R', F2), and algorithms are wrapped in left to right isolates so
their order survives inside a Hebrew sentence. Pieces are named by their colors: an edge is a
צלע, a corner a פינה and a center a מרכז. The lessons, which are longer, are in lessons_he.py.
"""

from __future__ import annotations

from typing import Literal

Language = Literal["en", "he"]
LANGUAGES: tuple[Language, ...] = ("en", "he")

# Keeps moves and formulas left to right inside Hebrew text.
LTR, END = "\u2066", "\u2069"


def language(value: object) -> Language:
    """A language the engine writes in, or English for anything else."""
    return "he" if value == "he" else "en"


def moves_text(lang: Language, moves: str) -> str:
    """Moves as one run, isolated left to right in Hebrew so "R U R' U'" keeps its order."""
    return f"{LTR}{moves}{END}" if lang == "he" else moves


# The colors by the face whose center has them.
COLORS: dict[Language, dict[str, str]] = {
    "en": {"U": "yellow", "D": "white", "F": "green", "R": "orange", "B": "blue", "L": "red"},
    "he": {"U": "צהוב", "D": "לבן", "F": "ירוק", "R": "כתום", "B": "כחול", "L": "אדום"},
}

MONTHS: dict[Language, tuple[str, ...]] = {
    "en": (
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ),
    "he": (
        "ינואר",
        "פברואר",
        "מרץ",
        "אפריל",
        "מאי",
        "יוני",
        "יולי",
        "אוגוסט",
        "ספטמבר",
        "אוקטובר",
        "נובמבר",
        "דצמבר",
    ),
}

# A counted noun: the form for one, and the form for any other count with {n} in it.
NOUNS: dict[Language, dict[str, tuple[str, str]]] = {
    "en": {
        "move": ("1 move", "{n} moves"),
        "other": ("1 other move", "{n} other moves"),
        "hint": ("1 hint", "{n} hints"),
        "undo": ("1 undo", "{n} undos"),
        "time": ("once", "{n} times"),
        "times": ("1 time", "{n} times"),
        # The same counts, for sentences that Hebrew words differently: times rather than moves,
        # and a whole clause for the other moves that do as well.
        "move_times": ("1 move", "{n} moves"),
        "same": ("1 other move", "{n} other moves"),
    },
    "he": {
        "move": ("מהלך אחד", "{n} מהלכים"),
        "other": ("עוד מהלך אחד", "עוד {n} מהלכים"),
        "hint": ("רמז אחד", "{n} רמזים"),
        "undo": ("ביטול אחד", "{n} ביטולים"),
        "time": ("פעם אחת", "{n} פעמים"),
        "times": ("פעם אחת", "{n} פעמים"),
        "move_times": ("פעם אחת", "{n} פעמים"),
        "same": ("מהלך אחד נוסף עושה את אותו הדבר", "עוד {n} מהלכים עושים את אותו הדבר"),
    },
}

TEXT: dict[Language, dict[str, str]] = {
    "en": {
        # --- Pieces and algorithms ---
        "edge": "the {colors} edge",
        "corner": "the {colors} corner",
        "center": "the {color} center",
        "as_played": "{played} ({moves} with the {color} side facing you)",
        "from_there": "{moves} from there ({played} as the cube sits)",
        # --- Stages ---
        "stage_daisy": "Daisy",
        "goal_daisy": "Bring the four white edges up around the yellow center, white side up.",
        "stage_cross": "White cross",
        "goal_cross": "Take each white edge down to its own center.",
        "stage_corners": "White corners",
        "goal_corners": "Put the four white corners in, to finish the first layer.",
        "stage_middle": "Middle layer",
        "goal_middle": "Put the four middle edges in, to finish the second layer.",
        "stage_yellow-cross": "Yellow cross",
        "goal_yellow-cross": "Turn the top edges until yellow faces up on all four.",
        "stage_yellow-edges": "Yellow edges",
        "goal_yellow-edges": "Swap the top edges until each one matches its center.",
        "stage_corner-places": "Corner places",
        "goal_corner-places": "Move the top corners until each one sits between its own colors.",
        "stage_corner-turns": "Corner turns",
        "goal_corner-turns": "Turn each top corner until its yellow faces up.",
        # --- The method: daisy and cross ---
        "keep_petals": "the petals already up stay up",
        "keep_homes": "the white edges already in the cross stay there",
        "keep_join": " and ",
        "meanwhile": " Meanwhile {kept}.",
        "daisy": "Bring {edge} up next to the yellow center, white side up.{extra}",
        "cross_turn": "Turn {u} so {edge} sits over {center}, then {side}2 takes it down into "
        "the cross.",
        "cross_there": "{Edge} already sits over {center}: {side}2 takes it down into the cross.",
        # --- The method: white corners ---
        "left_hand": "the left hand's {written}",
        "between": "between the {front} and {right} centers",
        "corner_turn": "Turn {u} so {corner} sits above its place, {place}. Then {written}, "
        "{repeat}, until it drops in white side down.",
        "corner_there": "{Corner} sits above its place, {place}. Then {written}, {repeat}, "
        "until it drops in white side down.",
        "corner_stuck": "{Corner} is in the bottom layer but in the wrong place or turned. One "
        "{moves} lifts it up to the top, where it can be put in.",
        # --- The method: middle layer ---
        "way_right": "right",
        "way_left": "left",
        "join_make": " {u} and the algorithm's first {first} make {made}.",
        "join_cancel": " {u} and the algorithm's first {first} cancel out.",
        "middle_turn": "Turn {u} so {edge} stands over {center}, matching it. Its other color, "
        "{other}, is to the {way}, so it goes down to the {way}: {written}.{joined}",
        "middle_there": "{Edge} stands over {center}, matching it. Its other color, {other}, is "
        "to the {way}, so it goes down to the {way}: {written}.{joined}",
        "middle_stuck": "{Edge} is in the middle layer but in the wrong place or flipped. "
        "Putting any top edge into its slot lifts it out: {written}.",
        # --- The method: the last layer ---
        "dot": "The top shows only the yellow center, a dot. {written} starts the cross.",
        "ell": "The top shows a yellow L. With the {color} side facing you, the L sits at the "
        "back and left, and {written} turns it into a line.",
        "line": "The top shows a yellow line. With the {color} side facing you it runs left to "
        "right, and {written} finishes the cross.",
        "edges_done": "Turn {u}: all four yellow edges then match their centers.",
        "edges_ready": "Turn {u} so that two yellow edges match their centers, ready for the swap.",
        "swap": "{written} swaps the yellow edges at the {front} and {left} sides and keeps the "
        "other two.",
        "placed": "{Corner} is already in its place, at the front right with the {color} side "
        "facing you, so it stays put while {written} cycles the other three.",
        "none_placed": "No yellow corner is in its place yet. {written} moves three of them, and "
        "one lands home.",
        "twist": "Repeat {moves} at the front-right corner until its yellow faces up: {times}. "
        "The bottom looks broken until every corner is done, then it comes back.",
        "next_corner": "Turn {u} to bring the next corner to the front right.",
        "line_up": "Every corner shows yellow. Turn {u} to line up the top layer, and the cube "
        "is solved.",
        # --- The coach ---
        "still_far": "Still more than {reach} moves from solved. Take moves back to return to "
        "where the coach can count.",
        "back_in_reach": "Back where the coach can count: {left} left.",
        "too_far": "{move} takes the cube more than {reach} moves from solved, beyond what the "
        "coach can count exactly. Undo is free.",
        "solved_fewest": "{move}. Solved in the fewest moves.",
        "best": "Best move. {left} left.",
        "or": " or ",
        "takeback": "{move} takes back {previous}. Undo does the same and costs nothing.",
        "detour": "That adds {added}: {left} left. {better} was better.",
        "also": " ({others} would do as well)",
        "shortest": "{move} is one of the shortest ways{also}: {left} left after it.",
        "solves": "{move} solves it.",
        "solved": "Solved.",
        "stage_done": "{finished} done{also}. Next, {upcoming}: {goal}",
        "also_finished": ", and the {stages} came out finished too",
        "and_the": " and the ",
        "stage_count": "{stage}: {done} of {total}.",
        "on_route": "On the route. {left} left.",
        "done": "Done.",
        "route_takeback": "{move} takes back {previous}. Undo does the same and keeps the count "
        "honest.",
        "off_route": "Off the coach's route (it had {expected}), so it plans again from here. "
        "Your own way counts too.",
        # --- The review ---
        "fewest_moves": "fewest moves",
        "coach_route": "the coach's route",
        "part_solved": "Solved",
        "rule_solved": "30 for reaching the goal",
        "part_economy": "Economy",
        "rule_economy": "40 × {name} ÷ your moves, at most 40 ({reference} ÷ {moves})",
        "part_focus": "Focus",
        "rule_focus": "20 × moves not taken straight back ÷ moves ({taken} taken back)",
        "part_own": "On your own",
        "rule_own": "10 ÷ (1 + hints + undos) ({hints}, {undos})",
        "not_solved": "Not solved yet. The review covers the moves so far.",
        "perfect": "A perfect solve: {moves}, the fewest possible.",
        "fewest": "Solved in the fewest moves, {count}, with {hints}.",
        "more_fewest": "Solved in {count} moves, {extra} more than the fewest ({reference}).",
        "fewer_route": "Solved in {count} moves, {extra} fewer than the coach's route "
        "({reference}).",
        "exact_route": "Solved in {count} moves, exactly the coach's route.",
        "more_route": "Solved in {count} moves, {extra} more than the coach's route ({reference}).",
        "first_detour": "The first detour was move {number}, {move}. It added {added}.",
        "left_route": "{moves} left the coach's route. That is fine: the method is one way, and "
        "the review compares the whole solve, not each move.",
        "reversals": "{moves} took back the move before. Undo does the same for free, and keeps "
        "the count honest.",
        "hints": "Hints are there to learn from. Next time, say the next move to yourself before "
        "you ask.",
        "next_longer": "Next step: a longer puzzle, or a free solve with the method.",
        "next_free": "Next step: try a free solve, where the coach stays quiet until you ask.",
        "mostly": "Most moves were on the coach's way. Aim for no detours next time.",
        # --- Games ---
        "puzzle": "Puzzle {number}: {name}",
        "puzzle_note": "Solve it in the fewest moves. The coach knows the exact number.",
        "daily": "Daily puzzle: {month} {day}",
        "daily_note": "{length} moves from solved. The same puzzle for everyone today.",
        "guided": "Guided solve",
        "guided_note": "The coach shows each step of the method as you go.",
        "free": "Free solve",
        "free_note": "Your own solve. The coach tracks the stages and helps when you ask.",
        "loop_step": "R U R' U', {n} of 6.",
        "loop_again": " Solved again.",
        # --- Errors a player can meet ---
        "closed": "This game is closed. Open it again from the menu.",
        "game_solved": "This game is solved. Start over to play it again.",
        "far_back": "The cube is more than {reach} moves from solved, beyond what the coach can "
        "count exactly. {back} takes back {last}.",
    },
    "he": {
        # --- Pieces and algorithms ---
        "edge": "צלע ה{colors}",
        "corner": "פינת ה{colors}",
        "center": "המרכז ה{color}",
        "as_played": "{played} ({moves} כשהצד ה{color} מולכם)",
        "from_there": "{moves} משם ({played} כפי שהקובייה עומדת)",
        # --- Stages ---
        "stage_daisy": "חיננית",
        "goal_daisy": "מעלים את ארבע הצלעות הלבנות סביב המרכז הצהוב, עם הלבן למעלה.",
        "stage_cross": "צלב לבן",
        "goal_cross": "מורידים כל צלע לבנה אל המרכז שלה.",
        "stage_corners": "פינות לבנות",
        "goal_corners": "מכניסים את ארבע הפינות הלבנות, כדי לסיים את השכבה הראשונה.",
        "stage_middle": "שכבה אמצעית",
        "goal_middle": "מכניסים את ארבע הצלעות האמצעיות, כדי לסיים את השכבה השנייה.",
        "stage_yellow-cross": "צלב צהוב",
        "goal_yellow-cross": "הופכים את הצלעות העליונות עד שהצהוב פונה למעלה בכל הארבע.",
        "stage_yellow-edges": "צלעות צהובות",
        "goal_yellow-edges": "מחליפים בין הצלעות העליונות עד שכל אחת תואמת את המרכז שלה.",
        "stage_corner-places": "מקומות הפינות",
        "goal_corner-places": "מזיזים את הפינות העליונות עד שכל אחת יושבת בין הצבעים שלה.",
        "stage_corner-turns": "סיבוב הפינות",
        "goal_corner-turns": "מסובבים כל פינה עליונה עד שהצהוב שלה פונה למעלה.",
        # --- The method: daisy and cross ---
        "keep_petals": "עלי הכותרת שכבר למעלה נשארים למעלה",
        "keep_homes": "הצלעות הלבנות שכבר בצלב נשארות שם",
        "keep_join": ", ו",
        "meanwhile": " בינתיים {kept}.",
        "daisy": "מעלים את {edge} ליד המרכז הצהוב, עם הלבן למעלה.{extra}",
        "cross_turn": "סובבו {u} כך ש{edge} תעמוד מעל {center}, ואז {side}2 מוריד אותה לצלב.",
        "cross_there": "{edge} כבר עומדת מעל {center}: {side}2 מוריד אותה לצלב.",
        # --- The method: white corners ---
        "left_hand": "{written} של יד שמאל",
        "between": "בין המרכז ה{front} למרכז ה{right}",
        "corner_turn": "סובבו {u} כך ש{corner} תעמוד מעל המקום שלה, {place}. ואז {written}, "
        "{repeat}, עד שהיא נכנסת עם הלבן למטה.",
        "corner_there": "{corner} עומדת מעל המקום שלה, {place}. ואז {written}, {repeat}, עד "
        "שהיא נכנסת עם הלבן למטה.",
        "corner_stuck": "{corner} נמצאת בשכבה התחתונה, אבל במקום הלא נכון או מסובבת. ביצוע אחד "
        "של {moves} מעלה אותה למעלה, שם אפשר להכניס אותה.",
        # --- The method: middle layer ---
        "way_right": "ימין",
        "way_left": "שמאל",
        "join_make": " {u} והמהלך הראשון של האלגוריתם, {first}, יוצרים יחד {made}.",
        "join_cancel": " {u} והמהלך הראשון של האלגוריתם, {first}, מבטלים זה את זה.",
        "middle_turn": "סובבו {u} כך ש{edge} תעמוד מעל {center}, תואמת לו. הצבע השני שלה, "
        "{other}, נמצא מ{way}, ולכן היא יורדת ל{way}: {written}.{joined}",
        "middle_there": "{edge} עומדת מעל {center}, תואמת לו. הצבע השני שלה, {other}, נמצא "
        "מ{way}, ולכן היא יורדת ל{way}: {written}.{joined}",
        "middle_stuck": "{edge} נמצאת בשכבה האמצעית, אבל במקום הלא נכון או הפוכה. הכנסה של "
        "צלע עליונה כלשהי לחריץ שלה מוציאה אותה: {written}.",
        # --- The method: the last layer ---
        "dot": "למעלה רואים רק את המרכז הצהוב, נקודה. {written} מתחיל את הצלב.",
        "ell": "למעלה רואים L צהוב. כשהצד ה{color} מולכם, ה־L נמצא מאחור ומשמאל, ו־{written} "
        "הופך אותו לקו.",
        "line": "למעלה רואים קו צהוב. כשהצד ה{color} מולכם הוא עובר משמאל לימין, ו־{written} "
        "משלים את הצלב.",
        "edges_done": "סובבו {u}, ואז כל ארבע הצלעות הצהובות יתאימו למרכזים שלהן.",
        "edges_ready": "סובבו {u} כך ששתי צלעות צהובות יתאימו למרכזים שלהן, מוכנות להחלפה.",
        "swap": "{written} מחליף בין הצלעות הצהובות שבצד ה{front} ובצד ה{left}, ומשאיר את "
        "השתיים האחרות.",
        "placed": "{corner} כבר במקומה, מקדימה מימין כשהצד ה{color} מולכם, ולכן היא נשארת "
        "במקום בזמן ש־{written} מסובב את שלוש האחרות.",
        "none_placed": "אף פינה צהובה עוד לא במקומה. {written} מזיז שלוש מהן, ואחת מגיעה הביתה.",
        "twist": "חזרו על {moves} בפינה הקדמית הימנית עד שהצהוב שלה פונה למעלה: {times}. "
        "התחתית נראית שבורה עד שכל הפינות מסתדרות, ואז היא חוזרת.",
        "next_corner": "סובבו {u} כדי להביא את הפינה הבאה לקדמית הימנית.",
        "line_up": "כל הפינות מראות צהוב. סובבו {u} כדי ליישר את השכבה העליונה, והקובייה פתורה.",
        # --- The coach ---
        "still_far": "עדיין יותר מ־{reach} מהלכים מפתרון. בטלו מהלכים כדי לחזור לטווח שבו "
        "המאמן יכול לספור.",
        "back_in_reach": "חזרתם לטווח שבו המאמן יכול לספור: נותרו {left}.",
        "too_far": "{move} מרחיק את הקובייה ליותר מ־{reach} מהלכים מפתרון, מעבר למה שהמאמן "
        "יכול לספור בדיוק. ביטול מהלך הוא בחינם.",
        "solved_fewest": "{move}. נפתר במספר המהלכים הקטן ביותר.",
        "best": "מהלך מיטבי. נותרו {left}.",
        "or": " או ",
        "takeback": "{move} מבטל את {previous}. ביטול מהלך עושה את אותו הדבר בלי עלות.",
        "detour": "זה מוסיף {added}: נותרו {left}. {better} היה עדיף.",
        "also": " (גם {others})",
        "shortest": "{move} הוא אחת הדרכים הקצרות ביותר{also}: נותרו אחריו {left}.",
        "solves": "{move} פותר.",
        "solved": "נפתר.",
        # Stage names in quotes, so a name such as צלב לבן reads as one name inside the sentence.
        "stage_done": "השלב „{finished}” הושלם{also}. הבא בתור, „{upcoming}”: {goal}",
        "also_finished": ", ואיתו גם „{stages}”",
        "and_the": "” ו„",
        "stage_count": "{stage}: {done} מתוך {total}.",
        "on_route": "על המסלול. נותרו {left}.",
        "done": "סיום.",
        "route_takeback": "{move} מבטל את {previous}. ביטול מהלך עושה את אותו הדבר ושומר על "
        "ספירה הוגנת.",
        "off_route": "יצאתם מהמסלול של המאמן (הוא תכנן {expected}), ולכן הוא מתכנן מחדש מכאן. "
        "גם הדרך שלכם נחשבת.",
        # --- The review ---
        "fewest_moves": "המינימום",
        "coach_route": "המסלול של המאמן",
        "part_solved": "פתרון",
        "rule_solved": "30 על הגעה ליעד",
        "part_economy": "חיסכון",
        "rule_economy": f"40 × {{name}} ÷ המהלכים שלכם, לכל היותר 40 "
        f"({LTR}{{reference}} ÷ {{moves}}{END})",
        "part_focus": "מיקוד",
        "rule_focus": "20 × מהלכים שלא בוטלו מיד ÷ מהלכים (בוטלו: {taken})",
        "part_own": "בכוחות עצמכם",
        "rule_own": "10 ÷ (1 + רמזים + ביטולים) ({hints}, {undos})",
        "not_solved": "עוד לא נפתר. הסיכום מתייחס למהלכים עד עכשיו.",
        "perfect": "פתרון מושלם: {moves}, המספר הקטן ביותר האפשרי.",
        "fewest": "נפתר במספר המהלכים הקטן ביותר, {count}, עם {hints}.",
        "more_fewest": "נפתר ב־{count} מהלכים, {extra} יותר מהמינימום ({reference}).",
        "fewer_route": "נפתר ב־{count} מהלכים, {extra} פחות מהמסלול של המאמן ({reference}).",
        "exact_route": "נפתר ב־{count} מהלכים, בדיוק כמו המסלול של המאמן.",
        "more_route": "נפתר ב־{count} מהלכים, {extra} יותר מהמסלול של המאמן ({reference}).",
        "first_detour": "העיקוף הראשון היה מהלך {number}, {move}. הוא הוסיף {added}.",
        "left_route": "{moves} יצאתם מהמסלול של המאמן. זה בסדר: השיטה היא דרך אחת, והסיכום "
        "משווה את הפתרון כולו, לא כל מהלך.",
        "reversals": "{moves} עשיתם מהלך שמבטל את המהלך הקודם. ביטול מהלך עושה את אותו הדבר בחינם, "
        "ושומר על ספירה הוגנת.",
        "hints": "הרמזים נועדו ללמוד מהם. בפעם הבאה, אמרו לעצמכם את המהלך הבא לפני שאתם שואלים.",
        "next_longer": "הצעד הבא: חידה ארוכה יותר, או פתרון חופשי עם השיטה.",
        "next_free": "הצעד הבא: נסו פתרון חופשי, שבו המאמן שותק עד שתשאלו.",
        "mostly": "רוב המהלכים היו בדרך של המאמן. בפעם הבאה, שאפו לאפס עיקופים.",
        # --- Games ---
        "puzzle": "חידה {number}: {name}",
        "puzzle_note": "פתרו אותה במספר המהלכים הקטן ביותר. המאמן יודע את המספר המדויק.",
        "daily": "החידה היומית: {day} ב{month}",
        "daily_note": "{length} מהלכים מפתרון. אותה חידה לכולם היום.",
        "guided": "פתרון מודרך",
        "guided_note": "המאמן מראה כל שלב של השיטה תוך כדי.",
        "free": "פתרון חופשי",
        "free_note": "פתרון משלכם. המאמן עוקב אחרי השלבים ועוזר כשתשאלו.",
        "loop_step": f"{LTR}R U R' U'{END}, {{n}} מתוך 6.",
        "loop_again": " הקובייה שוב פתורה.",
        # --- Errors a player can meet ---
        "closed": "המשחק הזה נסגר. פתחו אותו שוב מהתפריט.",
        "game_solved": "המשחק הזה פתור. התחילו מחדש כדי לשחק בו שוב.",
        "far_back": "הקובייה רחוקה יותר מ־{reach} מהלכים מפתרון, מעבר למה שהמאמן יכול לספור "
        "בדיוק. {back} מבטל את {last}.",
    },
}

# The puzzle set's names, in the order of puzzles.PUZZLES.
PUZZLE_NAMES: dict[Language, tuple[str, ...]] = {
    "en": (
        "Two turns",
        "Two sides",
        "Half turns",
        "Three corners",
        "Four turns",
        "Up and down",
        "Five turns",
        "Crossing paths",
        "The checkerboard",
        "Six turns",
        "Seven turns",
        "The long way back",
    ),
    "he": (
        "שני סיבובים",
        "שני צדדים",
        "חצאי סיבובים",
        "שלוש פינות",
        "ארבעה סיבובים",
        "למעלה ולמטה",
        "חמישה סיבובים",
        "דרכים מצטלבות",
        "לוח השחמט",
        "שישה סיבובים",
        "שבעה סיבובים",
        "הדרך הארוכה חזרה",
    ),
}


def say(lang: Language, key: str, **values: object) -> str:
    """A template in a language, filled in with its values."""
    return TEXT[lang][key].format(**values)


def counted(lang: Language, count: int, noun: str) -> str:
    """A count with its noun: "1 move" and "3 moves", or "מהלך אחד" and "3 מהלכים"."""
    one, other = NOUNS[lang][noun]
    # Hebrew has its own word for twice.
    if lang == "he" and count == 2 and noun in ("time", "times", "move_times"):
        return "פעמיים"
    return one if count == 1 else other.format(n=count)


def capital(text: str) -> str:
    """The text with its first letter in capitals, for a sentence that starts with a name."""
    return text[:1].upper() + text[1:]

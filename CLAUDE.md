# Labubu’s Den: notes for Claude

Labubu’s Den (first called EFM3 MCQ Bank) is a practice site for past EFM3 exam questions (third-year medicine, semester 5, 2025–2026), built for Abi and her class.
One static page: all questions, notes and code are inlined into `index.html`; figures live in `img/`, recorded sounds in `snd/`.

## Where it lives

- The repo is `felixvanastrea/Labubus-Den` (renamed from EFM3-MCQ-BANK; the old name redirects).
- **GitHub Pages** serves the repo root of `main`: https://felixvanastrea.github.io/Labubus-Den/
  Pushing to `main` redeploys it in about a minute. There is no CI; the built `index.html` is committed.
- **claude.ai artifact** (older share link, keep in sync when asked): https://claude.ai/artifact/HZk3c1yCNdBwmNS8aS6KKr
  Publish `src/out/artifact.html` to it with the Artifact tool, passing that URL (read it first if this conversation hasn't).
  The artifact version must not have its own `<html>/<head>/<body>`, which is why the build writes two files.

## Updating the site

1. Edit the sources in `src/`, never `index.html` (it's generated):
   - `template.html`: markup and all JavaScript (rendering, quiz logic, search, opening animation)
   - `css/base.css` (tokens, transitions, keyframes) and `css/gothic.css` (the look)
   - `bank.json`: questions, answers, notes; `repeats.json`: repeated-question clusters
   - `concepts.py`: topic dictionary and tagger for search; `search_extra.py`: extra search-only aliases
   - `corrections.json`: doc mistakes Abi confirmed; `feedback.json`: the Google Form behind the feedback buttons
   - `checked.json`: answers checked against the lectures, with the evidence per option (see below)
   - `explanations.json`: why each proposition is right or wrong, from Abi's lecture summaries
   - `lectures.json`: each module's lectures in course order and which questions belong to each (see Lectures)
   - `constellations.py`: finds copies of a question with the same propositions (used by the quest)
2. `python3 src/build.py` writes `index.html` (full page with meta tags, icon, link preview) and `src/out/artifact.html`.
3. Check it in a browser (see Tests), then commit sources and `index.html` together and push to `main`.

## Design rules (from Abi's feedback)

- One dark "constellation gothic" look: charcoal paper, bone ink, grain, stars. No light mode.
- Type: Instrument Serif italic for display, EB Garamond for anything read, IBM Plex Mono only for small data labels.
- No all-caps text anywhere except the pixel title "LABUBU’S DEN". She found caps hard to read.
- The Labubu head (`src/labubu.svg`, Abi's artwork) is the logo: bone face, charcoal lines. The build makes
  `favicon.svg` from it and a `<symbol id="labubu">` for the top bar. `favicon-32.png` and `icon-180.png` were
  rendered once from `favicon.svg` (redo them if the art changes); `og.jpg` is the hero at 1400×735 scaled to 1200×630.
- Motion should feel smooth (view transitions between screens, spring easing). Always respect `prefers-reduced-motion`.
  Safari and every iPhone/iPad browser (WebKit, `NO_VT`) get the CSS fallback instead of view transitions, and elsewhere a
  transition is skipped after `VT_MAX` (1.2 s) or when the next one starts: an iPad user's Next "did nothing" when pressed
  (30 October 2026, couldn't be reproduced here; a stuck transition keeps its snapshot on screen). Buttons and options have
  `touch-action: manipulation` so quick taps aren't taken for a double-tap zoom.
  1 November 2026, the classmate's video (iPad with a trackpad, Water lilies theme): Check answer clicked, nothing; after a
  reload one more click jumped to the next question without the verdict, so the check was saved but its screen never
  came. Not reproducible in Chromium. Since then Check and Next run through `safely`: an error saves and redraws plainly
  (`paint`), and Next on a checked question with no `#verdict` on screen shows the verdict instead of skipping it. Every
  script error goes to PostHog as `page_error` (message, stack top, view, `safari`, `touch`; 5 a visit, `oops`): look
  there to find the real cause.
  5 November 2026, the same friend's iPad: Next pressed many times, nothing. Still not reproducible here, so Next can't
  die now: a short still tap on Next/Check/Previous (`primary`, `prev`, `exam-next`, `exam-prev`) that brings no click within
  450 ms presses the button itself (`tap without click` goes to PostHog); a crash in `safely` shows its message in a toast
  ("Something broke: …. Screenshot this for the Labubu."), and if the plain redraw crashes too, `rescue()` reloads onto the
  same spot (everything is saved; once a minute at most, `efm3-rescue`). `window.__breakPaint` = N makes `paint` throw N
  times (tests). Test: ipad_next.js.
- Opening animation (`intro` in `template.html`): the camera looks up at the sky, where the years hang as constellations
  (`YEARS`: EFM3 open; EFM2 and EFM4 "in progress", unlit and locked). Picking EFM3 zooms into it: its semesters are
  two of its stars (S5 open, S6 in progress). The picked star becomes the shooting star: the camera follows it down
  and it lands on the title as it resolves from pixels. To open a year or semester later, set `open: true` (and give
  a year its `sems`). While picking, only Escape, a real scroll or swipe, or "Skip the intro" skip it; once the star
  falls, any tap or key. Home page only; the footer has an on/off switch and "replay". It skips itself in automated
  browsers unless the URL ends in `#intro`. If the picker fails to build, the classic star falls from the corner.
  Since 27 October 2026 the picker is parked (Abi: start straight with the falling star): `PICKER()` is false, so the
  star falls from the corner of the sky at once (`fall`, with the theme's sounds and the skip hint) and the themes' moons
  and paintings play as before. Its code stays; `window.__introPick` or a URL ending in `#pick#intro` brings it back
  (intro_pick.js, intro_controls.js, intro_frames.js and looks.js use that; intro_star.js tests the plain opening).
  26 November 2026 (Abi: "bring back that animation that gives the choice for the semester and year, but when you pick it
  once it remembers and always brings you there"): the picker is back until a semester has been picked once (`den-picked`,
  also set by the top bar's semester menu); after that the page opens on the plain falling star, and the main address
  already sends you on to `den-sem`. Years: EFM1, EFM2, EFM3 and EFM4, built from `SEM.all` (a semester's star is open
  once its page is live, a year once one of its semesters is; EFM4 and the even semesters are "in progress"). Its `data-sem`
  is the semester id (`efm3-s5`). Picking another semester than the page's goes to its page (`location.assign`), where its
  own star falls. "replay" in the footer shows the picker again (`intro.choose()`), to change semester. Automated browsers
  never get it unless asked (`navigator.webdriver`). Four years in a row; two by two on phones.
- Partly right is orange, not red (Abi, 6 December 2026): a checked practice answer that isn't fully right but ticked at
  least one right option gets `.verdict.wrong.part` and its strip square `.cell.wrong.part` (`partly` in `template.html`),
  coloured `--part` (orange; a darker orange on the light looks and parchment). It still counts as wrong everywhere else.
- Try again after a wrong or partly right answer is a filled button in the verdict's colour with a redo icon, full width on
  phones (`.btn.again`, Abi, 25 December 2026); after a right answer it stays the quiet text button. Test: again.js.
- The buttons under a question (`.actions`, sticky; Abi, 31 December 2026: the black gradient behind them "sticks like a sore thumb"): nothing
  behind them at rest; while the page scrolls under them, a solid framed bar (`.stuck`, set by `dock()`, an IntersectionObserver). Test: dock.js.
- Credits (Abi, 28 December 2026): the last line of the footer thanks the Linas for their contribution (`.foot-thanks`, S5 only).
- A theme switcher (gothic + the original "classic" answer-sheet look) was started and parked at Abi's request.
  The work is in `src/wip_themes/` if she asks for it again.

## Mistakes in the docs: flag, show, wait for Abi

- Never quietly work around a mistake in the source docs (a typo that changes the topic, a wrong answer key,
  two docs disagreeing on the same question, a missing option...), not even through tags or `OVERRIDES`.
  Flag it to Abi: show her the question as the doc has it, what looks wrong and why, and what you'd change.
  Change nothing until she confirms.
- Once she confirms, add the fix to `src/corrections.json`: the short id, the field (`stem`, `option A`–`E`
  or `answer` as letters), the doc's text in `from` (the build checks it still matches), the fix in `to`,
  the date she confirmed, and `why` (for the record). `also` sets other fields, e.g. a Claude-suggested answer
  replaced by the docs' answer becomes `key: proposed` with `twinOf` and no Claude note.
- Nothing about a fix is shown on the question: Abi doesn't want classmates to see notes. Instead the update
  log gets a short "Corrected questions" entry (`kind: "Corrections"`). Saved answers are regraded against
  the current key when the page loads, so old results follow a corrected key.
- Reports from classmates arrive through the feedback form (below). Since 18 December 2026 (Abi: "push always when you
  think that's the correct answer and when those questions are usually more answer than one"): check the question against
  the slides and copies; if the report is right, fix it (corrections.json, explanation, update log) and push without
  asking; if not, keep the key and say why. Doc mistakes found by Claude still wait for Abi.

## Answers checked against the lectures

- `src/checked.json` (October 2026): 131 student-proposed or Claude-suggested keys that looked
  wrong or doubtful, checked option by option against the S5 lecture slides, official keys on copies of the same
  question, and textbook medicine. Per question: `key` (the confirmed key), `label`, and per option `status`
  (tick / no / unsure), `basis` and `why`. Unsure options were left as the key had them. Questions already
  corrected in `corrections.json`, and the other copies of two of those fixes, keep no label.
- It also holds S239–S245: seven professor's dermatology questions that were missing from the bank (in the
  "Uncorrected All MCQs" doc with no answers marked; two translated from its French list). They went into
  `bank.json` as `key: "claude"` with a reason note, answered by the same lecture check; the four fully confirmed
  ones get the label, the three with an unsure option stay Claude-suggested.
- The answer changes it led to are ordinary fixes in `corrections.json`. Abi confirmed all of them, the 9 the slides don't
  settle included, on 7 October 2026 (a classmate's patch, reviewed against her decks), with R225 aligned to R17. The build gives a question the "Checked against lecture" label (`key: "checked"`) when
  `label` is true and its key still equals `key`; otherwise it prints why and leaves the label off. Checked
  Claude-suggested answers lose Claude's reasoning note. Nothing else from the file is shown.

## Feedback

- Every question has a "Report a mistake" link at the foot of its card; the homepage (under "About this bank"),
  the footer and the update log have "Ask the Labubu". They open Abi's Google Form ("Ask the Labubu") in a new tab,
  with "What is it about?" ticked and, for a mistake, the question filled in (short id, exam set and number,
  case, stem, options, the answer shown). The question is also copied to the clipboard.
- `src/feedback.json` holds the form's pre-filled link (made with "A mistake in a question" ticked and "x" in
  "The question"); the build reads the form address and field ids from it. If Abi edits the form's questions
  or option names, ask her for a new pre-filled link. With no link, the buttons are hidden.
- Responses reach Abi by email and in a linked Google Sheet; Claude can't see them unless she shares them.

## Explanations from the lectures

- Abi sends the summary of a lecture (PDF) as she studies. For every question on that lecture's topics, write
  one short line per proposition saying why it's right or wrong, in `src/explanations.json`: add the lecture
  under `lectures`, then one entry per question (short id, `lecture`, one line per option letter). Ground the
  lines in her summary; keep them short and plain, no capitals for emphasis.
- One entry covers the question's constellation and word-for-word copies: the build copies it over, matching
  options by wording. Write entries for the quest's leads and for every question that isn't in a constellation.
- If the lecture contradicts an answer key, don't explain it: flag it to Abi first (rule above). That's how
  the lobar pneumonia management question was caught (her CAP lecture includes physio and smoking cessation).
- On the site the lines show under "Notes & explanations" once a question is checked, labelled with the lecture.
- Never restate the option (Abi, 31 December 2026: "I need to know why it's correct, not the same sentence repeated"): each line gives the
  reason, the mechanism or what the wrong option really belongs to, in one or two plain sentences. 2,572 of the 5,591 S5 lines were rewritten that day,
  mostly from standard teaching, keys unchanged. About 730 short lines (under 48 characters) were left: most give a reason, some are thin.
- 11 October 2026: the digestive surgery quest's 100 questions, written from the seven decks in Abi's Drive (Pr Bouziane,
  Pr Benammi), all 100 since 13 October (D150 corrected to AC by Abi; D168 kept at C: the slides drain a collected abscess).

## Constellations

- `constellations.py` groups the copies of a repeated question (same `repeats.json` cluster) whose stems agree
  and whose propositions pair up one to one: any order, typos, "ATB"/"antibiotic", "insidious"/"progressive"
  onset, hyphens... but never a meaning word (not, acute/chronic, left/right, a number). Keys must agree;
  a disagreement is printed by the build as a conflict to show Abi.
- The quest uses them (Abi's choice), and so does a module's lecture list, so its counts match the quest's: a
  constellation counts once, as its lead (keyed, a set with `added` never leads, official first, then midterms, mocks, finals...), and word-for-word
  copies are left out (`lectureQs`). The lead's card has a "Constellation · N stars" chip; hovering (or tapping) it
  says where the copies come from and offers "Do all N stars", a session of every copy; Back returns to the quest
  or the lecture. Answering the lead counts only for the lead. Modules, exam sets and Most repeated still show every copy.

## Sounds and haptics

- `sfx` in `template.html`. Abi wanted the whole Den tactile, "like a Vox video": paper, cards, a creamy keyboard.
  Two kinds of sound:
  - Synthesized in the browser, sample by sample, from a recipe: the keys (`key0`–`key3`, four slightly different
    keys picked at random, `VOICES`; picking an option, typing in the search, `space` for the space bar), their
    releases (`keyup0/1`: unpicking, deleting), the pencil (`cross`: crossing out), the old `nav` detent, and the
    chimes: `right` (two celesta notes, pitched up with the streak; every 5th adds `sparkle`), `wrong` / `partial`
    (soft knocks), `seal`, `sparkle`, `finish`, and the themes' own (`THEME_SOUND`). An option's note only nudges
    a key's pitch now (`1 + (rate - 1) * 0.08`).
  - Recorded, CC0, in `snd/*.mp3` (`SAMPLES`, 28 takes, 96 kB; `snd/CREDITS.md` says where each comes from): `nav`
    (next question: a card slid), `flip` (a new screen: a page turned; `render` plays it, or `back`, a soft swish,
    unless another sound just played, `sfx.since()`), `sheet` / `shut` (a sheet, letter or picture opens / closes),
    `mark` / `unmark`, `crumple` (Try again, retry mistakes), `erase` (Reset), `stack` (an exam handed in),
    `toggle` (every switch). Fetched once the page has settled if sound is on and decoded in an offline context, so
    no tap is needed; a take never plays twice in a row; until they're in, `STANDIN` borrows a key or stays quiet.
  - `src/pipeline/sounds.py` makes them from github.com/lavenderdotpet/CC0-Public-Domain-Sounds (Kenney, Ben Burnes,
    100 CC0 SFX; clone it and pass its folder): cut at the onset, faded, every take brought to the same loudness as
    heard (A-weighted, loudest 30 ms), MP3 64k mono. Only CC0 sources; the freesound and kenney.nl sites are blocked here.
- Levels in `LEVEL` (balanced A-weighted, October 2026, against the old tick Abi found right: keys and the paper
  sounds about level with it, page turns, marks and switches 2 to 4 dB under, the chimes louder), a little room
  reverb in `WET`, small random pitch and level changes in `JITTER`, haptic patterns in `BUZZ`.
- On by default (Abi wants it satisfying); quiet; iPhones follow the silent switch (`navigator.audioSession`
  'ambient'). The audio context only starts on a tap. Switches: the speaker in the quiz bar and "Sounds" in the
  footer (`efm3-mcq-sound`); "Vibration" in the footer on touch phones (`efm3-mcq-haptics`). Haptics: Android
  `navigator.vibrate`, iOS the native switch trick (flipping an `<input type=checkbox switch>` plays the system tick).
- Claude can't listen: when changing a sound, check its loudness (A-weighted) and spectrum offline (render the recipe
  in Node, decode the MP3s with ffmpeg) against the others, and ask Abi how it sounds on her phone. `play` tags each
  source with its name (`src.sfx`), which sound.js reads.

## Quests

- The current quest is set in `src/quests.json`: a title, the module, the exam date (`due`), the goal (% right),
  and topics. Each topic lists concept ids from `concepts.py` (plus optional `add` / `drop` lists of short ids
  like `"R83"`). The build gathers every question in that module tagged with those concepts, keeps one question
  per constellation, puts the most repeated first, and prints the counts per topic: check them before shipping.
  A topic can instead name a lecture (`"lecture": "D-appendicitis"`, a `lectures.json` topic id) and take exactly that
  lecture's questions, so the quest and the module's lecture list always agree (lectures.js checks it).
- Two quests at once since 30 October 2026: `current` can be a list; the build makes each (`bank.quests`, by due date).
  The homepage shows a card for every quest whose due date hasn't passed (`questsLive`; else the last one, ended), the
  nearest first (Abi wanted the GI one on the homepage too, not only after the redo). `QUEST` is a `let`: the nearest on
  the homepage and in the hero, a card's own while its buttons run (`data-quest` on the card, `useQuest` in the click
  handler; the second card's ids get `-1`), the session's (`S.session.qid`) or the quest exam's scope while practising
  (`questFor`, at the top of `render`). Seals per card (`data-sq`), reset per quest (scope `quest:<id>`). Now: the
  dermatology redo (Monday 2 November, the same five lectures, Abi's choice; it now also takes the on-topic questions of
  the 28 October midterm, added before the new due date), then the gastroenterology midterm (`gi-midterm-2026`, Thursday
  5 November): GERD, achalasia, gastritis, gastroduodenal ulcers, chronic pancreatitis (`D.pancreas`, minus D177
  cholangitis and D184 malabsorption), IBD, hepatitis A, C and E (`D.hepatitis` + `D.hav`/`D.hcv`/`D.hev`, no hepatitis B
  questions), 72 questions, all with explanations (30 October 2026, from Pr Khannoussi's and Pr Bahlaoui's decks in
  Abi's Drive, lectures `gi-*`; no key contradicted the slides). The dermatology spotlight was cut to 29 October for the redo. The dermatology quest came off on 2 November after the retake (Abi): `end` set, `current` = the GI quest only.
- 7 November 2026: the GI quest is over and the gastroenterology spotlight came down (`until` 2026-11-06, Abi). Now: the
  cardiology midterm (`cardio-midterm-2026`, Wednesday 11 November), Pr Nazzi's lectures from Abi's list: ARF, mitral
  stenosis, mitral regurgitation, aortic stenosis, aortic regurgitation, infective endocarditis, acute pericarditis (the
  `C-pericarditis` topic, which also holds the tamponade questions), hypertension; 147 questions. Tricuspid regurgitation and
  stenosis is on her list but no past question asks about it.
  Explanations for 143 of the 147 (7 November 2026, from Pr Nazzi's 2025–2026 decks in Abi's Drive, lectures `card-*`;
  the acute pericarditis deck reads empty, so its 9 are from standard teaching). Four left unexplained and flagged to Abi:
  C145 (decompensated chronic MR: "increased LV systolic volume" not keyed), C117 (the AS slides list systemic embolism as
  a complication, the key doesn't), C207 and C261 (disagree on RV dysfunction as an AS complication). 11 November 2026, after
  the midterm, Abi: right ventricle is correct, so C207 is ABD (`corrections.json`) and both now have explanations; C117 (and
  its copy C142) to BCD on 28 December 2026, a classmate's report: section 14 of the 2026-2027 deck lists "Systemic cardiac embolism". C145 still waits.
- Before: the dermatology midterm (`derm-midterm-2026`, Wednesday 28 October 2026), the five lectures Abi named
  on 22 October: acne, common bacterial infections, cutaneous tuberculosis, eczema, urticaria (96 questions). Leprosy shares
  the tuberculosis lecture topic (only 2 past questions) but isn't on it, so that topic takes `S.tb` by concept instead of
  the lecture (S110, a leishmaniasis case tagged tuberculosis too, dropped; S25, gummas, kept). Explanations for all 96
  (27 October 2026, from Pr Kelati's five decks in Abi's Drive, lectures `derm-*`), after two keys Abi confirmed the same
  night: S116 to ABCD (the TB slides: the anogenital chancre can be sexual), S242 to BDE (isotretinoin with tetracyclines). Its arrival ended the communication spotlight early (`until` set to 21 October).
  Before it: the communication midterm (`comm-midterm-2026`, Wednesday 21 October 2026): both lectures of the
  module, Pr Fourtassi's foundations (part 1) and clinical communication (part 2), 75 questions since the 2025–2026 final
  came in (17 October). Before it:
  the digestive surgery midterm (`dig-surg-midterm-2026`, Wednesday 14 October 2026), Abi's seven
  lectures: appendicitis, peritonitis, groin hernias, hydatid cyst of the liver, caustic ingestion, stomach cancer,
  esophageal cancer (100 questions; gallstones, the same professor's, isn't on it). The respiratory quest before it
  ended on 7 October.
- On the site it's a card on the homepage (countdown, progress, its topics, two wax seals) and the hero's
  main button until it's done. Done = every question answered and goal% right, retries count.
  "Clean run" = goal% right on the first try (first results are kept in `S.first`).
- `end` (a date) takes the quest off the homepage from that day; its data stays for past marks and seals. A set typed
  up on or after the quest's due date (`added` on the source) is never part of it.
- `spotlight` in `quests.json` (`set`, `module`, `title`, `from`, `until`, inclusive) puts a just-added exam set on the
  homepage in the quest's place, with a hero button: Practise it, or Exam mode. Without `spotlight`, nothing shows.
  The 2026–2027 respiratory midterm had it from 7 October 2026; Abi took it down on 9 October.
  The digestive surgery midterm 2026–2027 had it on 14 October 2026 (Abi: "for just a day"; the communication quest took its place on the 15th), and the digestive
  surgery quest got `end: 2026-10-14` so it left the homepage the day of its exam.
  The communication midterm 2026–2027 has it from 21 October 2026 (Abi: on the front page instead of the quest), until 27
  October unless she says otherwise, and the communication quest got `end: 2026-10-21`.
  The dermatology midterm 2026–2027 has it from 28 October 2026 (Abi: "put it in the main page"), until 3 November unless
  she says otherwise, and the dermatology quest got `end: 2026-10-28`.
  The gastroenterology midterm 2026–2027 has it from 5 November 2026 (Abi: "put the midterm in the homepage", and "remove
  the quest"), until 11 November unless she says otherwise, and the GI quest got `end: 2026-11-05`.
  The cardiology midterm 2026–2027 has it from 11 November 2026 (Abi: "add today's midterm on the homepage", and remove the
  quest and the must-know card), until 17 November unless she says otherwise, and the cardiology quest got `end: 2026-11-11`
  (its must-know card and cheat sheet go with it: `publicMusts` reads `end`). Abi took it down on 12 November (`until` 2026-11-11).
- After the due date the card shows "Quest ended" and the hero goes back to normal. For the next exam,
  ask Abi for the topics and date, add a quest to `quests.json` and point `current` at it.

## The finals (Abi, 12 December 2026)

- First-session finals of every semester, from the school's schedule (one row per year: EFM1 9 AM, EFM2 11 AM, EFM3 1 PM):
  `finals` in each semester's `quests.json` (`title`, `session`, `exams`: [{`m` module id, `d` day}]); the build checks the
  modules and sorts by day (`bank.finals`). S5: digestive 4 Jan 2027, dermatology 6, respiratory 8, cardiovascular 12,
  endocrinology 15, communication & AI 18. S1: anatomy I 4, biostatistics 6, biophysics 8, chemistry 12, biology 15,
  learning methods 18. S3: anatomy III 4, vital functions 6, physiology 8, semiology 12, clinical biochemistry 15, art &
  history 18.
- Homepage (`finalsHTML`, `recentHTML`, after the spotlight, until the last exam day; `finOn`): the module worked on last
  (`finRecent`: the latest checked answer's time in `S.stamps`, else the session's module; before any, "Start here" with
  the first exam's) with its progress and three buttons: Continue (`finContinue`: the lecture of the last answer if it has
  questions left, else the next one in course order; all done, redo the wrong; then practise it again), Most asked, Mock
  final (module exam mode); then the finals card: every module in exam order with its day, progress and % done, the days
  to the next exam, "Open the map". A module whose day has passed is dimmed, "Sat". The hero's button continues the recent
  module (`finCtaHTML`). Ended quest cards are hidden while the finals are on. No daily plan (Abi didn't want it).
- Progress counts each question once, as its lead (`lecLeads`, like the quest and lecture lists), and a copy answered
  anywhere counts for its lead (`grp`, `grpRes`: the copy checked last). No "solid" level (Abi): not started / started / done.
- "Also in" and "Asked N times" on a card and in search (Abi, 31 December 2026: a 2020-2021 miliary TB question said "Mock 2026-2027" while the mock's had
  other options; "never do that again", classmates thought it was in the mock): only exams that had the same question, the same stem and the same options or
  like them, one apart at most (`same` on the question, `constellations.same_question`; `sameSets`, `askedBadge`). The rest of a `repeats.json` cluster is the
  same topic asked another way: never name an exam from it on a card. Clusters still rank Most asked and Most repeated ("In N exam sets"). Test: alsoin.js.
- The map (`S.view = 'finals'`, `renderFinals`, only from the button): each module a plate, each lecture a tag (`.fin-tag`
  todo dashed, part gold filled to its %, done green with a star (Abi, 25 December 2026), none dotted for lectures without answers). A tag practises the
  lecture (`startLecture(id, 'finals')`; Back returns to the map); a module's name opens it.
- Most asked (`mostAsked`, `practiseMostAsked`): every question asked in two or more exam sets (`repeats` `s` >= 2), one
  version each, the most asked first. On the recent card and on every module page, where it replaced "Repeated only".
  The module page's eyebrow names the final's day. Guests get all of it. Test: finals.js.

- Finals focus (Abi, 13 December 2026, from a report of what a classmate needs): until the last exam (`focusOn`: `finOn()`,
  and automated browsers only with `window.__focusTest`, which finals.js sets) the homepage goes hero, the recent card, the
  finals card, quests, search, modules, Most repeated, legend; About, the class sky and the themes sit behind "More: about,
  class sky, themes" at the foot (`efm3-more`, this device; open = the old sections there, `fin-focus` off), and the message
  fireflies, their button and the who's-here lights are hidden while it's closed (`body.fin-focus`). The top bar's question
  count becomes the countdown with no module named (`finCountText`: "Finals in N d", "Next final in N d", "Final
  tomorrow", "Final today"; it still opens the update log); `barHTML` shows it on the right of bars that have nothing
  else there (module page, map). The recent card: Continue (full width, the lecture name cut with an ellipsis), Most asked,
  Mistakes N (`practiseMistakes`, `finWrong`; disabled at 0), Mock final, Open the module, in a 2-column grid; "Your
  weakest:" (`weakest`, `weakHTML`: lectures with 3+ answered and under 100%, lowest first, three; a tap practises it,
  `data-weak-lec`) on it and on the module page, which also gets a Mistakes button. On an exam's day the card is that
  module's ("Exam today", `finToday`), Most asked first. A module fully done shows a wax seal on its finals row (`FIN_SEAL`).
  The evening before a final (from 5 pm, once per exam on the device, `efm3-eve-<module>-<day>`) the Labubu's bubble says
  "Tomorrow: <module>. N mistakes left." with Redo them / Got it (`eveSay`, `.lb-eve`; it waits for the intro, a sheet or an
  exam; automated browsers only with `window.__eveTest`).
  Question screen: "Also in" is one line when there are 2+ other exams ("Also in N exams", a `details` that opens the list);
  on phones (≤480 px) Mark is icon only and Check answer takes the rest of the bar. Christmas: stems, options, cases and
  explanations in EB Garamond (the typewriter stays for titles and buttons); the moon and its sky fade from full in the
  hero to 12% once you scroll into the cards, and stay faint off the homepage (`xmScroll`, `--xm-top`).
- 13 December 2026: this year's midterm questions that repeat an older one (49, from the repeat analysis that day) are in
  `repeats.json` clusters now (23 joined an old cluster, 17 new clusters, 9 were already in), so Most asked, constellations
  and the finals progress count them; the lecture counts dropped by the merged copies. S32/S250 was a key conflict until 29 December (S32 to BD).

- New professors this year (Abi, 19 December 2026: past questions shouldn't count as likely repeats when the teacher
  changed): `newProf` in `lectures.json` lists the lectures a new professor teaches in 2026-2027 (Pr Hristov: every diabetes
  topic, obesity, gout; Pr Taiymi: achalasia, gastritis, GI bleeding, digestive TB, and malabsorption only, `c`). The build
  gives their past-year questions `np` (the professor; 98) unless this year's exams (`added` sets) asked the same cluster
  again; the card shows "New professor this year (…): less likely to come back." (`npNote`, under "Also in", everyone) and
  `mostAsked` leaves those clusters out (endo 30 to 21, digestive 51 to 45). Abi didn't know of other changes: add a topic
  there if one comes up.
  20 December 2026, from the professors' lecture list Abi sent ("To do list", every 2026-2027 lecture by professor): Pr Hristov
  also teaches hirsutism, hypogonadism and gynecomastia (`E-gonads`), Pr Taiymi hepatitis E (`D-hep-e`) and
  proctology (`D-procto`, `c` D.anal); `any: true` flags a question carrying any of the listed concepts (113 tagged). New
  lecture rows with no deck yet: Viral hepatitis B (Pr Khannoussi), Viral hepatitis E (Pr Taiymi), Treatment of heart failure
  (Pr Nazzi), Chronic coronary syndrome (Pr Benouna, `C-ccs`). Dr Marchegiani on the site is the list's "Giovani". Not in the
  2026-2027 folder (old deck kept where there is one): lung cancer; Bouziane's peritonitis, hernias, hydatid cyst, stomach and
  esophageal cancer; pancreatic cancer and PDAC; hepatitis B (only a Lancet review), hepatitis E, proctology; pulmonary
  embolism, restrictive and hypertrophic cardiomyopathy, heart failure and its treatment, cardiac tamponade (Pr Nazzi);
  chronic coronary syndrome; leprosy; hypogonadism and gynecomastia as their own deck. The list's four "X" under Pr Benyoussef
  and "Primary lesions X" have no name; the site keeps his surgery lectures and Elementary lesions (old extras stay).
  Same evening Abi uploaded: leprosy 2026, hypogonadism and gynecomastia 2026 (Pr Hristov, `E-gonads`), cor pulmonale 2026,
  cardiac tamponade (a short summary, no year), chronic coronary syndrome (Pr Benouna, but 2025-2026), Dr Marchegiani's PDAC
  (October 2026) and cystic tumours, lung cancer (a 72 MB .pptx, unreadable here). Still missing: Pr Bouziane's five, hepatitis
  B and E, proctology, Pr Nazzi's PE, restrictive and hypertrophic cardiomyopathy, heart failure and its treatment; still 2025:
  TB disease, acute limb ischemia, AAA, DVT, atherosclerosis, chronic coronary syndrome.
  21 December 2026: Pr Benyoussef's 2026 cardiopulmonary bypass, CABG, heart valve surgery and thoracic aorta surgery (the
  list's four X) and the cardiac tamponade deck AY 26-27 came in and are linked. Abi: the school put up nothing else, so the
  rest stays on last year's decks.

- Not on the final (Abi, 23 December 2026: "you don't remove them from the website completely, you just flag them as not in the
  finals, and you remove them from the homepage thing"): `offFinal` in `lectures.json`, by lecture topic (`c` = only the
  questions with those concepts, `n` = that part's name). The build puts `off` on the questions and on a lecture that is all
  off, `offn` on one partly off. Until the last exam (`finOn`): `offQ`, `offLec`, `finLeads` keep them out of the finals
  progress, Continue, Most asked, Mistakes, weakest and the module mock; the module page lists those lectures last with "Not on
  the final", the map strikes them through, the card says so. Off now: GI bleeding (`D-gibleed`; a classmate said "probably",
  waiting for confirmation; the ulcers lecture, which covers bleeding ulcers, stays on; the bleeding ulcer questions D263, D81, D117 and D9 moved to it on 31 December, Abi: "they are part of ulcers"; D174, lower bleeding, and D230, upper GI bleeding in general, stay here). Leprosy came back on 30 December (Abi: "it is in the final"; Pr Chiheb's email had dropped it, and also drops
  scleroderma, Raynaud, dermatomyositis, Behçet, bullous diseases and elementary lesions, none with questions of their own);
  nothing in endocrinology: a classmate's message dropped the parathyroids, hyperuricemia and dyslipidemias, but Abi put the
  parathyroids and gout back on 24 December (no professor named). Pr Bouziane: nothing cut in
  digestive surgery. Cardiology (arrhythmias, cardiomyopathies, congenital heart disease: 29 questions) waits for Abi: the
  message has no sender or date and says "partiels". To undo one, delete its line. Test: offfinal.js.
- Not to focus on (Abi, 31 December 2026: acne): `lowFocus` in `lectures.json`, a list of lecture topics. Only a label ("Not to focus on") on the
  lecture's row, its map tag and its question cards until the last exam; it still counts in progress, Most asked, Continue and the mocks. Test: lowfocus.js.

## How many questions each part gets in the finals (Abi's Word table, 28 December 2026: "remember this")

- 50 questions per module. The table has no title; read as the January 2027 finals (last year's were 50 too).
  Digestive: GI pathology 25, digestive surgery 25. Cardiovascular: cardiology 35, cardiovascular surgery 15. Respiratory:
  pulmonology 40, thoracic surgery 10. Dermatology: 50. Endocrinology: 25 + 25 (both rows just say "Endocrinology"; maybe one per
  professor, Pr El Aziz and Pr Hristov, not confirmed). Communication: interpersonal 25, AI and digital health 25. Clinical
  internship: none. Use it to weigh study advice; the site's mock finals draw at random and don't follow it (not asked for yet).

## Recent mocks (Abi, 28 December 2026)

- A small strip at the top of the homepage (`mocksHTML`, before the spotlight and the recent card, until the last exam; S5 only): one
  tile per finals module in exam order, open (tap = practise, hourglass = exam mode; shows the best mark or progress) or locked
  ("Not in yet"). `mocks.sets` in `quests.json` maps module id to set id: add the module's line there when its mock comes in.
  Tokens outside a `.plate` are the page's, so check a new tile style in Frutiger aero (white ink). Test: mocks.js.
- Digestive mock 2026-2027 (D274-D298, set `s5-2627-digestive-system-disease-mock-digestive-system-disease-2026-2027`, `added`
  2026-12-28, the day it was sat): 25 questions from the page Abi pasted (her name left out), no answers marked, `key: "official"` as
  every 2026-2027 exam, answered from this year's decks (Bouziane's older ones; hepatitis B from standard teaching), explained,
  placed by `lectures.json` `q` entries, joined to their older copies in `repeats.json`. Pushed after its time was over.
  By lecture: Q1-4 Pr Taiymi (one answer), Q5-8 Pr Bahlaoui, Q9-13 Pr Khannoussi, Q14-25 surgery (two answers each).
  Least sure: Q22 CD (hydatid cyst: "Chemotherapy" not counted, albendazole being its own option; the older copy D160 counts it),
  Q11 A ("mandatory" is the slides' word). Q24 C was printed "Aysuria": fixed to
  Dysuria (`corrections.json`, 28 December, Abi asked). Q22 rechecked the same day: the hydatid deck never says chemotherapy. 1 January 2027: D160 to CD too (Abi: he names the drug
  when he means it).

- Dermatology mock 2026-2027 (S286-S310, set `s5-2627-dermatology-mock-dermatology-2026-2027`, `added` 2026-12-29): 25 questions from
  the page Abi pasted (her name left out), `key: "official"`, answered from Pr Kelati's and Pr Chiheb's 2026-2027 decks, explained; Q23
  "might" typed "mite". Pushed at once (Abi: "don't wait"; the mocks stay open all day). Almost all new: only Q10 (S108), Q15 (S124)
  and Q20 (S170) reuse old ones. Three new topics: `S-sti` (Q3, 4, 7) and `S-pruritus` (Q11, 12), no deck in the folder, from standard
  teaching; `S-lesions` (Q1), out of `unasked` (Pr Chiheb's email had dropped that lecture). Least sure: Q15 B (penicillin M: not on the
  erysipelas list), Q20 D (gingivostomatitis "most common": 90% are asymptomatic), Q25 B (favus scars: on the SCC slide), Q9 (B or C).
  Same evening the whole key was confirmed: 20/20 on the exam platform with Q20 = ABD (19.6 with AB). S305 to ABD and its older copy S170
  to BE (`corrections.json`). The platform keeps the questions in order but shuffles the options: give answers by text, never by letter.

- Respiratory mock 2026-2027 (R306-R330, set `s5-2627-respiratory-system-diseases-mock-respiratory-system-diseases-2026-2027`, `added`
  2026-12-30): 25 questions from the page Abi pasted (her name left out), `key: "official"`, answered from Pr Zaghba's 2026-2027 decks, explained.
  Q1-20 Pr Zaghba (two answers each; 18 of 20 asked before), Q21-25 Dr Bencheqroun (one each, with a "Refresher"). Q14 "cold militaries"
  typed "miliaries". Key: BD BC BC AD AD BC AD BC BC AC CD AD CD BD AC AD AC AD AD CD C C A A A. She got 19.6/20 with it.
  Second try the same day, only Q17 changed (CT added, ACD): 19.2, so Q17 is AC, confirmed. It also means one extra wrong tick cost 0.4, half the
  question, not all of it as in our exam mode's rule. So the 0.4 still missing is one option somewhere, either left out or ticked by mistake;
  not known which. Third and last try, only Q19 B (swallowing disorders) added: 19.2 again, so Q19 is AD, confirmed. Key unchanged.

- Cardiovascular mock 2026-2027 (C410-C434, set `s5-2627-cardio-vascular-system-disease-mock-cardio-vascular-system-disease-2026-2027`, `added`
  2026-12-31): 25 questions from the page Abi pasted (her name left out). Q1-15 Pr Nazzi, Q16-25 Pr Benyoussef (all ten asked before). `key: "proposed"`,
  not official as the other mocks: the key only got 17.6/20 (Abi: "put the mock in the website for now with the original key, we'll try later").
  Key: AD A AB C BC AC B D BCD AC C AD D AC AD AB AB CD BC BD B D A D BD. Second try, D added to Q2, C to Q7, B to Q10: 17.2. Third and last, Q5 ABC,
  Q9 CD, Q10 ABC, Q13 CD, Q14 ABC (Q2 and Q7 back): 17.2. At 0.4 per option that makes one of the first three changes right, and two of the last five; at
  least 1.2 points are lost in questions never changed. Q5, 7, 9, 10, 13 and 14 have no explanation until settled. Slides behind the doubts: VSD dilates both
  sides (congenital deck's table), junctional tachycardia listed under atrial arrhythmias, WPW's AF "can degenerate into VF", no splenomegaly in the heart
  failure deck, "Peripheral arteritis" maybe a typo for arthritis. When a better key comes, fix it in `corrections.json` and make the set official.
  31 December, evening: Q2 (C411) to AB, from Abi: someone got 18 with it (17.6 + 0.4). The older official keys C134 and C137 count "secondary to infective
  endocarditis" false in aortic stenosis; those, and the copies C58, C262 and C385, weren't changed: waiting for Abi.
  `key: "official"` on a 2026-2027 set means Claude's answers: never use one as proof of another.

- Endocrinology mock 2026-2027 (E191-E215, set `s5-2627-endocrinology-mock-endocrinology-2026-2027`, `added` 2027-01-01): 25 questions, all Pr El Aziz, from
  the page Abi pasted, `key: "official"` (Abi asked), answered from her 2026 decks and 19 older copies, explained. **The whole key got 20/20 on the first try**,
  so here it is real proof: AB AB B BC AB D ABC BC BC AD BCD CD ACD ABC CD BC AD C AD AD AC C CD CD AD. "Witch" typed "Which" (Q10, Q25); Q3 is kept
  as printed (Mrs. Lamia, then Mrs. Sofia).

- Communication and AI mock 2026-2027 (T96-T108 and A35-A46, set `s5-2627-technical-communication-mock-technical-communication-2026-2027`, `added` 2027-01-02):
  25 questions, one answer each, from the page Abi pasted, `key: "official"`, explained. **The whole key got 20/20 on the first try**, so it is real proof: D A C D A B C B C A A B A A B C B
  C B D D C B C A. Q1-13 Pr Fourtassi, all from the 2025-2026 mock (T5, T23, T18, T2, T8, T24, T10, T6, T9, T12, T20, T15, T19: same keys, so those are confirmed
  too), Q14-25 Pr Bencheqroun, all new. That was the last of the six mocks.

## Pr Bouziane's in-class questions (Abi, 29 December 2026: "check all lectures of his ... and add them")

- D299-D313, set `s5-2627-digestive-system-disease-collected-in-class-questions-pr-bouziane` (type Collected): the Wooclap multiple-choice
  questions on the slides of his 2026-2027 decks: gallstones (3), hernias (3), esophageal cancer (9); placed by `q` entries, explained.
  His own answer shows on 8 of the esophageal ones (`key: "official"`); the others are keyed from the decks (`checked.json`). The peritonitis
  one was already in (D240). D313, the four F's, is an opinion poll: no key, a note instead, last because a set opens on its first keyed
  question. D310's stem is cut on the slide after "conventional surge": "offers" is Claude's ending. Left out: open questions, warm-up polls,
  and appendicitis' ordering, matching and find-the-point slides (not multiple choice). The hydatid, caustic and gastric decks have empty
  quiz slides, so their questions can't be read.

## Must-know lists (Abi, 10 November 2026)

- Abi wanted only the questions the exams keep asking, almost to memorise, and only she may see which ones they are.
  The questions are public in the bank anyway; the private part is the list, so the list is never in the page or the repo.
- A link `#must-<base64url JSON>` = `{id, t (title), note, q: [[short id, times asked]...], doc (her private claude.ai
  cheat sheet)}` saves it into `S.musts` (`mustTake`; synced, so it lives in her own `users` doc, which only she can
  read; no rules change). The homepage shows a card per list (`mustCardHTML`, after the quests): its top five with ×N,
  right so far, "Practise all N" (`mustPractise`, a fresh session like Tonight's marked ones), "Cheat sheet", "Remove".
  Unknown short ids and a doc that isn't a claude.ai artifact link are dropped. Make the link with a script kept out of the
  repo, and give it only to Abi. PostHog: `must_list_saved`, `must_practised`. Test: must.js (a dummy list).
- Public lists (Abi, same night: "publish this for all users, above the quest"): a quest's `must` in `quests.json`
  (`id`, `t`, `note`, `q` = [[short id, times asked]...]; the build checks every id is in the quest's module) shows to
  everyone above the quest cards until its due date (`publicMusts`), with no Remove and no cheat sheet button (her doc is
  private; add `doc` only once she shares it). A private list with the same id shows once, as the public one. Test: must_pub.js.
- The cheat sheet goes with a public list (Abi: "add the cheat sheet to be seen"): `sheet` in the quest's `must` names a
  Markdown file in `src/cheatsheets/`; the build renders it (python-markdown with tables; each table wrapped in `.cs-table`,
  which scrolls sideways on a phone) into the list. "Cheat sheet" on the card opens its page (`S.view = 'cheat'`,
  `S.cheat`, `renderCheat`), Practise buttons at its top and foot; it goes home once the quest has passed. The public sheet
  carries no notes on doubtful keys (Abi doesn't want classmates to see notes): those stay in her private doc.
  PostHog: `cheat_sheet_opened`. Test: must_pub.js.
- A list can bring its own questions (Abi, 12 November 2026: 30 practice questions "only accessible by me the labubu
  account"): `qs` in the link = [{id `p` + 9 hex, sid, s (stem), o (options), a (right indices), w (a why per option), l}],
  with `mod` (the module; the AI list uses `technical-communication`) and `vip: 1`. `mustTakeQs` escapes every text (a link can't put markup in the page) and keeps them
  in `S.musts` (synced, her own users doc); `mustInject` (first thing in `sanitize`, so answers to them aren't pruned) puts
  them in `Q` and `SRC` (source `must:<list id>`) but never in `BANK.questions`: no module page, search, exam, class stats
  (`q.priv`) or anyone else's page sees them. `vip` lists show only to the Labubu account (`mustSeen`: `acct.isVip()`, or
  off GitHub Pages for tests). Links can be long (up to 120 000 characters). Test: must.js.
- AI midterm practice (`ai-practice-2026-11`): 30 questions written by Claude from Pr Bencheqroun's deck and reading guide,
  `key: claude`, answers spread over A–D. Rewritten the same day in his game style (Abi asked): a short new situation, one
  best answer of four, each on one of his "For the exam" ideas (his guide: the exam tests "the same ideas with new
  situations"), no recall of dates or figures. Source kept out of the repo, in the session's scratchpad (`private30_v2.py`).
  First only for the Labubu account; since the same day for everyone (Abi: "make it for everyone, after the quest, and say
  clearly they shouldn't be focused on"). `src/private/ai-practice.txt` is the list's JSON (the `qs` format above)
  XOR-scrambled with `labubu-den` and base64'd (the folder name stayed); the build puts every `src/private/*.txt` in `PRIV`,
  defined next to `mustInject`, and `builtins()` unpacks them at load for every visitor into `BUILTIN` (never into `S.musts`;
  an old copy there with the same id, the Labubu's, is dropped). `practiceCardHTML` shows them after the quest cards:
  "Extra practice", "Not the priority. Do the quest's questions first", a plain (not primary) Practise button. Like the
  private lists, they're in no module page, search, exam or class stats (`q.priv`). To change a question, edit the source
  script and rerun it into the .txt. Test: priv.js.
- First list: Cardiology (`cardio-2026-11`), 27 questions, one per idea asked twice or more in the cardiology quest's
  147 (they cover 87 of them), most asked first; cheat sheet "Cardiology midterm cheat sheet" in her claude.ai docs.

## Pr Hristov's lectures, only for the Labubu (Abi, 21 December 2026)

- "30 questions for each of Hristov lectures ... in a section in the website only for me the labubu account": 240 practice
  questions, 30 per deck of his 2026-2027 endocrinology lectures (Diabetes 1, 2, 3; dyslipidemia + hyperuricemia; obesity;
  hirsutism; hypogonadism + gynecomastia; short stature + MEN + polyendocrinopathies), written by Claude from the slides,
  read slide by slide (the big .pptx decks through the PDF exports Abi put next to them in "EFM3 Diabetes& Endocrinology").
  Abi: 4 propositions, one or several right, short corrections, and the right answer must not be guessable by length.
- Built-in lists `src/private/hristov-1.txt` … `hristov-8.txt` (the `qs` format, XOR-scrambled like ai-practice) with
  `vip: 1`: `practiceCardHTML` skips them; `vipCardHTML` ("Pr Hristov's lectures", after the finals card) shows one row per
  lecture only to the Labubu account (`mustSeen`), and `vipPractise` continues where she left off (starts afresh once all 30
  are checked). Short ids H1.01–H8.30. Not in any module page, search, exam or class stats (`q.priv`). Test: vip.js.
- 22 December 2026 (Abi: the 30s were "extremely difficult", "they relied on number memorization"; "test me on concepts and
  just a bit on fact, keep it 1 answer only, 15 questions max", Diabetes 1 first, the rest if she likes it): `hristov-1` is
  now 15 questions, one right answer each, about mechanisms and short cases, no cut-offs to recall. New question ids (`V` in
  `q_d1.py`), so answers to the old 30 don't land on them. Lists 2 to 8 are still the 30s until she says. Any new practice
  questions for her: this style.
- Pr Zaghba (Abi, 22 December 2026: "analyse how she makes her questions and generate 15", acute bronchitis): `zaghba-1`, the
  same private lists with `by: 'Pr Zaghba'`; `vipCardHTML` makes one card per professor. Here her style wins over one answer
  only: short stem ("Acute bronchitis:"), four short propositions, two right almost always (28 of the 31 questions of her
  two respiratory midterms), wrong ones made by flipping a slide line, borrowing from a neighbouring disease, or an absolute
  or a useless test; no cases, few numbers. Repeats, 2025-2026 midterm (16): 2 back in that year's finals nearly as they were
  (R77 = R2, R81 = R28), 7 back in the 2026-2027 midterm. The mock is the better guide to the finals: 5 of its 13 different
  medical questions came back nearly the same (R52, R53, R57, R61, R63), 4 more reworked. Acute bronchitis wasn't in those finals.
  25 December 2026 (Abi doesn't want to start with endocrinology; Zaghba is the best professor to copy: same as last year, 28 of the
  50 questions of the 2025-2026 final, 26 of them two right out of four): `zaghba-2` sleep apnea, `zaghba-3` hypersensitivity
  pneumonitis, `zaghba-4` pneumoconiosis, 15 each. 
  Lecture snippets (Abi, 25 December 2026: "teach me snippets of the lecture while doing the mcqs", tried on acute bronchitis
  first): a private question can carry `b` = {t title, p short lines, k the line to keep}, shown as "From the lecture" under the
  corrections only once checked (`bite`, `.bite`), folded or open as last left (`den-bite`, this device). `zaghba-1` is now in the
  lecture's order with new ids, and its 15 snippets together cover the whole deck and every past bronchitis question. Abi
  liked it (same evening): `zaghba-2` sleep apnea has them too (new ids; checked against her 2026 deck and R5, R52, R158, R208, R264).
  Same night (Abi:
  "now do the most asked"): `zaghba-5` community-acquired pneumonia, `zaghba-6` COPD (12) and cor pulmonale (3), `zaghba-7` TB
  infection, `zaghba-8` bronchiectasis, 15 each with snippets, checked against the past questions of the lecture (a few old COPD ones, R144, R146, R196, go past her slides; sources `q_zcap`,
  `q_zco`, `q_ztb`, `q_zbx`). Drive's text of a PDF stops at 80 slides: the COPD deck has 85, its exacerbation treatment is on 81–84
  (download the PDF and check `pdfinfo` before trusting a deck's text); its GOLD tables are pictures. Her GOLD 2026 slides put group E
  at 1 exacerbation, an older slide in the same deck at 2 or 1 in hospital. Same night (Abi: "do the
  rest"): snippets on `zaghba-3` and `zaghba-4` (new ids) and 11 more sets, so all 20 of her lectures are covered: 9 sarcoidosis, 10 asthma,
  11 nosocomial, 12 fungal, 13 TB treatment, 14 viral, 15 lung abscess, 16 AIDS, 17 ILD, 18 TB disease (her 2025 deck, no 2026 one), 19 acute
  TB. Nothing on Dr Bencheqroun's lectures (Abi). `src/private/order.json` gives the card's order (her lecture order). Slides against keys, said in the
  snippets: R204 (salbutamol alone at step 1), R165 (4RH for caseous pneumonia), R116 ("always a reinfection"); her Covid slide's
  chloroquine is marked as disproved. Test: bite.js (`node bite.js zaghba-2` for another list, `xmas` for the Christmas look).
  26 December 2026 (Abi, on asthma: "the explanations are lazy ... it doesn't teach me the lecture"): one-line snippets aren't
  enough. A note must teach someone who hasn't read the lecture: 4 to 8 short paragraphs of plain sentences, each opening
  on `**lead words**` (shown bold), saying why and not only what, every slide of the deck covered across the 15 (mechanism,
  complications, differential, prevention too), then what past exams asked. Asthma is the model (`n_zas.py`, notes apart from the
  questions, ids unchanged so her answers stay); the other 18 sets still have the old short ones. Caps: 8 paragraphs of 600.
- The source is out of the repo, in the session's scratchpad (`hristov/q_*.py`, five options each with right ones starred;
  `pack.py` keeps 4, checks right/wrong option lengths and answer positions, shortens the why lines; `ship.py` scrambles).
  The hirsutism deck is 9 slides, the gynecomastia part a photo quiz: those questions lean on standard teaching where needed.

## AI in medicine (Abi, 12 November 2026)

- Pr Bencheqroun's two-session course (Practical AI for medical students / Digitalization of health in Morocco) is part of
  the communication module, so `technical-communication` is now named "Communication and AI in Medicine" (Abi: "the module
  is communication and AI in medicine"). The course is new: no past exams. A1–A14 (short ids `A`) are the 14 questions of
  his "Midterm match day" review game (the Slido deck and the reading guide have the same 14, answers in the speaker notes),
  set "AI in medicine · midterm review game (Pr Bencheqroun)", `key: official`, explained from his reading guide (lectures
  `ai-s1`, `ai-s2`). He says they aren't the exam's questions. Two topics added to the module in `lectures.json` (`A-s1`
  records and security: A1–A6; `A-s2` privacy, bias, using AI: A7–A14), placed by `q` entries; no concepts yet.
- Quest `ai-midterm-2026`, Thursday 19 November 2026, both AI topics (14 questions). The cardiology quest stays ended.
- The AI in medicine midterm 2026–2027 (A15–A34, set `s5-2627-technical-communication-midterm-ai-in-medicine-2026-2027`,
  `added` 2026-11-19, the day it was sat): all 20, one answer each, from the Evalbox page Abi forwarded (her name in its
  header left out). No answers marked: `key: "claude"`, answered from Pr Bencheqroun's slides and reading guide, with
  explanations; placed in `A-s1` / `A-s2` by `lectures.json` `q` entries. Every one is a reading-guide "For the exam" idea
  in a new situation, so none was doubtful. Same day (Abi: "remove the quest from homepage and add today's midterm"):
  the AI quest got `end: 2026-11-19`, the spotlight shows the midterm until 25 November unless she says otherwise, and
  the 30 extra practice questions' card leaves with the quest (`practiceCardHTML` shows only while a quest of its module
  is on). Pushed only after the exam's time was over, so no answers went up while classmates could still be sitting it.
- 21 November 2026 (Abi): the AI midterm came off the homepage (spotlight `until` 2026-11-20). New quest: the endocrinology
  midterm (`endo-midterm-2026`, Thursday 26 November), only Pr El Aziz's three thyroid function lectures: hypothyroidism,
  hyperthyroidism, thyroiditis (lecture topics `E-hypothyroid`, `E-hyperthyroid`, `E-thyroiditis`), 38 questions (25 official,
  13 proposed). Explanations for all 38 the same day, from Pr El Aziz's three decks in Abi's Drive (lectures `endo-hypo`,
  `endo-hyper`, `endo-thyroiditis`); no key contradicted the slides. priv.js now checks the AI practice card stays hidden.
- 26 November 2026 (Abi: "add it now in homepage and remove the quest"): the endocrinology midterm 2026–2027 (E176–E190, set
  `s5-2627-endocrinology-midterm-endocrinology-2026-2027`, `added` that day), all 15 from the Evalbox page (her name left out).
  No answers marked: `key: "claude"`, from Pr El Aziz's thyroid decks, with explanations, placed by `lectures.json` `q`
  entries. The quest got `end: 2026-11-26`; the spotlight shows the midterm until 2 December unless she says otherwise.
  Pushed after the exam's time was over.

- 28 November 2026 (Abi): the endocrinology midterm came off the homepage (spotlight `until` 2026-11-27). New quest: the
  cardiovascular surgery midterm (`cvsurg-midterm-2026`, Wednesday 2 December), Pr Benyoussef's four lectures so far:
  peripheral artery disease (`C.pad` by concept, since the `C-pad` topic also holds carotid stenosis), acute limb ischemia
  (`C-ali`), abdominal aortic aneurysm (`C-aaa`); 18 questions (7, 3, 8, 3). 29 November (Abi: "we won't be tested
  on it"): deep vein thrombosis came out, 15 questions. Explanations for all 15 on 30 November 2026 (Abi: the quest's
  questions had none), from Pr Benyoussef's three decks in Abi's Drive (lectures `vasc-pad`, `vasc-ali`, `vasc-aaa`); no key
  contradicted the slides. The slides don't rank AAA risk factors or say who to screen: C69 (smoking) and C71 (men 65 to 75
  who ever smoked) lean on standard teaching, and C71's line says the slides only make ultrasound the screening test.
  Same day (Abi: "why is acute ischemia question in peripheral artery disease"): the three acute limb ischemia questions carry
  the `C.pad` concept too, so the PAD topic listed them as well as their own; it now drops them (`drop`: C43, C286, C341,
  C99). Topics: PAD 4, ALI 3, AAA 8.
- 2 December 2026 (Abi: "remove the quest and add the midterm"): the cardiovascular surgery midterm 2026–2027 (C395–C409, set
  `s5-2627-cardio-vascular-system-disease-midterm-cardiovascular-surgery-2026-2027`, `added` that day), all 15 from the Evalbox
  page (her name left out). No answers marked: `key: "claude"`, from Pr Benyoussef's PAD, ALI and AAA decks and the official
  keys of their past copies (Behçet, embolic ALI, critical ischemia, AAA indications, PAD definition), with explanations, placed
  by `lectures.json` `q` entries. Q8 is AC (the PAD slides list heparin/LMWH among medical means, for stages 3 and 4); Q4 B
  (5.5 cm) is standard teaching, the slides' indication slide reads empty. The quest got `end: 2026-12-02`; the spotlight
  shows the midterm until 8 December unless she says otherwise. Pushed after the exam's time was over.
- 5 December 2026 (Abi): the cardiovascular surgery midterm came off the homepage (spotlight `until` 2026-12-04). New quest:
  the thoracic surgery midterm (`thoracic-midterm-2026`, Thursday 10 December), Dr Bencheqroun's two lectures: chest trauma
  (`R-trauma`, 8) and thoracic surgery infectious diseases (`R-hydatid`, the topic that lecture holds: 10 hydatid cyst
  questions); 18 questions. His infectious diseases deck (80 MB .pptx) still reads empty and there's no chest trauma deck in
  the folder, so aspergilloma (`R-fungal`) and empyema questions aren't in the quest until Abi says the lecture covers them.
  Same day Abi sent both decks as PDFs: the infectious diseases lecture covers bronchiectasis surgery, aspergilloma and the
  hydatid cyst (no empyema), so the quest is now four topics by lecture: chest trauma 8, bronchiectasis (`R-bronchiectasis`)
  13, aspergilloma (`R-fungal`) 6, hydatid cyst 10; 37 questions. Explanations for 21 (lectures `thor-trauma`, `thor-infect`;
  bronchiectasis already had them). Three flagged to Abi, left unexplained: R39 (tube gives nothing, patient still unstable:
  keyed contusion, tamponade looks like the answer), R73 (intraoperative rupture: keyed anaphylaxis only, the slides also
  warn of dissemination, B), R159 (post-traumatic pneumothorax severity: the slides make massive subcutaneous emphysema a
  sign of tracheobronchial injury, A not keyed).
  Same evening (Abi: "i really need them to be just thoracic surgery"): the bronchiectasis topic takes only the thoracic
  surgery questions (`add`, no lecture): R29, R30, R40, R65 (the surgery blocks of the 2025–2026 finals, Q29–50, and mock,
  Q15–26), R109 (Dr B's practice set), R124, R161, R174 (the surgery blocks of the 2020–2021 exams, next to the hydatid and
  aspergilloma questions). Left out as pulmonology: R273, R275, R281 (Pr Zaghba's respiratory midterm 2026–2027) and R240,
  R246, R270 (collected questions, among pulmonology ones). Aspergilloma and hydatid questions all sit in those surgery
  blocks, so they stay. 32 questions.
  9 December 2026 (Abi: Dr Bencheqroun's questions are four propositions, one right answer, mostly clinical cases): the
  five-proposition, several-answer questions of the 2020–2021 exams came out of the quest: bronchiectasis R124, R174, R161
  (out of `add`), aspergilloma R173, R209 and hydatid R123, R170, R171, R172, R211 (`drop` on their lecture topics; the
  build writes `cut`, the count dropped from a lecture, which lectures.js subtracts). 22 questions: 8, 5, 4, 5. Then
  chest trauma R159 too (the same style; it was also the one key still flagged): 21 questions, 7, 5, 4, 5.
  Same afternoon the professors gave the midterm's chapters, and the quest follows them, in their order: pleural effusion
  and pleural infection (R33, R34, R42, R74, R107), pleural malignancy and non-expandable lung (R46, R76, R97, R98, R101,
  R102), thoracic trauma and chest drainage (the 7), preoperative assessment and postoperative care (R71, R111),
  bronchiectasis and hemoptysis (the 5), aspergilloma (4), hydatid cyst (5): 34 questions, all from the 2025–2026 finals and
  mock and Dr B's practice set (four propositions), none of the 2020–2021 or collected pleural questions. Explanations for the
  13 new ones (lectures `thor-pleura`, from standard teaching and his trauma deck's retained hemothorax slide; `thor-periop`,
  his infectious deck's preoperative assessment: FEV1, DLCO, FEV1 under 1.5 L).
  Then (Abi: "it has to be his style", and he only started teaching last year, so no 2020–2021 questions): the six
  two-answer "A, C" questions of the practice set came out too (R102, R106, R107, R108, R109, R111): 28 questions,
  4, 5, 7, 1, 4, 3, 4. Left in and asked about: R71 and R73, mock 2025–2026 questions whose keys were corrected from A
  to AB in October.
  7 December 2026: R39 and R73 had already been corrected in October (`corrections.json`: R39 to A, tamponade; R73 to AB),
  so the 5 December flags on them came from reading the raw bank, not the built page: both now have explanations. Only R159
  still waits. Always read keys from the built page (or apply corrections) before flagging one.

- 10 December 2026 (Abi: "remove the quest and add the midterm"): the thoracic surgery midterm 2026–2027 (R286–R305, set
  `s5-2627-respiratory-system-diseases-midterm-thoracic-surgery-2026-2027`, `added` that day), all 20 from the Evalbox page
  (her name left out). Six stems refer to a table: Q2, Q3, Q4, Q8, Q10, Q13; Abi sent them the same afternoon as a Gmail PDF,
  cropped into `img/s5-2627-thoracic-q{n}.webp` (`stemImgs`), and their explanations quote the numbers. `key: "official"` straight away (Abi had said that morning to count added midterms
  as official), answered by Claude, with explanations (lectures `thor-pleura`, `thor-trauma`, `thor-periop`, `thor-infect`),
  placed by `lectures.json` `q` entries. Key: D C C B D A A C D D C D D A A D C B D C. The quest got `end: 2026-12-10`; the
  spotlight shows the midterm until 16 December unless she says otherwise. 12 December (Abi: "remove the thoracic midterm
  since it's done"): spotlight `until` 2026-12-11; the finals took the homepage.

- 28 November 2026 (Abi: "don't mention the doc, they are not supposed to access it"): the answer legend (`KEY_LEGEND`)
  says only what each kind is (Official answer key. / Checked against the lectures. / Proposed answers. Not official, so
  double-check. / Claude's suggested answers. Check them against your course.); "Marked red" and "No answers yet" lost
  "in the doc" too. Keep the docs out of anything classmates read.

## Crossing out and marks (from UWorld and AMBOSS, October 2026)

- Crossing out: a right-click, a long press on a phone (480 ms; iPhones send no contextmenu, and the tap that ends the
  press doesn't pick), or Shift + a letter strikes an option through. Not graded; a crossed-out option is unpicked, and
  picking it brings it back. Practice keeps it per question in `S.cross` (this device only, cleared by Try again and by
  practising again), an exam in `S.exam.cross`; the review shows them. The hint under the stem explains it until the
  first time (`efm3-cross-seen`).
- Marks: the Mark button under the card (or M) puts a question in `S.marks` (synced); a ribbon on the strip. The
  Tonight card and a module page ("Marked N") practise the marked ones afresh (`practiseMarked`: the first try stays,
  like retrying mistakes). In an exam the mark shows on the strip and "Hand in" counts them. Test: tools.js.

## Answering with the keyboard alone (Abi, 21 December 2026, on a French AZERTY keyboard)

- Practice: A–E (or 1–8) tick, Shift + the letter crosses out, ↑ ↓ move a highlight through the options and Space ticks
  it, Backspace / Delete clears the picks, S / N sure / not sure, Enter checks (then the page glides down so the verdict
  sits under the bar with the corrections below, `kbCheck`) and goes on, R tries again, M marks, ← → move, Esc goes back
  (also from the end screen). The exam: the same picking keys, Backspace, M, Enter, arrows.
- `optKey` reads the letter the key types (`e.key`), not where it sits, so Shift + A crosses out A on AZERTY (A sits on
  KeyQ; the old `crossKey` read `e.code` and missed it). A digit picks with or without Shift (AZERTY needs Shift for
  digits); AZERTY's unshifted number row (&, é...) picks by position; Shift + a digit on QWERTY (!, @...) crosses out.
  Keys are ignored while a sheet is open (`sheetOpen`). The hint line under the question lists them (French on the dental
  page: `src/i18n/exact1.py`, `exact2.py`). Test: kbd.js.

## Stars (October 2026, Abi wanted the Den more satisfying)

- A right answer sends a star from each right pick to its square on the strip, which twinkles (`flyStars`; to the
  streak if the strip is out of view). The streak grows in the bar as the Great Bear (`streakHTML`, `BEAR`), from 2 in a
  row, complete and glowing at 7. Shooting stars (`shootingStar`): every 7 in a row, the secret
  code (a bigger one), a session ending at 80% or more.
- The end of a session (`renderDone`) draws it as a constellation (`sessionSky`): one star per question with a key, up
  to 24 a row, seeded by the questions so a session keeps its shape; right ones lit and joined while they came in a row,
  the others dim; the score counts up with it (`playSessionSky`), a tap draws it at once, and it plays only once per
  session (`sess.doneSeen`). Under it, what the session added (`sess.gain`, `gainsHTML`): longest line and
  tonight's moon. Star colour `--star-ink` per theme. Reduced motion: none of the motion.
  Test: stars.js.

## Exam mode

- A timed exam graded the way Abi asked: one minute per question (`EXAM_MS_PER_Q`), marked out of 20. Per question:
  all its right answers ticked = 1 point; at least half of them and no wrong tick = 0.5 (three right answers: two
  ticked 0.5, one ticked 0); any wrong tick, or a blank = 0 for that question only. Mark = points / questions × 20,
  two decimals (`examPoints`, `examMark`, `examSummary`).
- Four scopes (`scopeInfo`, `S.examScope` = `{kind, id}`): the quest ("Exam mode" on the quest card; 20 questions like the
  midterm by default, 50, or all of them, `QUEST_SIZES`; a draw takes every topic in proportion, at least one each,
  `spreadDraw`); a past exam set (all its questions in their own order; the hourglass button on each set row of a module page,
  which then shows the best mark); a module (a random mock of 20, 25 or 50 questions, the sizes of a midterm, a mock
  and the finals, one per repeated question; "Exam mode" in the module header); a lecture (scope kind `topic`, up to 20
  of its questions; the hourglass on its row, module page by lecture). Back from the rules and results returns where the exam was opened
  (`S.examBack`). A running exam always comes first: any exam button brings it back.
- While it runs: no verdict, key, explanations, report link or constellation; the strip only shows what's ticked.
  "Hand in" asks first (blanks and time left; Escape or "Keep going" closes it). At zero it hands itself in as it is,
  on any page, and on load if the time ran out while the page was closed. Warnings at 5 and 1 minutes.
- State: `S.exam` (`scope`, `qids`, `picks`, `start`, `end`, `handed`, `auto`, `unlocked`), kept apart from practice
  answers, and `S.examLog` (the last 40 marks, each with its scope key). A handed-in exam is regraded against the
  current key on load. "Reset all answers" clears it all.
- Screens (`S.view = 'exam'`, `S.examScreen`): the rules (an hourglass window that lights up with the best mark),
  the running exam (clock and a running-down line in the bar), the results (mark, full / half / none / blank, by
  the quest's topics or else by lecture, past marks) and the review.

## Lectures

- Abi's Drive folder "S5 | 2025-2026 Lectures" (id `1J7CQn7OQdBKNY8H5NYLkqkdQY75QPLmB`) has every lecture of the
  semester by module. Read them with the Google Drive tools; big .pptx decks often come back empty, and a PDF copy
  in her Drive may work instead. `lectures.json` gives each lecture's Drive file id.
- 13 December 2026 (Abi uploaded this year's decks, "S5 Lectures updated", id `1zx3WGLG_o8nlxktgfum3PQNzPbJvEtNJ`, not
  complete): every lecture with a 2026-2027 deck points at it (`y: "2026-2027"`); a lecture missing from that folder keeps
  last year's file (Abi: "what's missing is missing, use the 2025 one"). Changes: Pr Hristov's diabetes and metabolism
  lectures replace Pr El Aziz's diabetes canvases (Diabetes 1: definition, classification, diagnosis, GDM → `E-dm`,
  `E-gdm`; Diabetes 2: monitoring and therapy → `E-t1`, `E-t2`, `E-gdm`; Diabetes 3: acute and chronic complications →
  `E-acute`, `E-macro`, `E-micro`, `E-neuropathy`; lecture 4 metabolism (dyslipidemia, hyperuricemia, obesity) → `E-gout`;
  obesity → `E-obesity`); new topic `D-gibleed` (Pr Taiymi's GI bleeding, `D.ugib` moved there from `D-ulcer`, plus D174:
  6 questions); digestive TB is now Pr Taiymi's intestinal and peritoneal TB decks, malabsorption has its own deck; Dr
  Bencheqroun's pleural disease (effusions only, so `R-pneumothorax` still has none), thoracic trauma and mediastinal
  syndromes decks fill those topics; dermatophytosis and parasitic dermatoses replace the fungal and scabies decks; skin
  cancers is a readable PDF now. Unasked: tricuspid regurgitation and stenosis (Pr Nazzi), lecture 6 short stature, MEN,
  autoimmune polyendocrinopathies (Pr Hristov). The two CV surgery class recordings (14 and 21 November) are in the folder.
  Explanations still come from last year's decks unless a quest's note says otherwise.
  18 December 2026 (Abi: the old lecture list is the standard, the updated folder misses lectures; a new deck only replaces
  its old one, and old lectures with no new deck stay): no topic was lost on 13 December, but endocrinology's lecture names had
  been swapped for Pr Hristov's three merged decks. Now each old lecture keeps its own name (Diabetes mellitus, Type 1 and Type 2
  treatment, Diabetic ketoacidosis, Hypoglycemia, macroangiopathy, retinopathy, nephropathy, neuropathy, Diabetes and pregnancy,
  Gout, and Dyslipidemias back in `unasked`), pointing at the Hristov deck that covers it (`in` = that deck, `was` = the old
  file). Never drop an old lecture when new decks come in.
  19 December 2026: Pr El Aziz's 2026 canvases for thyroid nodule, pituitary adenoma, pituitary insufficiency, diabetes
  insipidus, hyper- and hypoparathyroidism came in (same content, trimmed; the nodule deck adds the EU-TIRADS FNA thresholds). Still last year's: goiter,
  thyroid cancer, female and male hypogonadism, gynecomastia. The same day the explanations of those six lectures'
  43 questions were checked against the 2026 decks (lecture titles now say 2026): no key contradicts them; lines on TSH and
  scintigraphy, EU-TIRADS, the suspicious-nodule profile, cabergoline first, and DI causes now follow the decks.
  13 December 2026 (the finals content job): explanations for all of endocrinology but two (lectures `endo-*`): diabetes
  1 to 3, obesity and metabolism from Pr Hristov's 2026-2027 decks; adrenals from Pr El Aziz's 2026 canvas; parathyroids and
  pituitary from her 2025 decks; hypopituitarism and diabetes insipidus, gonads, goiter and nodules from standard teaching (decks
  not reread). Flagged to Abi, left unexplained: E152 (visual field troubles keyed as a pheochromocytoma sign, not on the
  slides) and E153 (Cushing disease keyed as possibly ectopic; the pituitary deck keeps Cushing's disease for the pituitary).
  Respiratory the same night: 148 questions (lectures `resp-*`, pleura under `thor-pleura`), from Pr Zaghba's 2026-2027 decks
  (asthma, COPD, OSAS, AIDS, TB infection and acute forms read; the rest and lung cancer, pneumothorax, mediastinum from
  standard teaching). Flagged, unexplained: R204 (keys as-needed salbutamol alone at step 1; the GINA 2026 slides give ICS
  with every reliever and no SABA alone), R213 (the acute TB slides say the lymphatic route explains some cold miliaries;
  A not keyed; corrected to AC on 24 December 2026 from a classmate's report, slide 27, explained), R224 (node calcification is a late complication on the TB infection slides; C not keyed; corrected to CD
  on 17 December 2026 from a classmate's report, Abi confirmed: Ranke complex, slide 36), R159 (still).
  17 December 2026, a report on D180 (ascites, no portal hypertension, "first line work-up": ultrasound, B): kept D, fluid analysis
  (Abi: one answer only, "debate with yourself and decide"); explained from Pr Taiymi's peritoneal TB deck (lecture `gi-ptb`).
  18 December 2026 reports: D25 to BC (gastritis deck 2026-2027 slide 21, a flowchart image: eradication confirmed by breath test
  or stool antigen). Kept: D106 D (occupational exposure isn't on the stomach cancer deck's modifiable list, radiation is; D166
  offers both), C64 C (the HTN deck puts encephalopathy under emergency only); their B lines now say why.
  24 December 2026, a report on S19 A (zona "limited to one lymph node (metameric characteristic)"): kept ABCD, the herpes deck
  2026-2027 has it word for word (a mistranslated "ganglion"; multi-metameric is its immunocompromised form); line A says so.
  28 December 2026, a report on S19 D ("not a herpes virus", mixing it up with S4/S264, where herpes infections are HSV-1 and
  HSV-2 only): kept ABCD, the deck lists VZV in the Herpesviridae group and zona as "reactivation of a latent VZV"; both lines say so.
  24 December, a report on D163 D (hepatitis A, 4 stages; the hepatitis A deck lists 3 clinical phases): kept D, Pr Bahlaoui's Acute
  hepatitis deck 2026-2027 has "Four Phases" with incubation first, and A, B, C, E are all false; line D says so.
  25 December 2026, a report on S66 C (carbuncle "is deep, like furuncles"): kept CD (Abi's correction of 25 October), the 2026-2027
  bacterial infections deck has "Folliculitis, boils or carbuncles" under Superficial, follicular, and calls the furuncle a "deep
  necrotizing folliculitis" (S45); line C says both. Same day C176 C (HCM syncope "not due to" LVOT obstruction, keyed C): the "not"
  looks like a typo, the HCM deck gives obstruction as a cause; option text unchanged until Abi says.
  22 December 2026: R167 (2RHZE/7RH) to D, bone only (Abi confirmed): the TB treatment deck, slide 16, keeps 7RH for
  neuro-meningeal and osteoarticular TB; miliary and pulmonary TB "regardless of severity" get 4RH (R7's line D fixed too). By
  the same slide R165 E (caseous pneumonia, 2RHZE/4RH) would be right: flagged to Abi, unchanged until she says.
  26 December 2026: E149 (monogenic obesity) to AB, Abi's report: slide 31 of Pr Hristov's obesity deck is a picture table, "No
  environmental influence". Text-only reads miss such tables: render the slide before calling an option wrong.
  Dermatology the same night: 129 questions (lectures `derm-*`), from Pr Chiheb's skin cancers and leishmaniasis decks and
  standard teaching for the rest. Left out: S234, flagged (the leishmaniasis slides give
  L. major rapid spontaneous healing in 3 to 5 months; E not keyed; corrected to BDE on 1 January 2027, Abi, explained).
- `lectures.json` lists each module's lectures in course order, as the topics the site uses (`bank.diag`): the module
  page's "By lecture" list, lecture exams and the exam results. A topic is one lecture; a lecture with under 3 past
  questions shares a topic with the closest one (COPD and cor pulmonale, the four cardiomyopathy lectures...), and
  the site then names its lectures (`l`). `take` lists concept ids: a question goes to the topic of its first concept
  a topic takes (`concept@T` only with that aspect); `q` moves single questions by short id, and their word-for-word
  copies and constellation stars follow. `unasked` lists lectures no past question comes from yet.
- The build prints every topic's size and fails on a question no topic takes: when new MCQs come in, check where
  they land and add a rule or a `q` entry. Questions were assigned by reading their stems against the lectures'
  outlines (October 2026), not by concept alone: keep that care.
- 26 December 2026 (Abi: "seperate the hepatitis lectures"): the one Viral hepatitis topic is four, one per lecture: acute
  hepatitis (`D-hepatitis`, its old id, so old links open), A and C (`D-hep-ac`, one deck), B (`D-hep-b`), E (`D-hep-e`, Pr
  Taiymi). Acute hepatitis has under 3 questions on its own: her choice wins over the sharing rule above.
- 29 December 2026 (Abi re-uploaded the digestive folder, `11wscDi11ZANLhJ6qD3Iv2roXU583sw_U`; the 13 December copies are in her trash, so every
  digestive file id changed). 27 files are the same; new: hepatitis B (Pr Khannoussi), hepatitis E and proctology (Pr Taiymi), and Pr Bouziane's
  hydatid cyst, peritonitis, hernias (same content as before plus Wooclap slides), gastric and esophageal cancer 2026-2027. Every digestive
  lecture now has a 2026-2027 deck. No key contradicts them. Groups follow the decks: chronic pancreatitis (`D-pancreatitis`, 5) left
  malabsorption (5); cirrhosis and portal hypertension, one deck, are one topic (`D-cirrhosis`, 13; `D-portal` is gone). Explanations added
  for hepatitis B and proctology; D116 B corrected (hepatitis E can turn chronic in the immunocompromised). GI bleeding stays off the finals.
- Some exam topics have no lecture in the folder: pleural effusion, pneumothorax, chest trauma, mediastinal tumours,
  chronic coronary syndrome, cardiac semiology (kept as topics, `note` in the file). Dr Bencheqroun's three thoracic
  surgery decks and the skin cancers .ppt couldn't be read (too big or old format); a PDF export from Abi would do.
- On the site: a module page lists its questions by lecture (the default for everyone since 16 December 2026, Abi: every
  load and every module opened starts there, and since 24 December on All exams too (`S.type`): a filter left on "Collected" had
  her seeing 3 of 15 questions; a module with no lectures shows its sets) or by exam set (`S.topicBy`); a lecture row
  practises its questions once each, like the quest (Constellations below; with the exam-type filter; `startLecture`,
  `S.session.lec`), and the hourglass on its right takes it as a timed exam, whose Back returns to the module. The midterm's lectures and the quest's topics hold the same questions: lectures.js checks it.

## Semesters (Abi, 21 November 2026)

- Each semester is its own page, kept "extremely separate" (Abi): its own data, storage, search and Firestore collections,
  and nothing of another semester is loaded. EFM3 S5 stays at the root (`index.html`); others are built into a subfolder
  (EFM1 S1: `efm1-s1/index.html`, data in `src/sem/efm1-s1/`) from the same `template.html`. `src/semesters.json` lists
  them (`dir`, `path`, `store` = localStorage key, `sync` = field of `users/{uid}`, `sky`); `build.py` builds each one
  (`DEN_SEM`) with its own `version.json`. Concepts, follow-ups, the artifact, favicon and manifest are S5 only.
- `SEM` in the page (`/*__SEM__*/`), `MAIN_SEM`, `COL(n)`: notes, here and duels go to `notes-efm1-s1` etc. outside S5. Sync
  writes `s_efm1s1` for EFM1 (S5 keeps `s` and `answered`). **Needs Firestore rules for those collections and the new users
  field**: ask Abi for her whole rules file and give the whole file back.
- No class sky and no colours outside S5 (`SEM.sky`). Themes earned in one semester, the secret code, read gifts and
  announced themes count in every semester (`elsewhere`, `earnedIn`). PostHog events carry `semester`.
- The switch: a menu in the top bar (`semSwitchHTML`, `.semsw`), shown once two semesters are live. Each page sets
  `den-sem`; the root page sends you on to the last semester you picked (a head script, not with a hash).
- A semester is hidden until it has questions (`live` in build.py); the page still builds, as a preview (switch says
  "preview"). EFM1 S1 (21 November 2026): 7 modules and Abi's 82 lectures in `lectures.json` (`allowEmpty`, parts in `p`;
  I tidied her spellings, e.g. Biostatics), no questions yet. With no questions the homepage shows modules and lectures
  only (no search, legend, type tabs, Most repeated or Updates); a module page lists its lectures by part, "No questions
  yet". Module windows: `ART` has a constellation per EFM1 module (a bone, benzene, a helix, a bell curve, a lens, a book,
  a globe). Test: efm1.js.
- Foreign languages is no module in S1 or S3 (Abi, 25 November 2026: removed from `bank.json` topics and `lectures.json`; its
  window art in `ART` stays, unused).
- EFM1 S1 questions (25 November 2026, live since; no dates in the set names or years, Abi: "they might be wrong", so the
  two anatomy second sessions are I and II and the older chemistry mock is "Older mock"; ids hash the set key, not the label): 436 from Abi's Year 1 Drive folder (about 470 uncategorised photos).
  Only the S1 photos (30 October 2025 to 16 January 2026) were used; the April to June ones and the 7 PDFs are S2, left out.
  Every photo was read and typed up by hand into `src/pipeline/s1/raw/NNN.txt` (photo index in capture order; duplicates and
  re-sent copies marked DUP); French ones translated into English (Abi: "translate french to english"), with "(translated)"
  in the set's label. The circles, ticks, highlights and red keys in the photos are never used (Abi: "don't trust them").
  `parse_raw.py` groups them into 19 sets (`sets.json`), `place.py` gives each question its lecture (read one by one),
  `import_s1.py` writes bank, shortids, repeats, answers.json and `concepts.json` (S1's tags are simply one per lecture, so
  `take` = the lecture's own id). Short ids: A anatomy, C chemistry and biochemistry, G biology and genetics, P public health
  and biostatistics, Y biophysics, L learning methods. Every key is Claude's from knowledge (`knowledge/<set>.txt`), not yet
  checked against the S1 lectures, and says so; the About line then reads "Claude's for now". Doubtful: A36 of the 2022
  second session (every option passes the greater sciatic foramen), the Dec 2025 mock's "thoracic outlet" (inlet or outlet?),
  Jan 2023 cell biology Q24 ("death ligands"). 1 December 2026 (Abi): A108 ("thoracic outlet") is BD, esophagus and aorta (the inferior aperture), not
  the subclavian artery; `knowledge/anat-mock.txt` changed, with a Corrections entry in the S1 update log. Topics added that aren't on Abi's list: LM-09 Medical terminology, LM-10
  Clinical basics (vital signs, fever, nutrition, history taking), BY-20 Hearing (ask her). Statistical tests sit in BP-03.
  Dropped: a public health question with two options cut off, and the (2S)-alanine question whose figure carries someone's
  circles. Figures: `img/efm1-s1-*.webp`. Y17/Y40 (PV = nRT) print as a key conflict only because "P.V = n.R.T" and
  "P.V = n.R/T" have the same words; both keys are right. Test: efm1.js.
- S1 answers from the slides (25 November 2026, Abi uploaded "S1 lectures" to Drive): 231 of the 436 checked option by
  option against the decks, in `src/pipeline/s1/slides/<module>.txt` (`@ id | title` lectures, then `SID KEY lecture` and one
  ` Yes:/No: why` line per option); `import_s1.py` asserts the Yes lines match the key, replaces the knowledge key, writes
  the note "Answered by Claude from the lecture slides (…)" and `src/sem/efm1-s1/explanations.json`. Keys that changed with
  the slides: A14 AE (most of the LV is posterior, the heart deck), G3 BC (mtDNA codes complexes III, IV, V), G30 ABE (simple
  diffusion lists water and ions), G46 B and G47 C (the slides give Cajal bodies telomere repair, granules splicing), G48 ACD
  (2 pore rings), G43 ABDE (the French peroxisome .ppt, converted with soffice: glutathione peroxidase, antioxidants; pesticides are the SER's). `slides/more.txt` holds the second pass (figures read against the isomerism lecture, gold and technetium, solutions, ametropias, terminology). Still from knowledge: limb anatomy and the introduction (no deck in the folder), G15–G17 and G23 (genetics decks don't spell them out), biostatistics
  (no deck), C70 (chain or position isomers), C71, the French-track structural biochemistry exam, clinical basics, and a few the
  slides don't settle (G33, G42, G43, Y8, Y29, Y54, C60, P1, P35). The aorta and veins decks (parts 6–7, the same file twice)
  are scans: OCR'd here. The About line counts the slide-checked answers (their note says "from the lecture slides").
- 28 November 2026 (Abi: "that's a damn little", then "add them"): 125 more S1 questions from the MCQ files in her "S1
  lectures" Drive folder, raw/300–305.txt, six sets after the photo sets (so short ids stay; `added` 2026-11-28, a 5th field
  in `SETS`): the cellular biology and genetics exam (G51–G99, Q47's pedigree missing), cell biology test 1 (CC1 Oct 2021;
  the 2022 cell methods test is its Q11–20 again; Q8, 13, 14's images missing), the molecular biology global revision (Dec
  2023, G117–G126, keyed from its own answer slides: `slides/revision.txt`), Pr Çaoui's radioactivity self-test (its "CC 1"
  and "Cours review" PDFs are the same), Pr Lahlou's structural (only the questions not already in `sbio-en`) and metabolic
  biochemistry tutorials. Keys from knowledge (`knowledge/<set>.txt`). Not used: the English test (no foreign languages
  module), the Year 1 PDFs (S2: bacteriology, virology, immunology). The January 2021 exam's Q20 lists "the nucleosomes" twice
  (A and E), as the doc has it; both keyed.
- Notes on S1 and S3 answers (Abi, 25 November 2026: "don't mention that answers were not checked"): a knowledge answer's
  note is just "Claude’s answer.", a slide one "Answered … from the lecture slides (…)."; nothing about unchecked answers or
  the photos' marks on the site, the About line or the update log. Since 28 November 2026 (Abi) the About line says nothing about who answered
  when every answer is Claude's: only "Every question here comes straight from past … exams …".
- EFM2 S3 (25 November 2026, `efm2-s3/`, data in `src/sem/efm2-s3/`, store `den-efm2-s3-v1`, sync `s_efm2s3`): 7 modules and
  79 lectures from Abi's "EFM Quick-Link sheet" (every year's lectures per semester; Abi: S3 first, then S1). Modules:
  Anatomy III (`AT-`), Physiology II (`PH-`, parts neuromuscular / bioenergetics / renal as her sheet has them, renal
  holding the BE and US/P reviews and metabolic rate), Semiology I (`SM-`), Clinical Biochemistry (`BC-`), Vital Functions
  and First Aid (`VF-`), Foreign Languages and Art, Culture and History of Medicine (no lectures listed). No questions yet,
  so hidden. Module windows: a brain, an action potential, a stethoscope, a test tube, a first-aid cross over a heartbeat,
  the rod of Asclepius (foreign languages reuses EFM1's globe). Each question that comes in is placed in its lecture by
  reading it (`lectures.json` `q` entries), the way S5 was; S5's concept tagger (`concepts.py`) is S5-only.
- EFM2 S3 questions (25 November 2026, live since): 1,179 from 41 sets in Abi's Drive folder "Year 2 and 1" › "S3"
  (anatomy 498, biochemistry 251, semiology 201, vital functions and first aid 152, physiology 77). **No answers**, on Abi's
  order ("don't make the correction at all until i send you the lecture"): every question is `key: "none"`, `answer: []`,
  even where a doc marked one. Answers come lecture by lecture once she sends the lecture. A set or lecture with no keyed
  question opens on its first question (not the end screen); the About text says there are no answers yet.
  Left out: French files (Biochem 2018/2019, ANATOMIRE 4), S2/S4 topics (the semiology final 2023–24, Mock SEMIOLOGY 2805,
  Pr Fourtassi's midterm; the physiology mock's Q1–18 are S2 Physiology I, kept in `src/pipeline/s3/aside_s2_s4.json`),
  duplicate copies, the photos of the biochem correction, the Covasa neurophysiology graph quiz. Five scans were typed by
  hand (`src/pipeline/s3/scans/`). Five figures: `img/efm2-s3-*.webp`.
  Tags: S3 has its own dictionary, `src/sem/efm2-s3/concepts.json` (made by `src/pipeline/s3/s3concepts.py` +
  `tagger.py`: stem matches first, then options, in priority order; each concept belongs to one lecture), and the tags are
  in `bank.json` (`c`). `build.py` reads both for a semester that isn't S5. Lectures `take` each concept's questions;
  `q` moves the 15 read by hand (`overrides.py`). `BC-00 Pre-analytical phase` was added to biochemistry (32 questions,
  not on her sheet: ask Abi). Repeats: same module, near-same stem and propositions, never when a meaning word differs
  (92 clusters). To redo: `python3 src/pipeline/s3/import_bank.py` (it rewrites bank, shortids, repeats, concepts and
  lectures; ids are hashes of set label, number and stem, so answers saved by students survive a rerun). Short ids:
  A anatomy, P physiology, S semiology, B biochemistry, V vital functions. Test: s3.js.
- S3 answers (from 25 November 2026): Abi uploads each module's lectures to Drive ("S3 lectures" › module folder) and
  Claude answers from the slides. They live in `src/sem/efm2-s3/answers.json` (short id → key letters, lecture), applied by
  `import_bank.py` as `key: "claude"` with a note that the slides, not the docs' marks, gave the answer; explanations in the
  semester's `explanations.json`. One script per batch in `src/pipeline/s3/`: `answers_physio_renal.py` (Renal physiology
  1–5), `answers_physio_neuro.py` (Pr Covasa's neuron, synapse, tactile, taste, stress, muscle decks and the myotatic reflexes),
  `answers_physio_bioenergetics.py` (Pr Dinh-Xuan's bioenergetics 1–3): 65 of the 77 physiology questions. Left unkeyed until
  a lecture covers them: P11 (acid-base), P12 (prostate: in no renal lecture, flagged to Abi, dropped from the quest), P14–P19
  and P22–P24 (cortex, vision, hearing, vestibular, CSF: those decks aren't in the folder), P36 (creatine phosphate vs
  glycogen as muscle's energy store: no slide settles it). The About line says answers are being added while some are missing.
- Art, culture and history of medicine (25 November 2026): one exam, "Exam June 2023 · History of medicine, psychology and
  sociology" (H1–H50, from Abi's Google Doc "history of medicine" in the S3 "History of Med" folder; first set as a 1st-year
  S2 social sciences exam, the course now sits in S3), added through `src/pipeline/s3/extra_sets.json`, which `import_bank.py`
  reads after `final_sets.json`. Topics in `lectures.json`: HM-01 history (H1–H25), HM-02 psychology (H26–H38), HM-03 sociology
  (H39–H50), placed by `overrides.py`. History answered from Pr Fourtassi's deck (`answers_history.py`; the 31 MB PDF only
  reads through part 3 here, the rest leans on Duffin, the deck's source); H11, H16, H19, H21 wait. Psychology and sociology
  not answered yet (Pr Kadiri's and Pr Guennoun's decks are in the S3 lectures folder). The "History and Embryology Midterm"
  PDF in the S3 folder is histology and embryology only (S2), left out.
- 25 November 2026, evening (Abi: "just answer with whatever you can"): every other S3 question got a key from Claude's
  knowledge, without the lectures (`answers_knowledge.py` reads `src/pipeline/s3/knowledge/*.txt`, "SID KEY" pairs; an answer
  from the slides is never overwritten). Their note says "not yet checked against the lecture slides". Keys only, no
  explanations yet. Left unanswered (10): A147 (figure labels unknown), A310, A341, A343, A344, A354, A355, A387 (garbled or
  no option fits), S43 (its case text is missing), B235 (no option is right). To check a module against its lectures later,
  write an `answers_<module>.py` from the slides like the physiology ones: it replaces the knowledge keys.
- Quest `physio-midterm-2026` (S3, Tuesday 1 December 2026, Abi's list): renal intro (PH-16), nephron + glomerular filtration
  (PH-18; PH-17 has no past question), bioenergetics intro (PH-10), regulation of energy metabolism (PH-11, renamed from
  "Carbohydrate metabolism": Pr Dinh-Xuan's lecture 2 is that deck; P65 and P67, cellular respiration, moved there), lipid
  metabolism (PH-12); 18 questions, all answered and explained.

## Médecine dentaire S3 (Abi, 15 December 2026)

- For UM6SS dental students (FMD 2, semester 3), in French, programme of the "nouvelle réforme". A semester like the others
  (`fmd2-s3` in `semesters.json`, page `dentaire-s3/`, data `src/sem/fmd2-s3/`, store `den-fmd2-s3-v1`, sync `s_fmd2s3`, no sky)
  but in its own group (`"group": "dent"`): `build.py` only lists semesters of the same group in `SEM.all`, so the medicine
  pages never show it and it never shows them. In the page `DENT` (= `SEM.group === 'dent'`): it never writes `den-sem`
  (so the medicine address can't send anyone there) and the year/semester picker never shows. Its own Firestore collections
  (`COL`) and users field: **needs Abi's rules file** for `s_fmd2s3` and the `-fmd2-s3` collections. The interface is
  still in English.
- Modules are UM6SS FMD2's S3 programme (Abi's screenshot of "EDT UM6SS – FM6MD2", 15 December 2026), each lecture tagged
  with its matière (`p`): Embryologie et radio anatomie crânio-facial; Imagerie cranio-faciale et radioprotection; Histologie et
  physiologie oro-faciale; Pathologies dentaires et parodontales; Biomatériaux et restaurations unitaires fixées métalliques;
  Biomatériaux et restaurations coronaires postérieures; Art, culture et histoire de la médecine dentaire (Langues étrangères left
  out, as in medicine). FMD Hassan II teaches the same courses under other épreuves, so their questions go to the UM6SS matière
  that covers them: El Merini's biomaterials + Laslami + APP → restaurations postérieures; Chafii + Benfaida → restaurations
  fixées; histo-embryo, physiologie and occlusodontie → histologie et physiologie; Karami/Dakkaki and écosystème oral (Sidqui,
  Rochd) → pathologies; intra-oral radiology → imagerie. A first try used the Drive folder names; Abi: those aren't the modules.
- Sources: Abi's Drive folder "dentaire" › "S3 Nouvelle réforme" › "examens" (QCM BIOMAT, QCM OCC, QCM PC, QCM PHYSIO, QCM OR,
  QCM PATHO, QCM HADDOUT, QCM ROCHD, "examen s3 janvier 2026.pdf" with every épreuve; the first pass only opened QCM BIOMAT,
  Abi caught it). Other schools share professors, so every set is tagged with its school: `SETS` in
  `src/pipeline/fmd/import_fmd.py` = (épreuve as printed, type, year, school `um6ss`/`fmdc`, when); the label reads
  "Examen janvier 2022 · UM6SS · Matériaux de restauration et de réplique". A paper whose questions fall in two modules becomes
  one set per module, named by part ("(partie Pr El Merini)"). UM6SS sets first. Copies across schools stay separate questions,
  joined as repeats.
- Pipeline: `src/pipeline/fmd/raw/<set>.txt` (typed from the scans or Drive's text layer: `n stem`, then `A text`…),
  `keys.txt` (`set n KEY  # note`, keys from students' corrections; a `?` = doubtful, flagged), `claude.txt` (Claude's answers
  where no correction exists: `key: claude`, note "Réponse de Claude."), `place.txt` (question ranges → lecture id),
  `lectures.py`. Run `python3 src/pipeline/fmd/import_fmd.py`, then the build. Short ids by module prefix (EA, IM, HP, PT, PF,
  OR, AH). The UM6SS online quiz's platform key is `official` (`OFFICIAL`). Nothing checked against the lectures yet.
- The 18 MB "examen s3 janvier 2026.pdf" is over the connector's download limit: typed from Drive's text layer; its radiology
  part is a May 2021 paper whose Q16–20 need radiographs (left out). Search examples and hint are dental on this page.
- 15 December 2026 (Abi: "forget corrections for now, just get me as many mcqs as you can"): volume first, no new keys; the
  new sets are `key: none`. 1,411 questions in 64 sets. Added the Haddout QCMs, the "TOUT Haddout" compilation (UM6SS CC 2024,
  partiel blanc 2023, 2018-2019; FMDC 2020; a CC 2018-2019 of unknown school, `na`), the UM6SS partiel blanc "Appareil
  manducateur" (its Q41–60 are dental anatomy: new lecture `EA-03 Anatomie dentaire`, the only questions of the embryology
  module), FMD Rabat physiology 2023-2024 (`fmdr`; its pain questions in new lecture `PH-06`), FMDC physiology 2024-2025,
  FMDC pathology January and June 2025 and an undated El Merini/Karami paper, and students' revision sets (salivation,
  gustation, Zak's four). Helpers in the session's work folder: `prep.py` (OCR clean-up), `evalparse.py` (Evalbox-style dumps),
  `heplace.py` (histo-embryo placement). Open questions only, skipped: Haddout ratt 2024, the écosystème oral papers, the
  physio 2e session 24/25, "Questions Histo Haddout 2". Duplicates skipped: Histo-Embryo 2017-2018 (= he-um6-2018, same gap
  Q34–40), CamScanner 20-12-2023 (= he-um6-2023), "QCM td 2024" (= hd-embryo/hd-histo), Laslami's "qcm oc" (= or-2025-01).
  Typed as printed except the FMDC physiology 2024-25 Q5 "glandes protides", typed "parotides".
- Finals on the dental page: `finals` in its `quests.json` (FM6MD2 column of the schedule, 21–30 December). `finFirstUp`
  skips an exam whose module has no questions for "Start here" and the hero's Continue.
- 15 December 2026, evening (Abi: "add answers for the questions now, and make the website for them fully in French"):
  - Answers: the Zak revision sets' own answer tables went into `keys.txt`; every other question without a key got Claude's
    answer in `claude.txt` (`key: claude`, "Réponse de Claude."), aligned with the older copies' keys where the build found
    a clash. 1,403 of 1,411 keyed. Left without one (no proposition looks right, or the options are cut): he-um6-2018 15,
    hd-embryo 20, hd-histo 11, he-um6-blanc2023 6, he-2020 4, he-um6-2019 8, am-um6-blanc 16, oc-2026-01 24. The build still
    prints key conflicts between copies: some are different questions with the same options (intra- vs extra-orales, liant
    plâtre vs phosphate, provisoires vs modèles), the others are students' corrections that disagree (OR15/OR126, PF3/PF22,
    PF8/PF69/PF106/PF127, PF29, PF32, PF35): show Abi before changing them.
  - French interface: a semester with `"lang": "fr"` in `semesters.json` (only `fmd2-s3`) gets `src/i18n/fr.json` (`FR` in
    `template.html`, the `fr` block after `DENT`): every text node, `title`, `aria-label`, `placeholder` and `alt` the page
    shows goes through it as it lands (a MutationObserver): exact sentences, then patterns (`^…$`, `{{n}}` = group n
    translated too) for texts built from numbers, dates and names, then day and month names and `1,411` → `1 411`. The page's
    code stays English; questions are French and match nothing. Edit `src/i18n/exact*.py` and rerun `src/i18n/build_fr.py`.
    `src/tests/fr_crawl.js` walks the dental page's screens and prints what's still English (`window.__frMiss`): run it after
    adding a feature. `<html lang="fr">` on that page.
  - Fixed on the way: exam mode bounced back home on any page with no quest (`renderExam`: only a quest exam needs one).
- 15 December 2026 (Abi: "put the normal gothic theme for them"): no Christmas on the dental page. `XMAS_LIVE = !DENT`, `canWear('xmas')`
  is false there (the Labubu account too; only `window.__xmasTest`), and the theme list hides it (`gift: DENT`). A saved `xmas`
  look falls back to the gothic there; medicine pages are unchanged.
- 15 December 2026, night (Abi shared the "S3" folder of the UM6SS dental students' bureau, 2017–2019 papers): three MCQ papers
  added (74 questions, 1,485 in all): `atc-um6-2018` Anatomie tête et cou final 2017–2018 (44; Q2's figure is missing, left out)
  → EA-02; `cd-um6-cc2018` Croissance et développement CC 2017–2018 (25; Q20 and Q21 are the same question, as printed) → EA-01;
  `hcc-um6-2018` 1er contrôle d'histologie 2017–2018 (5) with its corrigé, whose grid kept only how many answers each question
  has: Claude's keys fit those counts, and its Q5 made `he-cc2019` Q5 ABCE. All `key: claude`. Already in: the histo-embryo
  final and the écosystème final 2017–2018. Open questions only: physiology, pathology, prothèse conjointe, OC, materials,
  dental anatomy (2017–18 and Lautrou 2018–19). Info médicale 2017–18 (27 MCQs) and Anglais left out: no UM6SS S3 module.
  The "Fiches" folders are course notes; the two "Questions Écosystème" files are open questions.

## Weak spots: taken out (Abi, 21 November 2026)

- "Nobody uses it and it's taking performance": the weak spots page, each lecture's diagnostic, its homepage card, the
  stars toward a diagnostic under the verdict, "This exam unlocked a diagnostic", the session end's "toward its
  diagnostic", the "Your instinct" line, the top menu and module buttons, and their styles are gone (test weak.js too).
  An old saved view on them lands on the homepage.
- Kept: `DIAG` (each module's lectures, for "By lecture", lecture exams and exam results), `S.clean` (first tries and
  exam answers; one tick too many reads it; no drills any more, so a clean try is only the first), `S.sure` and the Sure /
  Not sure picker with its verdict line, and `diagState` only for the old Codex rule.
- A lecture row's button on the right is now the lecture as a timed exam (`data-exam-lec`, scope `topic`, the hourglass
  and best mark like a set row), the only way in to lecture exams since the diagnostic page went.
- Codex is now 15/20 or more on a lecture exam (`bestLectureExam`, from `S.examLog`); whoever had a lecture at Solid on
  its old diagnostic keeps it (`oldDiagSolid`, worked out from `S.clean` only when the themes are shown).

## Diagnostic (Abi, 28 December 2026; built 29 December: "go ahead do the other two")

- `S.view = 'scan'`, the "diagnostic" block in `template.html` (`dx*`), for everyone, every medicine module with 3+ lectures (not the dental
  page: its French isn't written). In from the module page's card (`dxCardHTML`) and a button on the homepage's recent card.
- Random questions lecture by lecture (course order, off-the-final lectures left out, one per constellation, unseen first), `DX_MS` 1 minute
  covering all tries. A miss shakes the card, clears the picks and says only "Something's wrong" or "Something's missing"; after
  `DX_TRIES` (3) or when time is up the answer and its explanations show and wait. Right moves on by itself. Only the first try counts:
  2 of 2 = you know it, 0 of 2 = weak, else up to `DX_MAX` (4): half or more right = shaky, less = weak; a lecture with one question =
  too few to judge (`dxState`). The clock stops when the question isn't on screen; the place and time left are kept.
- `S.dx[module]` = {ls, i, log {lecture: [{q, ok, t, end}]}, cur, at, fin}, this device only, apart from practice answers (doesn't
  touch progress, Mistakes or class stats). Reset clears it. Results: the module as a constellation (gold / flickering orange / red),
  "Start with these N lectures" (weakest first), every lecture practisable; Back returns to the results (`from: 'scan'`).
- PostHog: `diagnostic_started`, `diagnostic_finished`, `diagnostic_lecture` (module only). Test: dx.js.

## Professor on each question, and each professor's repeat rate (Abi, 28 December 2026)

- First part done 29 December 2026 (Abi: "tag every question with its professor"): `src/profs.json` (rules, see its `about`), the build
  sets `pr` on each question (index into `bank.profs.n`): 921 of 1,640 tagged. By lecture and year, by exam blocks (respiratory final Q29-50 and mock
  Q15-26 Dr Bencheqroun; cardio final Q26-35 Pr Benouna, Q36-50 Pr Benyoussef; mock Q16-25), by whole set, D283 by hand. Untagged: the
  collected and "Professor's questions" sets, 2020-2021, and 12 in dated exams (hepatitis B and E, GI bleeding, malabsorption of 2025-2026;
  STIs and pruritus of the dermatology mock). Stomach and esophageal cancer say "Pr Bouziane or Pr Benammi". The card's "Likely asked by ..." shows only to the
  Labubu account until Abi says the class can see it: then `see: "all"` in profs.json (the names are in the page's source either way).
  A new exam set needs a block there if two professors share a lecture. Test: prof.js.
- Tag each question with the professor who asked it. The exams don't name authors: go by the lecture and the year (who taught
  that lecture that year), so the tag is "likely". `lectures.json` has this year's professor (`by`); last year's is only partly
  in `was`, the rest is in its git history before 13 December 2026 (e.g. gastritis was Pr Bahlaoui, achalasia and digestive TB
  Pr Khannoussi). Unknown for last year: hepatitis B and E, GI bleeding, malabsorption. Shared: stomach and esophageal cancer
  (Pr Benammi and Pr Bouziane). Questions with no year ("Professor's questions", collected ones) stay untagged unless known.
- Repeat rate built 29 December 2026: the build's `rates` (`bank.profs.rates`, printed as "repeats ..."), "Who reuses their questions" on each
  module page (`ratesHTML`), Labubu account only like the names. Asked before = same `repeats.json` cluster in an older dated exam or in an undated
  professors' list; "almost the same wording" = stems 90% alike. Read by hand first; five missed links joined (D260, D262, R277, S273, S284).
  Digestive surgery: 23 of 25 of last year's final had been asked (6 in that year's midterm or mock, the rest in "Professor's questions"),
  this year's midterm 0 of 18, mock 11 of 12. Bouziane and Benammi are one row (`together` in profs.json).
- Repeat rate per professor: of the questions they asked in one exam, how many came back in a later one (word for word or the same
  idea, counted apart), midterm to final, mock to final and year to year. From `repeats.json`, checked by hand; always show the
  counts next to the %, since most professors have few questions. Only questions the same professor could ask again count.
- Asked, not answered yet: does the class see the tags and rates, or only the Labubu account?

## Accounts (Firebase)

- Exam mode needs an account (Abi's choice, October 2026); practising questions, search, lectures
  and the update log stay open to guests. Quests needed one too until 26 November 2026, when Abi opened them to guests:
  no gate in `startQuest` / `questGo`, no padlock on their buttons, and a quest session isn't a `lockedView`. `acct.gate(reason, then)` at the top of `openExam`, `startQuest`, `questGo`: a guest gets the sheet with the reason, and once signed in and
  named, what they clicked. Padlocks (`ICON.lock`, `lockMark()`) replace the icons on those buttons for guests; `render`
  sends a guest away from those screens (`lockedView`). Only on GitHub Pages: elsewhere (claude.ai, the tests) nothing
  is locked (`acct.member()` is true). `window.__acctTest` turns accounts on in account.js.
- Sign in with Google, or email + password (Abi switched on those two, not email links): sign in, create an account,
  forgot password. Abi's Firebase project `labubu-s-den` (free Spark plan); SDK 12.19.0 from gstatic with `import()`, only
  when the sheet opens or on load for someone signed in on this device (`efm3-acct`; `efm3-acct-name` for the label).
- Names: one per person. After signing in, someone without a name picks one (Google's first name suggested; the sign-up
  form's name is tried first). `canon`: capitals, accents, spaces, dots, dashes, apostrophes and doubled letters don't
  count, so "a.bii-M" = "Abi M."; letters only, 2 to 24. Firestore `names/{key}` = `{uid, name}`; claiming is one batch
  (new name doc, old one deleted, `users/{uid}` name + key). Changeable in the sheet ("Change it").
- Firestore `users/{uid}`: `name`, `key`, `answered` (checked answers, for Abi to see who's active), `t`, and `s`
  = JSON of the synced entries (`SYNCED`: answers, first, clean, seals, examLog, marks...) with `stamps`. Abi sees everyone in
  the Firebase console: Authentication > Users (with their emails), and Firestore > Data (`users`, `names`). Since 12 November
  2026 the doc keeps no copy of the email (Abi: collect less); each push deletes an old `email` field.
- Sync: `save()` stamps every changed or deleted entry (`S.stamps`, `stamp`/`flatSync`). Between devices, per entry
  the newest change wins, deletions included (a reset or Try again isn't undone by another device); entries without
  times on either side add up (`take`). Pushing is a transaction (read, merge, write) 15 s after a change, at least every
  90 s while busy, and when the page hides; `onSnapshot` brings other devices' changes in live (re-render unless in an
  exam or typing).
- Rules Abi pasted in Firestore: a user reads/writes/deletes only their own `users` doc (`s` a string under 900 kB; if
  it has a `key`, `names/{key}` must be theirs); `names` docs: any signed-in user can read one, create one for
  themselves only if it doesn't exist (key `[a-z]{2,24}`), update or delete only their own.
- Sure / not sure and the moon are open to guests. The game parts sync like the rest (`sure`, `moon` in `SYNCED`;
  `comets` stays there, unused).
- 26 November 2026, an S3 user got "this name is taken" for every name: outside S5 the sync writes only its own field
  (`s_efm2s3`), so a new account's `users` doc never got an `s`, and Abi's rules (which want `s`) refused the naming batch;
  any refusal was shown as "taken". Now `claim` adds `s: '{}'` when the doc doesn't exist yet (outside S5 only), and says
  "taken" only if someone else really holds the name; else it says the database refused it and sends `page_error`. The
  semesters' own fields (`s_efm1s1`, `s_efm2s3`) still need Abi's rules to allow them, or S1/S3 progress won't sync.
- Signed in: Sign out, Delete my data (the doc and the name, then the account; if Firebase wants a fresh sign-in, the
  data goes and they're told to sign in and delete again). Top bar: the word on wide screens, a 34 px square on phones.

## Tonight: taken out (Abi, 12 December 2026)

- The Tonight card and the moon went (Abi chose to drop the moon too): `moonTick` only counts the day's questions for the
  class sky (`S.days`); `S.moon` stays in the state and `SYNCED` so old saves load, and a full moon earned before still
  gives the Blood moon. The Blood moon's requirement now reads "Play your first duel". Marked questions are practised from
  their module page. Sure / not sure stays. tonight.js was removed. What follows is how it worked.

## Tonight: sure / not sure and the moon (before 12 December 2026)

- Two study habits, explained in the comment block "tonight" in `template.html`. Sure / not sure: an optional pick
  before checking, with a line under the verdict (first tries go to `S.sure`; its "Your instinct" line went with the
  weak spots).
- Comets (a missed question coming back the next day, then after 3, 7 and 14 days) were taken out on 28 October 2026
  (Abi: "remove the comet stuff"): no verdict line, no Tonight half, no "Catch its N comets" on a diagnostic, nothing at
  the end of a session, exams make none. `S.comets` stays in the state and `SYNCED` so old saves load; nothing reads it.
  - The moon: a night counts once `MOON_DAY` (5) different questions are checked that day; it grows to full at
  `MOON_FULL` (14) nights, and a night off only pauses it (`S.moon`). The "Tonight" card on the homepage (after the
  quest) shows the moon and the marked questions. Tests: tonight.js, weak.js.

## One tick too many (Abi, 28 October 2026)

- `tickHabit()` reads the last `TICK_N` (40) clean tries with picks (`S.clean[id].s`) and counts the ones lost to an extra
  tick: some right answers ticked plus a wrong one, where leaving the wrong one out would have scored on the exam's rule
  (`examPoints(q, hit) > 0`). The habit is on with 15+ tries, `TICK_MIN` (4)+ such questions, at least a fifth of the
  wrong ones, and 1.5+ points out of 20 lost (`mark` vs `without`).
- The Labubu says so (`alive.svg('say')`, live eyes): a speech bubble (`tickSay`, `.lb-say`) 0.7 s after a practice
  question lost that way, at most every 6 hours (`efm3-tick-pop`; `window.__tickTest` skips the gap), naming the right
  letters and the extra one, with the numbers and the tip; "Got it", Next or leaving the question closes it. On wide
  screens it sits in the left margin so the verdict stays visible. And a homepage card after the quest (`tickCardHTML`,
  "One tick too many") for 24 hours from the first time the habit shows (`efm3-tick-home`), at most once a week, with
  "Redo those N" (`tickPractise`, a fresh session of exactly those) and "Got it" (`tickGone`). Guests too; this device
  only. Test: tick.js.

## Themes (cosmetics, "looks" in the code)

- Earned with real study milestones (Abi's choice), never by volume: Codex = 15/20 or more on a lecture exam (`SOLID`,
  `bestLectureExam`; the old diagnostic rule still counts for those who earned it, `oldDiagSolid`); Blood moon = a first full moon (`S.moon.full`) or a first duel; Golden phase = a golden exam, 16/20
  or more in exam mode on 20 questions or more (`GOLD_MARK`, `GOLD_N`, from `S.examLog`). `themeGoal(id)` gives done,
  progress, the requirement and where you are. Wearing needs an account (`canWear`: signed in, or not on GitHub
  Pages); the account named Labubu (`LOOKS_FOR`, Abi's) has every theme. A theme not earned is never worn, even if
  saved on the device.
- The homepage's "Themes" section (`themesSectionHTML`, after the duels) and the account sheet
  (`themeListHTML(true)`) list them: worn, Wear it, or locked with its requirement, progress line and bar. Tapping a
  locked theme previews it for 6 s (`preview`), guests too; guests get a Sign in button. A newly earned theme is
  announced once per device by a toast on the homepage (`noticeUnlocks`, `S.themesSeen`).
- To add a theme: its tokens and pieces like the two below, an entry in `THEMES` and `LOOK_NIGHT`, and a case in
  `themeGoal`.
- Gifts from the Labubu (`GIFTS` in `template.html`, Abi's call each time): a letter to one account, by its name key
  (`canon`, so lookalikes count; only that account holds the name), with themes it can wear without the requirement
  ("A gift from the Labubu" under Themes, no unlock toast). The letter opens once on the homepage when signed in
  (`noticeGifts`, `showLetter`; "Wear the … now" wears it with its sound), is marked read in `S.gifts` (synced, so once
  across devices) and can be reread from the account sheet. So far: Amro (the most questions done) and Zeineb (among the
  most), 7 October 2026, the Blood moon. To add one: an entry with a new `id`, `to` (the canon key), `looks`, `date`, `title`, `lines`.
  `lines: []` is a gift with no message ("A gift from the Labubu", no signature). `held: true` = written, not sent: no one
  gets it until Abi says so. Sent 7 October 2026: Nada ("étoile filante" on the Den, `to: 'etoilefilante'`), the Golden
  phase, no message (Abi's wish). Sent 16 October 2026: Linatoon (`to: 'linaton'`, spelling unsure, so it also fits
  Lina Toon, Linnatoon...), the Golden phase, no message. Sent 20 October 2026: Lina L (`to: 'linal'`), the Golden phase, then every theme the same day
  (one letter, `linal-all-2026-10`, replacing the first; not the Birth of Venus), no message (kept as its own entry in
  case she isn't Linatoon). Same day: Labubu's handler (`to: 'labubushandler'`), every theme and the Birth of Venus made for them,
  no message: one letter (`handler-venus-2026-10`, Venus first) that replaced their first one (every theme but Venus). Held: Rayane (`rayane-2026-10`), every theme, thanks for checking the answers against
  the lectures and finding 7 missing questions; Abi will send his name on the Den, then set `to` and drop `held`.
  If the person renames, the gift stays with the old name: change `to`. Test: gift.js.
- The secret code (Abi, 21 October 2026, a Steins;Gate reference): typing "El Psy Kongroo" in the search (any case,
  spaces or punctuation; only its hash is in the page, `secretCode`) unlocks every theme for good, the ones to come and
  the given ones (the Birth of Venus) too: `S.unlocks.psy` (synced, untouched by Reset), read by `canWear`. The search
  clears, a toast, a seal and a big shooting star (`elPsyKongroo`); a guest is told to sign in. Test: gift.js.
- A second code (Abi, 21 October 2026): "RedaReda" in the search swaps the Birth of Venus painting for Reda's photo
  (`img/reda.webp`; Abi confirmed he agreed to it being on the Den), on that device only (`efm3-reda`, `data-reda` on
  `<html>`); typed again, the painting comes back. The title then reads "Reda's Den", typewritten in matte bronze
  (`REDA_TITLE`, read by `titleLook`), resolving again when the code is typed. Its own geometry and mask (his face stays clear), and the intro uses it too.
  Only its hash is in the page (`secretCode(q, 8, ...)`, `redaSwap`). Test: gift.js.
- The pick is kept in `efm3-look` and in her account (`look` on `users/{uid}`); `<html data-look="blood">` switches it.
- Each theme changes everything, not just colours: its own typefaces (`LOOK_FONTS`, loaded from Google Fonts the first
  time it's worn; the test copy has them locally from @fontsource), its own title (`TITLE_LOOKS`, `shadeTitle`: the
  pixel title in the theme's face, coloured pixel by pixel), cards, buttons, answer feedback, sounds (`THEME_SOUND`).
- Blood moon (`:root[data-look="blood"]` in gothic.css), a vampire's library at the eclipse: Grenze Gotisch (blackletter)
  headings and Crimson Pro for reading; the title in blackletter, bone turning to blood, with pixel drips; black velvet
  cards with a crimson rule and gothic corner brackets; an eclipse glow behind the stars; bat marks on the labels;
  a blackletter initial on each question; a wrong pick bleeds (two drips), right ones glow candle-gold (right is gold,
  wrong scarlet, half lilac, so red never means right); a right answer plays a pipe organ chord (`organ`). On the
  homepage: the moon (`bloodMoon()`, `.bm`) in the astrolabe, castles and trees with flickering windows
  (`bloodLandHTML`), bats every 32 s (`batsHTML`; none with reduced motion). In the intro: the moon big behind the
  picker, shrinking into the homepage's (`MS` → `ME`), nine bats after the falling star (`drawBat`), the `bats` sound.
- Codex (`:root[data-look="codex"]`), an illuminated manuscript on a candlelit desk: IM Fell English for headings,
  EB Garamond (italic for labels), UnifrakturMaguntia for the motto's initial. The homepage is a folio: parchment
  ruled in gold and vermilion with quatrefoils in the corners, the title in gold leaf outlined in ink with a vermilion
  shadow, the astrolabe in brown ink over the gilded halo (`goldHalo()`), and at its foot the motto "Hic locus est ubi
  mors gaudet succurrere vitae" with a lapis initial, a snail crawling the rule (a manuscript drollery), Florence in
  ink (`codexStripHTML`). Every `.plate` is a parchment leaf (`--parchment`) written in iron-gall ink (the plate scope
  redefines the colour tokens), with a deckled edge (`clip-path: var(--deckle)`, made once by `deckle()`; not on the
  question card or the account sheet). First letters of headings are rubricated, the intro has an illuminated initial
  (gold Fell on lapis), question stems a vermilion initial, answer letters in red. Sounds: a handbell for a right
  answer, a page turned for the next question; a church bell in the intro, where the halo plays the moon's part.
  No real paintings yet (the art hosts are blocked from Claude's workspace); Abi can send public-domain ones.
- Golden phase (`:root[data-look="klimt"]`), made for a friend of Abi's who loves Klimt's The Kiss (and money): the one
  light theme. Abi asked for it light, with the painting a main part of the background, and a more beautiful title.
  The lovers, cut out of the painting's dark ground (`img/klimt-kiss.webp`, made by `src/pipeline/klimt_cut.py` from
  her photo; public domain, Klimt 1908), are a fixed layer behind every screen (`.km-bg`, its image set in CSS so it's
  only fetched when worn): full on the right of the homepage, fading to a watermark as you scroll (`kmScroll`,
  `--km-scroll`), half beside the questions. Ivory ground flecked with gold leaf (`--flecks`; the starfield's stars in
  gold, `--star-pal`); Playfair Display for the title and headings, Jost to read; the title drawn smooth in hammered
  gold leaf once it resolves (`leaf`, `leafText`, `LEAF`; `span` keeps it to the left two thirds). Cards are ivory with
  a band of his mosaic on top (`--mosaic`) and a gold spiral over the question card (`--spiral`); answers are gold
  coins, flipped when picked, shining when right, tarnished when wrong (right is green, wrong poppy red, half cobalt,
  the meadow's colours). On the homepage the facts and the quest move to the left, a meadow of colour dabs runs under
  the hero (`meadowHTML`) and gold leaf drifts down (`leavesHTML`). The intro still looks up into the night (its words
  keep night colours, `--intro-ink`; the picker's tokens are scoped dark): the painting hangs dim behind the picker,
  lights up as the gold star falls shedding leaf (`drawLeaf`), and lands in its place on the page. Sounds: `coins` (a
  right answer), `brush` (the next question), `shimmer` (the intro). The disc is a gold coin with his spirals (`goldCoin`).
- Birth of Venus (`:root[data-look="venus"]`), made for Labubu's handler (20 October 2026), a theme only ever given:
  `gift: true` in `THEMES`, so the list only shows it to those who can wear it (the Labubu and its gift's holder), and
  `themeGoal` never grants it. Abi asked for baby blue as the main colour, light, the title in gold, and swans. Botticelli's
  painting (about 1485, public domain; `img/venus.webp`, 1280×804 from her image) is a fixed layer behind every screen
  (`.vn-bg`, Venus at 70% across the screen, Zephyr's side and the top fading by a mask; full on the homepage, fading
  as you scroll like the Golden phase, `BG_OF`, `--km-scroll`; faint elsewhere). Cormorant Garamond for display, Alegreya
  to read, Alegreya Sans for labels; the title (Abi, 21 October: cuter, no shadow, a typewriter face, bronze
  not metallic) in Special Elite, matte bronze, each letter struck a little off its line, the ink a touch uneven
  (`lapis`, `lapisText`, `LAPIS`: the names stayed from its first, blue version). Gold accents (Abi, 21 October): the main buttons gold, the others rimmed in gold, the
  stronger hairlines, card edges, labels and the nav underline. Cards white-blue under a band of
  Botticelli's v-shaped waves (`--waves`), a shell over the question card, roses on the labels; answers are pearls (right
  green, wrong rose-crimson, half gold). On the homepage roses blow in from the left (`rosesHTML`) and under the hero the
  sea (`seaHTML`): v-waves, bulrushes, five swans gliding up and down it at different depths, a pair among them, turning at
  the ends (`.vn-swim` / `.vn-turn`, CSS only; still and spread out with reduced motion, `--rx`/`--ry`); tap one and it
  ruffles, with a ring on the water and a drop (`ripple`). The disc is her scallop shell with a pearl (`venusShell`).
  Sounds: `harp` (right), `wave` (next question), `surf` (the intro), levels checked A-weighted against coins/brush/shimmer.
  The intro: the painting hangs dim in the night behind the picker, lights up as the star falls shedding rose petals
  (`drawPetal`), and lands in its place; the day's ground (`.paper`) waits until it lands. The real moon is hidden on it.
- Water lilies (`:root[data-look="monet"]`, Abi, 21 October 2026: cutesy, the painting's colours, the Venus title's
  face), also only ever given (`gift: true`; for now only the Labubu and the secret code have it, no gift sent yet).
  Monet's pond (about 1916–1919, public domain; `img/monet.webp`, 1200×899 from her image) covers every screen (`.ml-bg`,
  sized to the painting and centred so the intro lands on it; a lilac veil fixed to the screen on the left, top and
  bottom under the words; fades as you scroll, `BG_OF`). Quicksand for display, Nunito to read; the title in calligraphy
  (Great Vibes, Abi) in periwinkle (`pal`, `joined` in `TITLE_LOOKS`, read by `lapisText`); cards under a band of lily pads
  (`--padband`), a lily over the question card; round gold buttons (Abi: gold, not pink); answers turn into a notched lily pad when picked,
  a pink bloom's glow when right (wrong raspberry, half ochre). On the homepage (`pondHTML`) lily pads drift on the water,
  some in flower, seen at a slant, rings spreading round them, and free ripples here and there (CSS only); tap a pad: it
  bobs, rings, a drop (`ripple`). Disc: a round of the pond (`monetPond`). Sounds: `kalimba` (right), `ripple` (next
  question), `surf` (intro, with rose-pink petals from the star like Venus's).
- Venus, aged (Abi, 21 October 2026: a Renaissance feel, not modern): the painting under old varnish (`.vn-bg` sepia filter
  and a noise layer), browned page edges, cards like old ivory paper in a ruled frame with square corners; in practice,
  exams and the end of a session (`body[data-view=quiz|exam|done]`) every card is parchment (`--vn-parch`, deckled with
  `--deckle` like the Codex, not the question card), written in sepia ink (the plate scope redefines the colour tokens).
  The question card is rolled like a scroll (Abi: rolling, not folding): a parchment rod wider than the sheet at its top
  (`::after`, the shell on it) and bottom (`::before`), lit on top, the paper's spiral showing at each end, the sheet's
  sides shaded as if curling; the answer letters are pearls, and rose petals lie
  on the card and around the page (`.paper::after`, not on phones).
  No red anywhere in Venus (Abi): wrong is a dark pink (`--wrong`), with dusty pink (`--dust`) and bronze (`--bronze`)
  accents on the parchment: option and button edges in bronze, dusty pink hovers and picks, a bronze and pink frame.
- Water lilies, homepage only (Abi, 21 October 2026): everything in an easy calligraphy, Dancing Script (the font tokens
  change on `body[data-view="home"]`, text 8% larger), the title in Great Vibes. Venus had the same for a few hours, then
  (Abi, same day) the typewriter everywhere instead: Special Elite for every text on every screen and for the title
  (bronze, letters struck off their line), Reda's Den included; no italic or bold asked of it, text 4% smaller.
  The text is a dark dusty pink instead of navy or sepia black (Abi, same day: `--ink` tokens in the venus block and its parchment scope).
- Frutiger aero (`:root[data-look="aero"]`, named so by Abi; "Glass sky" for its first hour; Abi, 22 October 2026: a JoJolion / Gappy theme, Frutiger Aero "after Windows 7",
  not cartoony; a first bubbly, sailor-striped, goldfish-and-katakana version was dropped the same hour as too cartoony).
  Only ever given (`gift: true`) for now. A deep blue wallpaper with ribbons of light breathing and a few bubbles climbing
  over every screen (`.ae-sky`, static markup at the top of the page); every `.plate` a window: white inside, a 7 px frosted
  blue glass frame with a gloss on its top edge, dark ink (the plate scope redefines the tokens; outside, the ink is white
  with a soft shadow like desktop icons); the top nav and the quiz bar are glass taskbars; Windows 7 buttons (blue lit
  primary, glass on the wallpaper, grey inside a window); answers are painted bubbles (pale; deep blue picked, green right, red wrong);
  every bubble is watercolour, painted in code pixel by pixel (`wcBubble`, Abi: "more aesthetic, more artsy": a wash
  mottled wet-in-wet with value noise, its colour drifting between two pigments, a pale patch lifted toward the light with a
  crisp edge, pigment pooled dark at the rim, granulation, a thin white paper edge; no gloss; Abi wanted "painted bubbles" like a picture she liked, not that picture),
  made once when the look is worn (`wcPaint`, CSS `--wc0`…`--wc5`, `--wcL`, `--wcD`, `--wcG`, `--wcR`);
  Open Sans, upright, light headings; the title thin white letters with a blue glow (`gloss`, `glossText`). On the
  homepage a bloom of light, bubbles to pop (`.ae-bub`, `pop` sound) and no disc (a cluster of painted bubbles there was taken out the same day: Abi
  didn't like it; `aeroBubble` is now one bubble, only the theme list's picture); in the intro the star falls alone, leaving
  bubbles behind it (`drawBubble`). Sounds: `bubbles` (right), `bloop` (next), `fizz` (intro).
  No JoJo art in it: Abi's pictures were Araki's official art and other people's edits, and can't go on the Den. The
  slot for a fanart she has the artist's yes for is `.ae-bg` (a fixed layer on the right, `--ae-wall` and `data-ae-wall`);
  the Labubu stays the logo until she draws a Soft & Wet head herself.
- Externe Evil (`:root[data-look="evil"]`, Abi, 3 November 2026; the name is a pun on Resident Evil, they're externs). Only
  ever given (`gift: true`): the Labubu and the El Psy Kongroo code. Abi showed Resident Evil Village wallpapers, its logo
  and a fan font: none of that is on the Den (Capcom's art and mark). Instead a scene painted in code (`evil` in
  `template.html`, before the accounts block): a castle of spires on its crag in the fog, far mountains, rows of pines, a
  chapel spire, a snowy slope with dead brush, a bare tree leaning in and brush on the right; a phone gets its own
  composition (castle centred, tree low on the left). `.ev-bg` holds the painting (made once per size, kept when only the
  height grows, for phone address bars), `.ev-air` the snow and the fog drifting through the valley (rAF only while worn
  and the page shows; still with reduced motion). `.paper` is a dark veil under the words, heavier off the homepage.
  The title (Abi chose it from a mockup: "perfect"): one line, `LABUBU’S DEN`, Cinzel 700, bone white with the first
  letter of each word in blood red (`initials`), worn like old paint (`decayText`: pits, scratches and grime where a
  coarse field says, seeded so it's always the same wear). No cracked condensed letters: that's the game's logo.
  Menus from the game's options screen: every card, button and answer a dark see-through row (frosted, hairline,
  square); hover or a pick = lighter with a thin bright outline; the main button has a red mark on its left. Barlow
  everywhere else (Cinzel's lowercase are small caps, and Abi finds caps hard to read). Right = cold silver-blue glow,
  wrong = red with a red bar, half = lantern amber. The stars, the real moon and the astrolabe are hidden. Intro: the
  star falls through the night, no disc, the `wind` sound (a far bell tolls once); the scene fades in as it lands.
  Sounds: `knell` (right, a bell in the fog with a smaller one a fifth above), `creak` (next question, a door), levels
  checked against harp/ripple/surf. Theme list picture: the castle cropped from a full-size scene (`evil.disc`).
  Given to Narjis on 3 November 2026 (`narjis-evil-2026-11`, `to: 'narjis'`, no message; Abi wasn't sure of the spelling).
- Christmas (`:root[data-look="xmas"]`, Abi, 7 December 2026). `XMAS_LIVE`: false makes the gothic the default again and
  leaves Christmas only to the Labubu account (it was off for an hour that night while bugs were fixed); true now. When live, the other themes stay a
  tap away under Themes. `DEFAULT_LOOK` in the account module; everyone was switched to it once (`efm3-xmas-2026`: '1' on the
  device, '2' once the account's `look` was written too). Automated browsers keep the gothic unless `window.__xmasTest`.
  Abi's brief: Black Xmas (a full moon, Santa's sleigh as a silhouette across it) with the tree rising in front of the title
  like her Santa's Shop picture; black and white with Christmas red; Ballet for the title (the closest free face to her
  "Winter Snowflakes" calligraphy; send its real name or file to swap it), Special Elite for every other word; the buttons
  and cards are Externe Evil's menus in crimson (she asked). Built in `xmas` in `template.html` (before the accounts):
  `.xm-bg` (sky, stars, the moon painted at screen resolution, mist), `.xm-air` (snow in three depths, the sleigh: eight
  reindeer galloping, drawn each frame), `.xm-drifts` (snow settling on each `.plate`'s top edge as flakes land; the
  canvases sit on the page, absolute, so they scroll with the cards; a tap on a card with snow shakes it off; lighter
  snow on the question screens and none under the sticky bar), the tree (`img/xmas-tree.webp`, Abi's photo cut out with
  rembg; `XMAS_LIGHTS` = its bulbs, found in the photo, each a twinkling glow; the star at 47.8% / 1.2%, the tip).
  The opening (homepage, once the semester was picked): the sleigh crosses the moon, the title fades in, the tree rises,
  its lights come on with the chime, the star last; a tap, key or scroll ends it. Logo: `img/labubu-santa.svg` (her head
  under a Santa hat that hides both ears, Abi asked). Sounds (her recordings, `snd/x*.mp3`, levelled to the others):
  `xclink` (picking: 4 takes at different pitches, the option's note tints it), `xstep` (next), `xjingle` (right),
  `xwrong`, `xchime` (the tree), `xsleigh` (the opening). Ambience: `xfire`, a seamless Web Audio loop from the first tap
  (the sleigh bells loop `xbells` was taken out on 8 December, Abi); the button at the bottom left goes fireplace, off (`efm3-xmas-amb`; hidden on phones while
  practising). Every button has a Christmas voice (THEME_SOUND.xmas: baubles for picks and switches, steps for screens,
  `xpaper` for sheets and resets, `xsoft` bells at the end). The first sound (8 December 2026, Abi: on a phone it started silent, then the
  ambience button jumped to the sleigh bells): the first tap anywhere (`touchend` / `click` / a key: iPhones don't unlock
  sound on `pointerdown`) plays the laugh (`laughNow`, where the sleigh is if the opening still flies) and the fireplace
  fades in under it 2.8 s later; the ambience button's first press starts what it shows instead of moving on. Leaving the app or the tab
  cuts the loop dead (`amb.hide`: gain 0, source stopped, context suspended; listeners always on: `visibilitychange`,
  `pagehide`, `freeze`, `blur` on touch devices, and a 1 s check of `document.hidden`; Abi: the fireplace kept playing, and
  suspending alone didn't stop it on her phone) and coming back starts it afresh with its fade-in.
  App icons for Christmas: `src/pipeline/app_icons_xmas.js` (the Santa Labubu on the night); `app_icons.js` puts the plain
  ones back after Christmas. The opening holds the page (`.xm-block`, `xm-lock`): it can't
  be skipped (Abi), but only the first time in a day (`efm3-xmas-day`); later visits get the title written in and the
  tree rising (`short`, 4.5 s, nothing held). The tree sways a little, glows warm and stands in snow (`.xm-ground`);
  It scrolls with the page (a parallax was tried and taken out the same night, Abi).
  Performance pass (Abi, 9 December 2026: snow, GIFs and animations froze while scrolling on a computer, "not well
  optimised"): no frosted glass anywhere in Christmas (a blur over snow that changes every frame is redone every frame for
  every card; panels are darker gradients lit from above instead); the tree's 197 lights are one canvas (`.xm-lights`,
  `BULBS`, `drawLights` in the snow's frame, 30 a second, only while the tree is on screen), not DOM bulbs whose animated
  filter and blend repainted the whole tree every frame; the snow and the drifts at 1.25× / 1.5× at most; cards measured
  every 6th frame (4th on phones) and moved with the scroll in between, at once after a change (`remeasure`); no glints
  while scrolling; the main button's breathing is a composited glow (`xm-cta`), not an animated box-shadow (which hid its
  red mark); the cursor's sheen without blend; the snow pool under the tree still.
  Phones only (`LITE`: a coarse pointer or under 700 px; Abi: "laggy on phone", the homepage; computers unchanged): snow at
  30 frames a second on a 1.25× canvas with fewer flakes, cards measured every 4th frame (the scroll in between), half the
  tree's lights, and in CSS no frosted glass, no text shadows, lights that only fade, no sway, no animated glow in the snow. Draft first published as a claude.ai artifact ("Labubu's Den Christmas draft").
- Aurora (Abi, 29 December 2026: "dreamy and awe striking", "only appear in the answering mcqs screen", then "a mix of these", three
  pictures: a gold-dusted ribbon, silver-blue silk curtains, needles of light falling from the zenith): Christmas only, `aurora` inside `xmas`,
  canvas `.xm-aur`, on (`html.xm-aurora`) only in practice, a running exam and the diagnostic's questions; nothing is drawn elsewhere.
  WebGL: `AU_PLAN` draws the curtains seen from above into a texture (bearing by 1/distance), `AU_SKY` looks up at them along each line of
  sight and adds two side ribbons, `AU_DUST_V/F` the dots on their own sharp canvas `.xm-gold` (second WebGL context):
  pin-prick stars in clumps, amber ones with a halo, gold in short threads lying along the ribbons' `path` (Abi, on the first picture: "the
  filter it has and the little dots ... i want the same"). The filter = never-black slate, indigo and plum in `AU_SKY`, warm brown by the gold,
  `.grain` at .12. A surge about every 67 s. 0.62x size, 30 frames a second (25 on
  phones), a smaller picture if the machine is late, one still frame with reduced motion, the old look with no WebGL. `window.__auroraT` /
  `__auroraS` freeze time and surge. Off switch (Abi, same night): `.xm-aub`, bottom left beside the ambience button (under the question on phones), `efm3-aurora` = off on this device; PostHog `aurora_switched`. Test: aurora.js.
- `src/tests/review_looks.js [blood|codex|klimt|venus|monet|aero|evil]` takes screenshots of each theme (home, cards, a module, a wrong answer,
  a phone) for a design review.
- Each look's disc is painted once (`discURL`, `discPaint`); `LOOK_NIGHT` lists the looks and their theme colour.
  Test: looks.js.

## New Year's Eve (Abi, 31 December 2026)

- `ny` in `template.html` (before the lightbox), styles at the end of `gothic.css`. All of 31 December (the device's clock) the homepage
  counts down to midnight: in Christmas inside the moon, painted bigger that day (`scene`, `nyOn()`; `.ny-moon` sits on `xmas.moonAt()` and fades with the
  scroll); in the astrolabe, the eclipse, the halo (gothic, Blood moon, Codex, wide screens); a big line above the title elsewhere and on
  phones, where the caption was. The last minute shows seconds only; on 1 January it reads 2027. From the 2nd everything is as before.
- At midnight, or on the first homepage visit of 1 January, once per device (`efm3-ny-2027`): the page fades, fireworks in the theme's colours write
  2027 (`show`: two canvases, trails and digits), then "N questions answered in 2026" (`count`: each question once, S5 and the other semesters,
  nothing first answered after midnight) and a line of motivation with the days to the next final. No number at zero. Never over a question, an
  exam, a sheet or an opening. French on the dental page. Reduced motion: a still picture. Automated browsers only with `window.__nyTest`
  (`__nyOff` shifts the time). Test: newyear.js. For another year change `T0`, `KEY`, `nyOn` and the 2027 / 2026 in the words.

## The class (social)

- How the class did: every member's first tries (`S.first`) are counted once per question and person (`S.statSent`,
  synced) into Firestore `stats/{module}` = {canon id: {n, r}} with `increment`, sent at most every 5 minutes and when
  the page hides (`classSync`). After checking a question, a line under the verdict says "N% of the class got this right
  on their first try" once there are `CLASS_MIN` (10) answers (`classLine`; the module's doc is read when a quiz opens,
  at most every 10 minutes). Only for members on GitHub Pages.
- What the class ticked: a first try's picks wait in `S.firstSel` (signed in, this device only) and go up with it as
  `p` (first tries with picks) and `o` {option: times ticked} on the same `stats/{module}` entry, counted on the lead's
  options: a copy whose options come in another order has `om` (from the build: the lead index of each of its options;
  `om: 0` = they don't pair, not counted). They're a write of their own, so the first-try counts never depend on them
  (if Firebase refuses it, `cls.noPicks`). A checked question (and an exam's review) shows each option's share and a thin
  bar once `p` reaches `CLASS_MIN` (`classPicks`, `paintPicks`). No rules change was needed: they're fields of the same
  stats entries. Test: tools.js.
- For the Labubu account only, the sheet's "Class stats" lists the questions under 40% right (10+ answers), worst first,
  and "Go through these" opens them: often a wrong key, to check with Abi's rules for mistakes.
- Also for her only: "Most questions done" (`loadTop`), the 10 accounts with the most checked answers (Firestore query on
  `users` ordered by `answered`), each with its last 7 days (summed from `days` in its `s`) and when it last synced (`t`).
  Rules: only the owner of `names/labubu` may list `users` (limit 50 or under), and `names/labubu` can never be deleted,
  so the name (and this access) can't pass to anyone else; the site never deletes it on a rename or Delete my data.
- The class sky (homepage, after Tonight; `skyHTML`), Abi's design: everyone who checked `SKY_MIN` (10) questions today
  (`S.days`, counted in `moonTick`, synced, kept 21 days; `S.dayT` = when they reached 10) rises into today's sky,
  Firestore `sky/d{day}` = {uid: {nm, c: today's count in steps (`SKY_TIERS`), t: when they rose}}, a few writes a day per
  person (`classSync`). It starts empty every day. In order of arrival, the stars fill real constellations (`SKY_CONS`: the
  Little Bear, whose tail ends at the North Star, then the Great Bear, Cassiopeia, Orion, the Lyre, the Swan, the Lion,
  the Twins, the Scorpion; 65 places, then loose stars; `skyModel` gives each star its place): dashed lines while one
  forms, with its empty places faint, drawn and named once complete. The North Star is the Labubu's: gold, her Labubu
  beside it, always there whether she studied or not. "Hide my star" (`skyHide` on the account, `efm3-sky-hide`). Names
  and counts only, never marks. Guests see the North Star and a sign-in button.
- Since 12 October 2026 (Abi: "alive, sparkly, drag it around, actually beautiful") it's a canvas (`skyView` in the
  account module), drawn in layers by depth: haze, nebulae and the Milky Way with its dust lanes and thousands of faint
  stars (one image made per size and look, `gen`), mid and bright stars that twinkle, the class's stars (bigger, rays from
  20 questions, circling motes from 50), the hills with pines in front. Drag with the mouse (or swipe sideways on a phone,
  `touch-action: pan-y` keeps the page scrolling) to pan; each layer moves by its depth, it glides and comes back inside its
  edges (`PAN`); arrow keys too. It leans toward the pointer, wanders, sways around the North Star; shooting stars.
  The first time it's on screen, today's stars appear one by one (`born`). Colours per look on `.sky-field`: `--sky-star`,
  `--sky-gold`, `--sky-neb` (two tints), `--sky-hill` (far, near). It only animates while on screen and the page shows.
  Reduced motion: drawn still, redrawn on changes and drags. Tooltips (`skyTipHTML`) on hover, on a name under the sky,
  or pinned by a click or tap (Escape or a click elsewhere lets go). `window.__classSky()` says where everything is (tests).
- Live: while the sky is on the page, `watchSky` listens to today's sky doc and today's sparks (`onSnapshot`, a read per
  change; stopped when the page hides or the sky leaves the page; a new day starts a new sky). A newcomer rises from behind
  the hills to their place (the sky turns to them if they're out of view), with a burst, their name and a chime; a
  constellation completed that way draws itself, with a shooting star; a count going up flashes.
- Sparks (Abi's choice, 12 October 2026): tap or click a star, "Send a spark": one per person per night to someone in
  tonight's sky, `sparks/d{day}_{to}_{from}` = {d, to, from, nm, k, t} (`sendSpark`). It flies from your star (or from
  behind the hills) to theirs, for everyone watching; the star's tooltip counts its sparks and gold glints circle it. Sparks
  for you: a toast once per device (`efm3-sparks-seen`) and a line under the sky. Delete my data deletes the sparks you sent
  and got. If the rules refuse the watch, no spark button shows (`cls.noSparks`).
- The account wakes up while the intro plays, when the homepage can't redraw. `caughtUp` remembers it (`behind`: 1 for
  the sky and a letter, 2 when synced data or the look changed) and `acct.afterIntro()` (called by the intro's `finish`)
  catches up; the sky also draws itself in place (`skyUp`), and shows even when syncing failed (state `error`).
  Before this, the sky stayed on "Gathering the stars…" until something redrew the page. Test: sky_intro.js.
- Rules (pasted by Abi; always give her the whole rules file to paste, never a part to replace): `stats` docs readable and
  writable by any signed-in user (under 3000 fields); `sky` docs readable
  by signed-in users, and each user may only write their own star (count 10 to 5000), under their registered name;
  `sparks` docs readable by signed-in users, created once (no update) only by their sender (`from`), with the id
  `{d}_{to}_{from}`, `nm` and `k` matching the sender's `names/{k}`, `t` the server time, to someone else in `sky/{d}`;
  deleted by their sender or recipient. Claude doesn't have the rules file: ask Abi to paste hers before changing it.
- Tests: class.js (it extends account.js's fake Firestore with `increment`, `deleteField`, `setDoc`; the fake also has
  `where` and live queries), sky.js (the canvas: appearing, dragging, rising, sparks, phones, reduced motion, guests).

## Message fireflies (Abi, 3 November 2026)

- Signed-in members write one message (80 characters, `NOTE_MAX`, and/or a GIF) that floats over the homepage masthead as a
  firefly with a cartoon speech bubble (dark charcoal bubble with a glowing edge, two-dot tail, bobbing; not a box and not light: Abi asked). The
  "Write a message" button (a full `.btn`, under the main button) opens the form; the form is `position: fixed`, placed by
  `placePop` under or over the button (the masthead clips with `overflow: hidden`), and the other bubbles fade while it's open
  (`body.ff-writing`). A new message replaces the old one; it fades after 24 h (`NOTE_LIFE`). Hover or tap a bubble: a tab
  under it shows who wrote it, when, a star button (one per person, not on your own) and Delete (own, or any for the Labubu).
  Stars make it sparkle (`NOTE_TIERS` 1/3/6/10: t1 brighter, t2 halo, t3 rays, t4 circling glints). Only `spots().length`
  fly at once, the most starred first. Separate from the who's-here lights (`.fly`); the "N is studying right now" line under
  the main button was taken off the same day (Abi; `hereLineHTML` stays exported, unused).
- GIFs from GIPHY (Instagram's): a "GIF" button in the form, trending then search (`gifSearch`, rating pg, 24 at a time, the next 24
  loaded as the grid scrolls near its end, up to `GIF_MAX` 240; fixed square rows, `grid-auto-rows`), "Powered by
  GIPHY" shown. Only the GIF's id is stored (`gif`, `GIF_ID` letters/digits, checked on every read), the address built from it
  (`gifURL`, 200w, the still `200w_s` with reduced motion). `GIPHY_KEY` in `template.html` is Abi's (3 November 2026, a
  beta key, about 100 searches an hour; empty = no GIF button). The test copy sets `TESTKEY` (mk_test.py) and fakes the API.
- `NOTE_KEEP` keeps a message past 24 h, by name key and dates (Abi's call each time): the Labubu's message of 7 November
  2026 stays until 11 November 13:30 UTC (Abi: "make it stay 4 days"). A new message from her in that window stays too.
- Birth of Venus hides the message fireflies and the button (CSS, `data-look="venus"`; Abi: they spoilt the painting).
- Footer "Messages: on / off" (`efm3-notes-off`, this device; `notesOn`, `setNotes`): off = no message fireflies, no button,
  no reads.
- News sheet "Fireflies with messages" (`NEWS.id` `fireflies-2026-11`): once per device, "Write a message" opens the form (a
  guest is asked to sign in first).
- Who starred it (Abi, 3 November 2026): the tab says "Starred by you, Amro, Nada and 2 more" (`starredBy`, the full list in
  its tooltip); a star is the voter's uid → their name (`isVote`; old `true` stars count as "more").
- Firestore `notes/{uid}` = `{nm, k, txt, gif?, t (server time), up: {voterUid: voter's name}}`, read as one query (newest 80),
  re-read every 20 s while the homepage shows (`notesUp`); no live watch (Spark plan). Delete my data removes the note.
  **Needs Firestore rules** (Abi must paste her current file; return the whole file): signed-in read; create/replace only at
  `notes/{own uid}` with `nm`/`k` matching `names/{k}`, `txt` 0 to 80 chars, `gif` absent or `^[A-Za-z0-9]{5,32}$`, text or
  GIF present, `t == request.time`, `up == {}`; update only to add or remove the voter's own key in `up` (value = their registered name); delete
  by the owner or the owner of `names/labubu`. Until then nothing shows (`nt.no`).
- PostHog events: `firefly_sent` (with `gif`), `firefly_upvoted`, `firefly_deleted`, `messages_switched`. Tests: notes.js,
  news.js.

## Duels and parties (Abi, 12 October 2026)

- 12 December 2026 (Abi: "hide the duels"): the homepage's duels card is hidden (shown only with `window.__duelTest`, which
  duel.js sets). Duel and party buttons stay on exam pages, links and invitations still work.

- A challenge is one exam drawn once (`examDraw`), the same questions in the same order for everyone, graded like exam
  mode. A duel is 2 people with a colour at stake; a party is up to 8, for a ranking, and moves no colours. Played within
  24 hours, each when they like, or live: the maker presses Start now once people are in, everyone's exam starts at the
  same `go` (a 5 s countdown), and each sees how far the others are (`duelRunHTML`, the answered count written every 2 s).
- Made from the challenge sheet (`openChallenge`): from "Challenge someone" on the homepage card (the quest, or the last
  exam scope) or "Duel someone" / "Start a party" on any exam's rules page. People come from tonight's sky, past rivals
  (`S.rivals`) or a name typed (`names/{canon}`). Then a link `#duel-<id>` to copy or share; opening it shows the
  challenge (it needs an account; `openDuel`), with Join while there's room. The people picked get a live invitation
  (a sheet, once per device, `efm3-duel-seen`) and an Accept / Decline row on the card.
- Firestore `duels/{id}` = {by, kind, live, title, what, scope, qids, ms, t, d (its day), until (24 h), ix: [uid@d of
  everyone invited or in], inm: {invited uid: name}, go, p: {uid: {nm, s: in | no, j, at, n, end, pts, n20, used, picks}}}.
  Each player writes only their entry and their own tag; only the maker sets go. Invitations and my challenges of today
  and yesterday come live from one query (`ix` array-contains-any my two tags); older ones by id (`S.duels`, synced).
  Results are regraded from the picks with today's key. A finished duel exam's mark and picks wait in `S.duelSend`
  until the account is awake. The page (`renderDuel`, view `duel`): players ranked, the stake, actions, the link, and
  question by question once you've handed in. Tie: the same mark within a second = a draw.
- The colours of the sky (`COLOURS`: Betelgeuse, Arcturus, Antares, Achernar, Rigel, Vega, Spica; Abi's gold stays the
  Labubu's): `colours/{cid}` = {uid ('' = free), nm, since, duel}. A duel's winner takes the loser's colour if they hold
  none (a free one if the loser had none); a winner who holds one keeps it (defended, `since` renewed) and the loser's
  goes back to the sky. One colour each. Not defended for 7 days, it fades back (`FADE`). Each side writes its own part
  once (`settle`, `S.duelSet`): the loser frees theirs, the winner takes or keeps. A holder's star in the class sky shines
  in that colour (bigger glow and rays, never as bright as the North Star); the card lists who holds what and for how long.
- Rules (in the file Abi pasted on 12 October 2026): duels readable by signed-in users, created by their maker only with
  their own entry, updated by a player only in their own entry and own tag (room checked), `go` by the maker only;
  colours written only by a player of the duel named in the write, for themselves or to free it, and only taken from
  someone who played that duel, a free one, or a faded one.
- The first duel played to the end (handed in; `S.duels[id].h`, synced) is the Labubu's gift: the Blood moon theme
  (`firstDuel()` in `themeGoal('blood')`), with a toast; the news sheet says so.
- Test: duel.js (the fake Firestore has `arrayUnion` and array queries).
- News sheet (`NEWS`, `noticeNews`): "Duels and parties" popped once per device (now "Fireflies with messages", see above) on the homepage (`efm3-news` = the news id),
  after the intro, never over an exam or another sheet; skipped in automated browsers unless `window.__newsTest`. For the
  next big feature, change `NEWS.id` and the sheet's words. Test: news.js.

## The Den, alive (Abi, 13 October 2026: "make the Den feel more alive")

- The Labubu wakes up (`alive` in `template.html`): `alive.svg(cls)` draws Abi's head with live eyes over it (the white,
  pupil and glint of each eye copied from `src/labubu.svg`'s face shapes, so at rest it's her art exactly; lids, happy
  arcs and wincing chevrons on top; redo `EYE` if the art changes). Used for the homepage logo. CSS vars: `--lid` (0 open,
  1 shut), `--px` / `--py` (pupils). It blinks, follows the cursor (a finger for 1.8 s), `react('right' | 'streak' |
  'wrong' | 'partial')` after a check (happy + hop, a double hop every 7 in a row, wince + shake then looks down, looks
  down), dozes after 100 s idle (z's) and wakes on any input, and is sleepy (lids .3) from midnight to 5 am.
  `window.__alive()` for tests. A second one peeking up between the buttons under each question was taken out the
  same day (Abi didn't want it), with its footer switch.
- The sky follows the clock (`skyclock`): low-precision positional astronomy for Casablanca (33.57 N, 7.59 W): the sun's
  altitude sets `data-tod` on `<html>` (day above 6°, night under -12°, dawn/dusk between) with `--tw` (the horizon glow,
  peaking 4° under the horizon) and `--dayness`; `.tod` is a fixed glow layer (dusk in the west/right, dawn east/left, a
  cool haze by day; tokens `--tod-*` per look), and the stars are dimmer by day (`SKY_DIM` in `sky`). The real moon
  (`.rmoon`, a canvas in its real phase) sits on the masthead by its bearing (east left, west right) and height, only
  while it's up and not in Blood moon; hover or tap: phase, % lit, when it sets or rises. The greeting over the caption
  (`greet`, `[data-greet]`) goes by the hour, with the name when signed in, and "Exam day" on the quest's due date.
  Checked against known moons (tests). `window.__skyNow` fakes the time, `window.__skyclock(t)` reports.
- Everything breathes (`breathe`): a soft light following the cursor over any `.plate` (`#sheen`, fixed,
  `--sheen` per look), the astrolabe leaning toward the cursor (`--ax`/`--ay`), module windows tilting under it
  (`--rx`/`--ry`) with their stars twinkling, and the hero's main button breathing. `.hero` passes pointer events
  through its decorative layers so the moon can be pointed at.
  The stardust trail behind the cursor and its footer switch were taken out the same day (Abi didn't want it).
- Who's here now (acct, "here"): `here/d{day}` = {uid: {nm, t (server time), m (module or exam title), v: quiz | exam}}.
  `acct.beat(m, v)` on a practice check or an exam tick, at most every 3 minutes (30 s when switching). The homepage
  reads the doc when it opens and every 2 minutes while it shows (a read each, never a live watch, to stay cheap on the
  Spark plan) and shows classmates seen in the last 6 minutes as fireflies drifting over the masthead (`#flies`, hover
  or tap for name and what they're on) and a line under the main button. Not yourself; a hidden star isn't here
  either ("Hide my star" and Delete my data remove the entry). Rules: each user writes only their own key, under their
  registered name, `t` = server time; if they refuse, nothing shows. Test: alive.js.

## New versions reach open tabs (Abi, 1 November 2026)

- An iPad tab kept a days-old Den, so fixes didn't reach it. The build puts a version (a hash of `index.html`) in the
  page (`'__DEN_VERSION__'` in `fresh`) and writes `version.json` at the root: commit it with `index.html`. On GitHub
  Pages the page fetches `version.json` past the cache (`no-store`, `?t=`) when it comes back to the front, every 15
  minutes, 4 s after loading, and after a screen at most once a minute (`fresh.after()` in `render`).
- Newer: it reloads itself when nothing would be lost (no input focused, no `aria-modal` sheet, no lightbox, no intro),
  to `?v=<new>` so a cached copy can't answer, then tidies the address (`history.replaceState`) and skips the opening
  animation (`fresh.reloaded`). Everything is saved, so it lands back on the same screen. Otherwise a pill at the
  bottom ("A new version of the Den is here. Refresh", `.fresh-note`), and the next safe screen takes it. One try per
  version (`efm3-fresh` in sessionStorage), so a CDN still serving the old page can't loop it. PostHog: `new_version`.
- The test copy gets the version `test00000001` (mk_test.py); `window.__freshTest` turns it on off GitHub Pages and
  exposes `window.__fresh`. Test: fresh.js.

## Links to one part of the Den (Abi, 1 November 2026)

- `#set-<slug>` opens an exam set's practice (Back to its module), `#module-<id>`, `#lecture-<id>`, `#quest-<id>` (`readLink`,
  `openLink`; at start, no intro, and on `hashchange`; the hash is tidied away). Slugs come from the build (`slug` on each
  source: module short name + label, e.g. `dermatology-midterm-2026-2027`). Share buttons (`shareLink`, `data-share`): a
  link icon on every set and lecture row, "Share" in the module header and on each quest card; the share sheet on touch
  devices, else copied with a toast. PostHog: `link_shared`, `link_opened`. Test: links.js.

## The app (Add to Home Screen)

- On GitHub Pages the Den installs like an app: the build writes `manifest.webmanifest` (standalone, charcoal) and the
  head tags (manifest, `apple-mobile-web-app-*`); the icons `icon-192.png`, `icon-512.png` and `icon-maskable-512.png`
  are drawn from `src/labubu.svg` by `src/pipeline/app_icons.js` (`NODE_PATH=$(npm root -g) node src/pipeline/app_icons.js`;
  redo them if the art changes). No service worker and no offline copy, on purpose: a cached old page would keep old keys.
- "Install the app" (`app_` in `template.html`): under "About this bank" and in the footer, on phones, or wherever the
  browser offers its install prompt (`beforeinstallprompt`, kept and used by the button); hidden once it runs as the app
  (`display-mode: standalone`, `navigator.standalone`) and off GitHub Pages (`window.__appTest` turns it on). iPhones have
  no prompt: the button shows the steps (Share, Add to Home Screen, sign in once, since the iPhone app keeps its own
  storage); Android browsers without the prompt get the menu steps. Test: app.js.
- Google sign-in uses a popup (redirect if blocked); inside an iPhone home-screen app it couldn't be tested from here.

## Anonymous stats (PostHog)

- Abi's PostHog project, EU cloud (eu.posthog.com), key in `usage` in `template.html`. Only on the GitHub Pages
  site (the claude.ai link can't send data out anyway). On by default, no banner (Abi's choice); since 12 November 2026
  no cookie either (`persistence: 'memory'`: nothing stored on the device, each visit counts on its own; `boot` clears
  the old cookie once), so the privacy page's "no cookie" stays true;
  "Anonymous stats: on/off" in the footer turns it off, kept in `efm3-mcq-stats`, and switching off opts out and
  deletes PostHog's cookie and storage. All of it is wrapped so PostHog failing can never break the site.
- No names and no answers: autocapture, heatmaps, session recordings and surveys are off; only `usage.track()`
  events are sent (module and practice opened, a module listed by lecture, questions checked with their module only,
  searches, exam mode opened / started / handed in, review, diagnostic started / finished / lecture opened, install the app opened / chosen / installed, option crossed out (first time), question marked, marked practised, sign-in sheet, locked feature clicked, sign in / sign up, report a mistake, Ask the Labubu, constellations, seals, class sky dragged (first time), spark sent, the secret code typed, challenges (made,
  joined, declined, started, settled, link copied or shared), message fireflies (sent, starred, deleted, switched off),
  update log, sound, the moon or a firefly opened, `new_version` (a tab reloading itself), and `page_error`: a script error's message and where, no answers).
  Never which options were ticked, never marks. The footer switch's tooltip says so; keep it true.

## Privacy page and disclaimer (Abi, 12 November 2026)

- From a "20 things so your app doesn't get sued" list, Abi asked for what applies to the Den, with no change to the
  themes' looks. "Privacy" in the footer and under About opens `renderPrivacy` (`S.view = 'privacy'`, the cheat sheet's
  `.cheat` styles): what's kept without and with an account, what the Labubu sees in Firebase, what the class sees (the sky,
  who's here, fireflies, duels, class percentages), the anonymous stats, the outside services (Firebase, PostHog, GIPHY,
  Google Fonts, Google Forms), Delete my data, and that answers can be wrong. **Keep it true**: a feature that stores or
  shows something new about people needs a line there and a new "Last updated" date.
- One line under About and one in the footer: answers can contain mistakes, a study tool, not medical advice.
- Accessibility was checked (12 November): a question can be answered with the keyboard alone, options carry
  `aria-pressed`, every image has `alt`, every button a name. Contrast in the themes wasn't touched (Abi: don't change their looks).
- tools.js sets its clock to the day before the latest quest's exam (its exam part goes through the quest card).

## Update log

- `src/updates.json`, newest first: `id`, `date`, `title`, `items` (one short line each), an optional `kind`
  label for entries without questions (default "New on the site"), and for
  question uploads the exam sets they brought (`sets`: set ids, or `types`: exam types) and/or single questions
  (`questions`: short ids). The build counts the questions per entry.
- Every time new MCQs go into `bank.json`, add an entry at the top: today's date, a title naming the exam
  (e.g. "Cardio midterm 2026–2027"), the new set ids, and a line on where they come from. New features get
  an entry too, but only study features (search, quests...) and new questions: Abi doesn't want renames,
  hosting or design changes in it. Returning visitors then see "+N new" on the question count at the top of the homepage until they
  open the log; the log has a button to practise an entry's questions (up to 300).
- First-time visitors start with nothing marked new (`S.seenUpdate` is set to the newest entry).
- Questions an entry brings one by one (`questions`) into an older set count for that entry only: older entries list
  them in `x` and leave them out (the 7 professor's dermatology questions of 7 October 2026).

## Data notes

- Question fields: `id`, `topic`, `source` (exam set), `n`, `stem`, `options` (HTML), `answer` (option indices),
  `key` (official / checked / proposed / claude / none), `qNotes`, `optNotes`, `notes`, `case`, `stemImgs`, `twinOf`, `flag`.
  The build adds `sid` (short id like `R244`), `c` (topic concepts), `a` (aspect), `rep` (repeat cluster) and `dupOf`,
  after applying `corrections.json`.
- Removing a question (only when Abi asks): take it out of `bank.json`, `shortids.json` and every file naming its short id,
  renumber the rest of its set (`n`), and never reuse the short id. Old saved answers to it are ignored. Removed so far:
  D205 (12 October 2026, Q16 of the professor's digestive surgical set, its option B had two statements run together).
- Adding a single question to an existing set (a professor's question from class, say): append it to the set with the next
  `n`, a new 10-hex `id`, the next free short id in `shortids.json`, a `lectures.json` `q` entry if its concepts would send
  it elsewhere, an explanation, and an update log entry with `questions`. D240 (12 October 2026): secondary peritonitis,
  given in class during acute appendicitis, so it sits in that lecture and the quest; its answer B is word for word on the
  peritonitis slides, so `checked.json` labels it.
- Missing pictures (25 December 2026, all four pages searched): C18 (cardio finals 2025–2026 Q18, "this ECG") got the strip Abi
  sent (`img/s5-2526-cardio-finals-q18.webp`, atrial flutter, fits its key D; whether it's the exam's own strip isn't known).
  Still without theirs: S173 and its follow-up S174 (a child's lesion, keyed impetigo), and in S3 A147 (orbit, unanswered) and
  A148 (optic chiasm, answerable without). S3's S43 misses its case text. A picture goes in `stemImgs` ({src, w, h}) in `bank.json`.
- Every question card has "Copy the question" in its foot (`reportHTML`, `copyQuestion`): the same text as a mistake
  report, with the answer only once it's shown.
- The two 2026–2027 midterms (respiratory, 7 October; digestive surgery D241–D258, 14 October, `added` that day so never
  part of the quest that ended then) are `key: "official"` since 15 October 2026: Abi's real grades matched the grades
  these keys gave her (the digestive keys were worked out from Pr Bouziane's and Pr Benammi's decks, D249 = CD, D250 = AB),
  and she asked for no Claude or AI label on them.
- The communication finals 2025–2026 (T26–T75, `added` 2026-10-17): all 50 (Q1–44 first from a Gmail copy clipped at
  Q45, then Q45–50 = T70–T75 from the full copy). No answers were marked: `key: "claude"`, answered from Pr Fourtassi's two decks (part 2
  also holds group communication), each placed in its lecture by a `lectures.json` `q` entry, with explanations. Q4 and
  Q21 are the same question with the options shuffled, as the exam had them. Least sure: Q36 (repression, as the mock's
  key for the same idea), Q39 (encoding), Q32, Q44.
- The communication midterm 2026–2027 (T76–T95, `added` 2026-10-21, the day it was sat, so never part of the communication
  quest): all 20, one answer each, from the exam's own Evalbox page. No answers marked: `key: "claude"`, answered from Pr
  Fourtassi's two decks and the finals' copies of the same questions (Q5, Q7, Q13, Q15, Q18, Q20 are finals questions
  word for word), placed by `lectures.json` `q` entries, with explanations. Least sure: Q19 (decoding, not feedback: the
  patient did repeat the purpose back).
  Since the evening of 21 October 2026 they're `key: "official"` (Abi asked), Claude's notes dropped, explanations kept.
- The dermatology midterm 2026–2027 (S246–S265, `added` 2026-10-28, the day it was sat): all 20, from the Evalbox page
  Abi pasted (the student's name in its header left out). No answers marked: `key: "claude"`, answered from Pr Kelati's
  decks (herpes, syphilis, leprosy, bacterial infections, acne, tuberculosis; lectures `derm-herpes`, `derm-syphilis`,
  `derm-leprosy` added to explanations), with explanations. Placed by concept, no `q` entries needed. Copies of older
  questions: Q3 = S41, Q6 = S79, Q7 = S53, Q8 = S25, Q10 = S9, Q12 = S48, Q17 = S87, Q19 = S4 (same keys). Q5 (syphilis
  agent) is keyed CD (Treponema pallidum and "spirochete bacterium", the slides call it a spirochaete) while its older
  copy S32 was keyed D only: corrected to BD on 29 December 2026 from a classmate's report, explained. Least sure: Q20 D (macrolides; the slides only
  give cyclins as the alternative), Q11 A.
- The dermatology retake midterm 2026–2027 (S266–S285, `added` 2026-11-02, label "Retake midterm 2026–2027 · Dermatology",
  slug `dermatology-retake-midterm-2026-2027`): from Abi's screenshots, some questions as given with missing options (Q13
  one option, Q19 and Q20 two; Abi: "don't bother about the questions"). The highlights in her copy weren't trusted (Q20 had
  immune complexes): `key: "claude"`, answered by Claude from Pr Kelati's decks, with explanations. Differs from her copy's
  highlights: Q11 BC (daily emollients keep remission), Q19 AB, Q20 B.
- The gastroenterology (digestive pathology) midterm 2026–2027 (D259–D273, `added` 2026-11-05, the day it was sat, so never
  part of the GI quest): all 15, from the Evalbox page Abi forwarded (her name in its header left out; the stem's "μ\"g/g\""
  tidied to μg/g). No answers marked: `key: "claude"`, answered from Pr Khannoussi's (GERD, achalasia, ulcers, chronic
  pancreatitis) and Pr Bahlaoui's (gastritis, IBD, hepatitis) decks, with explanations; placed by concept. Q8 (peptic ulcer
  definition) is the ulcer slides word for word; Q15 D follows the GERD slides (clinical diagnosis, PPI, "HP testing +++").
- The cardiology midterm 2026–2027 (C380–C394, `added` 2026-11-11, the day it was sat, so never part of the cardiology
  quest): all 15, from the Evalbox page Abi forwarded (her name in its header left out). No answers marked: `key: "claude"`,
  answered from the official keys of the same questions in past exams and Pr Nazzi's lectures, with explanations; placed by
  concept. Least sure: Q4 D (an S3 in chronic MR: textbook, but the past copy C147 had no S3 option), Q11 B (encephalopathy is
  an emergency; the past copies asked about urgency, where it was false).
- Since 5 November 2026 the dermatology midterm and retake 2026–2027 (S246–S285) and the gastroenterology midterm
  2026–2027 (D259–D273) are `key: "official"` (Abi asked), Claude's notes dropped, explanations kept.
- Since 10 December 2026 every 2026–2027 midterm is `key: "official"` (Abi: "the AI midterm correction was totally
  correct, count all added midterms as official"): AI in medicine (A15–A34), cardiology (C380–C394), cardiovascular
  surgery (C395–C409), endocrinology (E176–E190) joined the others; Claude's notes dropped, explanations kept.
- `key: "claude"` answers were suggested by Claude because nothing was highlighted in the source doc; they carry a reason note.
- `src/pipeline/` is how `bank.json` was made from the Word docs (unzipped .docx → `parse_v2.py` → `merge_bank.py`),
  plus repeat detection (`repeats.py` with scikit-learn → `clusters_raw.json` → `repeats_final.py` with hand-checked
  DETACH/JOIN lists → `repeats.json`). These scripts were run from one flat folder: copy them next to the `src/*.json`
  files and `concepts.py` before rerunning. The Word docs themselves are not in the repo; ask Abi for new ones.

## Tests

```
python3 src/build.py && python3 src/tests/mk_test.py     # test copy with local fonts
cd src/tests && npm install && python3 -m http.server 8765 &
node search_repeats.js; node search_quiz_flow.js; node reset.js; node no_view_transitions.js
node intro_controls.js; node intro_frames.js; node intro_pick.js; node intro_star.js; node quest.js; node finals.js; node update_log.js; node feedback.js; node constellation.js
node sound.js; node exam.js; node stats.js; node scopes.js; node lectures.js; node account.js; node looks.js; node class.js; node gift.js; node sky_intro.js; node app.js; node tools.js; node stars.js; node sky.js; node duel.js; node news.js; node alive.js; node tick.js; node fresh.js; node links.js; node notes.js; node ipad_next.js; node must.js; node must_pub.js; node priv.js; node vip.js; node bite.js; node again.js; node mocks.js; node prof.js; node dx.js; node aurora.js; node dock.js; node newyear.js; node alsoin.js; node lowfocus.js; node efm1.js; node s3.js
node screenshots.js   # screenshots land in src/tests/shots/
```
Playwright and Chromium are expected to be preinstalled; the tests only need the fonts from `npm install`.

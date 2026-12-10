# BreathAnew: share/export screen redesign (mockups, based on main 8572f64)

The repo is unchanged. All renders come from a working copy of the app (`proto/`), using the real Fredoka font, the tokens and CSS, the living-scene layers, and the app's spots.

- **Review sheet:** `share-sheet.png`
- **Story cards (1080×1920):** `cards/{A,B,C}-day20.png` and `cards/{A,B,C}-day30.png`. Day 30 is a milestone ("חודש").
- **Share screen (390×844 @2x):**
  - `mockup/share-screen-A.png` (נוף, day 20)
  - `mockup/share-screen-B-milestone.png` (זר, day 30, money hidden)
  - `mockup/share-screen-C-shuffled.png` (משפט, after tapping "משפט אחר")
- **Current state:** `current/share-light.png`, `current/card-story-1080x1920.png` (the old dot path and dot grid)
- **Sources:**
  - `proto/mock-card.html` takes `?c=A|B|C&d=<days>&m=0|1&days=0|1&l=<line index>`.
  - `proto/mock-share.html` is the share screen; `proto/mock-sheet.html` is the review sheet.
  - `proto/public/mock/leaf-*.png` are the paper leaves, cut from the existing `spot-sprout` art and recoloured.
  - `src/lines.txt` is the line pool.

## Concepts
Every concept has the same footer brand, at the same position, size and colour.

- **A · נוף (scene):**
  - **Art:** the stage's living scene (the same layers as the home hero) fading into paper.
  - **Content:** the day count, the line of the day, and a money pill.
  - **Day-specific:** the stage art, the sun climbing through the stage, and how many birds show.
  - **Milestone:** a medal and ribbon on the scene, plus flowers and butterflies.
- **B · זר (wreath), recommended:**
  - **Wreath:** the green dots become paper-cut leaves, one per smoke-free day, laid out as a laurel wreath that fills toward the next milestone. Today's leaf is apricot.
  - **Content:** the line on top, the day count inside the wreath, and "עוד 10 עלים לחודש" with the money below.
  - **Milestone:** the wreath closes, and a medal appears inside it with "חודש. כל העלים במקום."
- **C · משפט (line):**
  - **Line-led:** the line is the hero.
  - **Day-specific:** a spot illustration that rotates through sprout, breath, moon, heart, goal, jar and lungs.
  - **Content:** two stats (days, money).
  - **Milestone:** the medal replaces the spot, with a "חודש בלי עישון" chip.

**Safe zones:** the top ~250px and the bottom ~250px of the card hold no key content, because Instagram's own interface covers those areas. The brand sits just above the bottom zone.

**Money:** shown as "760 ₪", with a space and the ₪ on the right, matching the app's hero numbers.

## 20 daily lines
The lines avoid gendered first-person verbs, so they read naturally for anyone.

1. היום לא עישנתי. זה כל הסיפור, וזה מספיק.
2. החשק בא, החשק הלך. ואני עדיין כאן.
3. לא צריך לנצח את כל החיים. רק את היום.
4. הבוקר הקפה הריח פשוט כמו קפה.
5. פעם ספרתי סיגריות. היום סופרים ימים.
6. עוד יום שהריאות קיבלו חופש.
7. הגוף שם לב לכל יום כזה, גם כשאני לא.
8. גל של חשק נמשך כמה דקות. היום הוא עבר.
9. יש דברים שמשתנים לאט. הנשימה היא אחד מהם.
10. המדרגות לקומה השלישית כבר פחות מפחידות.
11. הכסף נשאר בכיס, והבוקר נשאר שלי.
12. גם הימים הקשים נספרו. במיוחד הם.
13. אפשר להתגעגע, ועדיין לא לחזור.
14. יום ועוד יום. ככה זה נבנה.
15. השקט שאחרי החשק נעים יותר ממה שחשבתי.
16. קמתי בבוקר בלי לחפש מצית.
17. זה לא חייב להיות מושלם. רק להמשיך.
18. עשיתי היום טובה קטנה לעצמי של עוד עשר שנים.
19. הריח של הגשם חזר אליי.
20. מי שעובר את זה איתי, ממשיכים ביחד.

**Selection:**
- The default line is `pool[days % pool.length]`, so the line is stable for the whole day and changes at midnight.
- "משפט אחר" steps to the next unused line.
- Milestone days could use a dedicated line (e.g. the achievement copy from achievements.js).

## Growth mechanics
- **The daily card:** every day the app offers a new "card of the day": a new line, the illustration at its current stage, and one more leaf on the wreath.
- **A reason to come back, with no pressure:** "מחר מחכה כאן משפט חדש" and a gentle share-streak chip give a reason to return. There are no notifications and no guilt; the streak just restarts quietly.
- **Milestone cards:** on milestone days (1, 3, 7, 14, 30, 100, 182, 365) the card gets a medal and the wreath closes. That's when people actually want to post, so the share prompt appears once, from the achievement sheet.
- **Branding:** always the same small block: the app icon, "BreathAnew" and "אפליקציה לגמילה מעישון · App Store ו־Google Play". It reads like a journal page, not an ad.
- **The link:** it's not baked into the image. It travels in the share payload (one smart link that opens the right store), and the user can add it as an Instagram link sticker.
- **Privacy:**
  - No name, no date and no photo on the card.
  - Days and money are user toggles.
  - The image is rendered on the device and nothing is uploaded.

## Notes for the build (when approved)
- Replace `sharecard.js`:
  - Drop `scene()` (the old SVG with the dot path) and `drawDots`.
  - Compose the card from the scene layers in `scene-data.js` plus the leaf PNGs (or render the HTML card to a canvas).
- Remove the `shareDots` toggle from `ui-state`, `render.js` and `main.js`.
- Add these to ui state: `shareStyle` (A, B or C, default B), `shareLine` (an index) and `shareDays`.
- Store the share streak locally only.

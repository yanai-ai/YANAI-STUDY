# SAT Forge
# https://yanai-ai.github.io/YANAI-STUDY/
SAT Forge is a static, browser-only SAT practice app. It runs directly from GitHub Pages: no build command, Node.js installation, server, account, or backend is required. Study history and custom decks stay in the browser's `localStorage`; uploaded study files are read on-device with `FileReader` and are not sent anywhere by the app.

## Included files

```text
index.html
css/styles.css
js/
  app.js
  game-engine.js
  materials.js
  math-engine.js
  procedural-generator.js
  question-bank.js
  tools.js
```

## Deploy on GitHub Pages

1. Create a GitHub repository. To publish at `https://YOUR-NAME.github.io/`, name it `YOUR-NAME.github.io`; for `https://YOUR-NAME.github.io/REPOSITORY/`, use any repository name.
2. Copy all seven files and both folders into the repository root. Keep the paths and capitalization exactly as shown above: Pages serves a case-sensitive filesystem.
3. Commit and push the files to the branch you want to publish.
4. In GitHub, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select your branch and the `/ (root)` folder, then choose **Save**.
5. Wait for GitHub Pages to finish deploying. Open the published URL and verify the browser can load `index.html`, `css/styles.css`, and each script in `js/`. A fresh deployment can take a few minutes.
6. To publish an update, commit and push the changed static files. There is no build or installation step.

The app uses KaTeX from jsDelivr for typeset mathematics. An internet connection is needed for that CDN; the rest of the app and the graphing/scientific calculator use native browser APIs. If the CDN is unavailable, the formula text remains readable. The repository remains a static app and sends no study data to the CDN.

## Using SAT Forge

- **Dashboard:** open the adaptive practice simulation, arcade gauntlet, topic mastery, mistake recovery, and study decks.
- **Question screen:** choose an answer, eliminate options, flag a question, use the calculator/reference/sketch tools, select text in the passage to annotate it, and submit. Keyboard shortcuts: `1`–`4` select choices, `E` toggles elimination, `F` flags, `C` opens the calculator, `S` opens the sketchpad, and `Enter` submits or continues. Keyboard shortcuts are suppressed while typing in inputs.
- **Calculator:** plot expressions such as `y = x^2 - 4`, `f(x) = 2^x`, `y < sin(x)`, or `x = 3`. Drag to pan and scroll or use the buttons to zoom. The scientific tab accepts arithmetic, parentheses, powers (`^`), percentages, factorial (`!`), `ans`, and `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `ln`, `log`, `sqrt`, `abs`, `floor`, `ceil`, `round`, `nCr(n,k)`, and `nPr(n,k)`. Choose degrees or radians. The calculator deliberately evaluates an arithmetic grammar rather than JavaScript.
- **Storage and privacy:** statistics, review history, settings, decks, sketches, and seen-question hashes are held in the current browser profile. They are not synchronized across devices or browser profiles. Clearing site data removes them. Use the Settings menu to reset only the fresh-practice seen history.
- **Answer explanations:** curated items include worked answers, strategies, and distractor notes. Generated questions include a worked answer and tactical tip; their distractor notes are generated alongside their individual options. Score estimates are rough practice indicators, not College Board scaled scores.

## Paste and upload study material

Open **My Decks → Create deck**. Name the deck, optionally add tags, then paste text or upload UTF-8 `.txt`, `.md`, `.csv`, or `.json`. Text import recognizes common term/definition separators (`term - definition`, `term: definition`, `term = definition`), `term means definition`, lines containing `Q: question` followed by `A: answer`, Markdown headings/bullets, and simple two-column CSV. Imports are a convenience extractor: inspect every extracted card and edit mistakes before saving. Use **Manual card** for formats that do not parse cleanly.

### Plain-text or Markdown examples

```text
Photosynthesis - The process by which plants use light to make sugars.
Mitosis: Cell division that produces two genetically identical daughter cells.
Commutative property = Changing the order of addends does not change their sum.
Q: What is the sum of the interior angles of a triangle?
A: 180 degrees
```

A question-and-answer card can also use one line:

```text
Q: What is the sum of the interior angles of a triangle? A: 180 degrees
```

Markdown headings, bullets, and numbered list markers are stripped before extraction. Put one pair on each line for the most reliable results. When a note has no obvious separator, the importer makes a fill-in-the-blank card from a longer line; review those cards.

### CSV example

Use a header row if you have one. Save as UTF-8 `.csv`. Quote fields containing commas and double a quote inside a quoted field.

```csv
question,answer,explanation
"What is the capital of France?","Paris","Paris is the capital city."
"What does mitosis produce?","Two genetically identical daughter cells","Mitosis produces two daughter cells."
```

The optional third column is an explanation. Cards made from simple `term,definition` CSV also work. Use **Manual card** to add three precise distractors if you want a multiple-choice quiz: the quiz also uses distinct answers from other cards in the same deck to build plausible options. A quiz requires a correct answer and three distinct distractors; flashcards work without any distractors.

### JSON import and export

Choose **Export** on a saved deck to download a JSON backup. Import that JSON using the file input in a new or existing deck. Supported shapes:

```json
{
  "name": "Biology review",
  "tags": "biology, cells",
  "cards": [
    {
      "q": "What does mitosis produce?",
      "a": "Two genetically identical daughter cells",
      "why": "One parent cell divides into two matching daughter cells.",
      "wrong": ["Four haploid cells", "One larger cell", "Two genetically different cells"]
    },
    {"term": "Photosynthesis", "definition": "Using light energy to make sugars"}
  ]
}
```

A top-level array of `{ "q": "...", "a": "..." }` cards is accepted too. Importing into the editor appends cards; it does not silently replace the deck. Inspect, edit, and save explicitly.

## Question bank and fresh practice

The hand-written bank contains 60 questions: 30 Reading and Writing and 30 Math. Practice generation draws from the bank and parameterized generators covering 26 practice skills (11 Reading & Writing and 15 Math, including separate circle-measure and circle-arc templates). Questions are given stable string hashes and hashes actually shown in fresh practice are saved in `localStorage` under `seenQuestionHashes`. The generator filters previously seen hashes across future sessions in that browser and reports when a selected filter has exhausted its available variants. **Settings → Reset Seen History** deliberately makes old questions eligible again. Recovery and answer-review modes can repeat previously attempted questions by design. Browser storage is finite, local to a browser, and user-editable; no client-only app can promise an absolute cross-device guarantee if its storage is cleared or altered.

The simulation follows the two-section, two-module structure and adjusts the second-module question difficulty according to the first module. Its question counts, timers, and score conversion are practice approximations; this independent study tool is not affiliated with or endorsed by the College Board and is not an official Bluebook test or replacement for official SAT preparation materials.

## Technical notes

- Modern evergreen browsers with JavaScript, `localStorage`, `<dialog>`, HTML Canvas, and `FileReader` are recommended. No cookies, service worker, server-side API, account, analytics, or build tooling is included.
- If the browser is in private mode or blocks site storage, progress/deck saving may be unavailable. Export decks regularly if they are important to you.
- All referenced script and stylesheet paths are relative, so both user/organization pages and project pages work without changing a base URL. Do not add a `/` prefix to those paths.

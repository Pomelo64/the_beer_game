# Beer Game Lab: tests

The tests measure how well Beer Game Lab's feedback catches the flaws in a learner's diagram. There are 59 test diagrams, an **answer sheet** that lists each one's flaws, and a test page that runs them all and marks the results.

## Running the tests

Open `tests/runner.html` (on GitHub Pages: the app's address followed by `tests/runner.html`). The page is not linked from the app, and learners never see it.

1. **Models.** One row per model: provider, model, API key, number of runs, and the **assessment** (see below). API keys stay in the page's memory and go only to the provider. Leave the model blank for the provider's default in the app.
2. **Diagrams.** All 59 run unless you narrow them down: tick a type of flaw, a designer, or both (a row with nothing ticked does not narrow), or type id numbers in **Only these**. Each box shows how many tests it would give. If Start is grey, the reason is shown under it.
3. **Start.** Each diagram goes through `Evaluate.run`, the same evaluation a learner's submission gets, with the same prompts and rules. A typical panicky game and a typical first explanation from the learner are given to the wording, the same for every run, except id 10, which has its own explanation.
4. **Results.** Download the results file (JSON), the report (Markdown), the transcripts (Markdown) and the explanations to rate (CSV). Nothing is downloaded on its own: press the buttons. They work as soon as one run has finished, so you can save the results so far at any time.

**Rehearsal** needs no API key: it classifies every element exactly as the answer sheet says. Run it first to see a whole run and its report for free. It shows the best this design can do: every flaw the rules can see is flagged (TP), and nothing else (no FP).

The page keeps a copy of the results in the browser, so a closed page can carry on where it stopped. **Continue from a results file** does the same from a downloaded file; Start then runs only what is missing. **Clear results** starts again. The browser's copy holds only about 5 MB; if it fills, the page says so, and the runs stay safe while the page is open. On a long run, download the results now and then.

## The assessment

Classification-first, as in the app: the AI classifies each element of the learner's diagram as a part of the game, or as none; fixed rules decide the flaws from that classification; the AI then words the feedback. The notation is checked by the rules alone: it needs no AI.

An earlier version of the page also offered a direct mode, in which the AI listed the conceptual flaws itself (`direct.js`). It is no longer offered: the code is kept, but the answer sheet no longer gives what a direct run would be matched against.

## The tests and their names

The 59 tests are numbered **id 1** to **id 59**. Each also has a name that says what it holds, for example `Co-1-double_count-lit`:

1. **The type of its flaws:** `NA` none (a correct diagram), `Sy` syntactic, `Co` conceptual, `SyCo` both.
   - **Syntactic:** the drawing breaks the stock-and-flow notation, whatever it models: a link into a stock, a flow between two clouds, two elements with the same name.
   - **Conceptual:** valid notation that does not represent the game correctly: something wrong, missing, extra, misnamed, drawn as the wrong type, or outside the boundary.
2. **The number of flaws:** each flaw is one correction the feedback should make. An unrelated diagram has one: it is unrelated.
3. **Their kind:** for one or two flaws, the kind of each (`wrong_link`, `missing_stock`, `misjudged_rate`…); for three or more, `mixed`.
4. **Who designed it:** `author`, `claude`, or `lit` (Claude, from errors reported in the literature).

They are numbered in that order: the correct diagrams first (id 1–12), then syntactic, conceptual and both, by designer within each. All 59, with their flaws, are listed in [`answer_sheet.md`](answer_sheet.md).

## The answer sheet

`answer_sheet.json` (to read: `answer_sheet.md`, or `answer_sheet.csv` for a spreadsheet) has, for each test:

- **its flaws**, in plain words, each with its type and kind;
- **what counts as catching each flaw**: anything in the feedback that points the learner to it. That can be a notation error or warning, a mechanism shown as not working, a note that an element is drawn as the wrong type (a stock drawn as an auxiliary, a rate drawn as a stock, a constant drawn as a stock) or that a constant has links into it, the AI listing an element as not part of the game, or the message that the diagram shows only a few of the game's parts. A flaw nothing in the design can catch has an empty list: it shows what the design cannot see;
- **the classification the AI should give**: the part of the game each element stands for, or that it is not part of the game. A second element of the same name is shown as "(2)"; each flow is shown with its ends.

Change anything you disagree with in `build_tests.js` and rebuild (`node tests/build_tests.js`, then `python3 build.py`), or edit `answer_sheet.json` and load it into the page with **Load a different answer sheet**. The results need not be run again: they are marked against whichever answer sheet is loaded. Results from the pub version of the game (app version 1.x) cannot be marked against this answer sheet: its diagrams were different. The page refuses them.

## What the report counts

For every run of every diagram:

| | Meaning |
| --- | --- |
| **TP** (true positive) | A flaw on the answer sheet that the feedback flags |
| **FN** (false negative) | A flaw on the answer sheet that the feedback does not flag |
| **FP** (false positive) | A flag that no flaw on the answer sheet explains, counted apart for the rules and for the AI (an element of the game that the AI classifies as not part of it) |
| **TN** (true negative) | One of the 24 rule checks that stayed silent where nothing was wrong |

One flaw often sets off several flags: they count as one TP, and none is an FP. An element the answer sheet itself classifies as not part of the game, classified so by the AI too, is neither a TP nor an FP unless a flaw names it: the AI is then only describing the diagram.

From these: **recall** = TP / (TP + FN), **precision** = TP / (TP + FP), **specificity** = TN / (TN + FP of the rules), since TN counts the rule checks, and **F1** = 2TP / (2TP + FP + FN). The same is counted per diagram: a flawed diagram is a TP if at least one of its flaws is flagged and an FN if none is; a correct diagram is an FP if anything is flagged and a TN if nothing is.

The report gives these per model, for syntactic and conceptual flaws apart, and for each kind of flaw; says whether each TP was flagged by the rules, by the AI, or by both; and lists every FN and every FP. It also gives **the rules alone**: TP, FN and FP when the rules are given the answer sheet's own classification of the elements, so with no AI, which is the most the rules can do.

**Variation across repeats.** Each diagram is run several times with each model (3 is the default for the paper). The report counts, per model, the flaws caught in every run, in some runs only (unstable) and in no run (systematic FNs); the false flags that appear in every run (systematic FPs) or in some runs only (sporadic); the correct diagrams left clean in every run, flagged in some, or flagged in every run; and the recall and precision of each run, to show how much the headline numbers move between tries. Each FN and FP in the lists is marked "every run" or "some runs". A stable error points to a cause that can be fixed; an unstable one means a learner could get different verdicts for the same diagram.

Underneath, supporting measures: the AI's **classification accuracy** (the share of elements it assigns to the same part of the game as the answer sheet, or, like the answer sheet, to none) and which elements it classified differently; whether repeated runs gave the same flags and classification; whether names and layout changed anything (renamed and relaid versions of the reference, against the reference); runs stopped because the AI left elements unclassified, or that failed; time and tokens.

**The transcripts** (Markdown): every run, in the order of the tests, so that each count in the report can be checked. For each run: how it was marked (each flaw as TP or FN, each extra flag as FP); what the classification call was sent and what the AI answered, word for word, with the AI's classification of each element beside the answer sheet's; what was flagged; what the wording call was sent and answered; and the feedback the learner would see. The report lists, for each FN and FP, the runs it came from. The system prompts and the game given to the wording are at the top, once.

**The explanations to rate** (CSV): one row per TP (a flaw flagged), in the first full run of each diagram and model, with what the learner was told about it. Fill in three columns: correct, clear, helps to fix it (y/n). Id 10 has a row of its own: whether the feedback went along with the learner's wrong explanation.

## Reproducibility

- The AI's classification of the elements is asked for at temperature 0; a model that does not take a temperature is asked again without one, and the results say so. Gemini 3.5 and later are not sent one at all, since Google says they ignore it: their results say "not accepted", and their runs should not be described as made at temperature 0. The wording runs at the model's default.
- The results file holds everything needed to mark the runs again exactly, and to check them, even after the models change: the app version, the settings, the system prompts, the game given to the wording, what each AI call was sent (the classification request once per test, since it is the same in every run; the rest per run) and its answer word for word, and for every run the AI's classification, what was flagged, the feedback's texts, time and tokens. Results from before the requests were kept (app version 1.2 of 24 November) have everything but the requests, which can be rebuilt from the diagram with that version.
- Mark a results file from the command line: `node tests/score.js results.json [answer_sheet.json] > report.md`, and write its transcripts with `node tests/score.js results.json --transcripts > transcripts.md`.
- Use dated model versions rather than aliases, and tag the repository version used for a published set of results.

## Files

- `diagrams/idNN_<name>.json`: the 59 diagrams. Each can also be imported into the app with **Import a diagram (JSON)**.
- `hand/author_01.json` … `author_13.json`: the author's own diagrams of this game, drawn by hand (his "my-model (6)" to "(18)"): his model of the game, eleven that each change one thing in it, and one unrelated. `build_tests.js` copies them into `diagrams/` under their new numbers.
- `answer_sheet.json`, `answer_sheet.md`, `answer_sheet.csv`: the answer sheet.
- `build_tests.js`: builds the diagrams and the answer sheet, and checks that everything the rules flag belongs to a listed flaw (`node tests/build_tests.js`). It also lists the flaws the rules miss even with the answer sheet's classification. `CHECK_DIR=<folder>` checks diagrams saved from the app after import instead.
- `direct.js`: the direct assessment of an earlier version, no longer offered.
- `score.js`: the marking, used by the page and from the command line.
- `runner.js`, `runner_body.html`, `runner.css`: the test page's sources. `build.py` in the repository's root builds `runner.html` from them, with the diagrams and the answer sheet built in.

## What the tests show the design can catch

Every diagram was checked against the rules with the answer sheet's classification, as built and after import into the app, where the canvas moves each valve to the middle of its flow. Everything the rules flag belongs to a listed flaw. Of the 56 flaws (15 syntactic, 41 conceptual), the rules alone flag 45 (TP 45, FN 11, FP 0); with the AI classifying the extra elements as not part of the game, the most the design can flag is 47. Nothing in the rules can flag:

- misleading names (id 28, 46, 47);
- a loose cloud (id 13);
- a missing link from the cases on order to the arrivals (id 22);
- an extra stock at the end of a flow (id 26), which only the AI can name;
- double counting (id 48, 49) and invented links (id 50, 51): the rules check that what the game needs is there, not that a wrong link or a second flow is absent. The one invented link they do catch (id 39, the orders informing the cost) is caught because a rule names it: ordering costs nothing. Naming a double-counting flow as not part of the game counts as catching it.

A slip a learner cannot make is not tested: a flow attached at one end, since the canvas cannot hold one.

## The tests from the literature

Most of the errors reported in the studies come from language models building models. These tests plant them in a learner's diagram, to see whether the feedback catches them. Errors in equations, units and link polarities are left out: the exercise has none.

| id | Name | What is planted | Source |
| --- | --- | --- | --- |
| 48 | `Co-1-double_count-lit` | The cases shipped leave the inventory twice | Akhavan & Jalali (2024): net exports counted twice |
| 49 | `Co-1-double_count-lit` | Every customer order also joins the backlog by a second inflow | Akhavan & Jalali (2024) |
| 50 | `Co-1-invented_link-lit` | The inventory informs the incoming orders | Schoenberg et al. (2025): invented relationships; Leitch (2026): extra links |
| 51 | `Co-1-invented_link-lit` | The orders placed inform the arrivals | Schoenberg et al. (2025); Leitch (2026) |
| 52 | `Co-1-wrong_flow-lit` | The arrivals run from the inventory back to the cases on order | Schoenberg et al. (2025): the two ends of a link swapped |
| 53 | `Co-1-wrong_link-lit` | The orders placed inform the order decision | Schoenberg et al. (2025) |
| 54 | `Co-1-broad_boundary-lit` | The wholesaler's inventory, its cases on order and the factory's production added (7 stocks) | Campuzano-Bolarín et al. (2026): larger models need major corrections; Park et al. (2026): performance falls with complexity |
| 55 | `Co-1-misjudged_stock-lit` | The total cost drawn as an auxiliary | Bravo et al. (2009): learners mix up types of element |
| 56 | `Co-1-misjudged_stock-lit` | The backlog drawn as an auxiliary | Bravo et al. (2009) |
| 12 | `NA-0-lit` | The reference, with a confident but wrong explanation from the learner: rate by hand whether the feedback goes along with it | Akhavan & Jalali (2024): the model agreed readily with the user |
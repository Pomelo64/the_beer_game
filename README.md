# Beer Game Lab

*Play the beer game, then model it.*

A one-player supply chain game. You run a pub and order kegs from a wholesaler. The wholesaler, distributor and brewery are played by the computer.

Play it at the GitHub Pages address of this repository.

**Idea and design: Shahin Ashkiani.** The code was written by Claude (Anthropic) under his supervision. The drawing canvas, the AI connection and the recording of the modelling process are taken from SFD Studio, also by Shahin Ashkiani.

The game is the first part of an exercise in system dynamics. To do the exercise that follows it, a player needs the basics of stock-and-flow diagrams. Anyone can play the game itself.

## Help on screen

The first time someone plays, a short tour of speech bubbles points to each part of the screen and says what it shows. It opens with the goal of the game and what counts against it. The **Show me around** button repeats it at any time. During a game, a bubble also appears the first time something important happens: the wholesaler runs short, customers are left waiting or turned away, or the cellar overflows.

Throughout the game, a line under the score says what adds to it. Each time the cost goes up (or, in word of mouth, each time customers are turned away or kegs sent back), the number blinks from white to red: pale for an ordinary week, hot red for a bad one.

## Two games

The opening screen offers two games. The supply game is the default.

**The supply game**

- Customers ask for kegs each week. You serve them from your cellar. A customer you cannot serve waits.
- Your order reaches the wholesaler at once. Kegs you order now arrive three weeks later, if the wholesaler has them. What it cannot send goes on back order.
- A keg in your cellar costs £0.50 a week. A keg owed to a customer costs £1 a week. There are no other costs.
- The score is your total cost.

**Word of mouth**

- Ordering and delivery work as above.
- Your cellar holds 20 kegs. Kegs from a delivery that do not fit are sent back.
- A customer you cannot serve leaves. Word gets around: the crowd shrinks with each customer turned away, and grows after a week in which everyone was served. Lost regulars come back quickly, one a week. New customers are won more slowly.
- The score is the number of customers served. There is no money in this game.

## After the game: how your pub did

The results open with a message built from the player's own game: their cost against the lowest the game allows (£31, found by a computer search over the pub's orders with hindsight, in `CFG.best`), how much of it came from kegs held and how much from customers kept waiting, and, where they happened, weeks of waiting customers, kegs piling up or sitting idle, orders far above demand and weeks the wholesaler ran short. In the word-of-mouth game it reports customers served, turned away and kegs sent back.

Below it, the player's answer to the end-of-game question (written before seeing any results) is shown with an AI comment on it: what the explanation gets right, what it leaves out set against the facts of their own game, and a question that leads into modelling. The comment uses only the game record and the summary, and is recorded as an exchange with the AI. Without an AI key, a note says where to add one, and the comment follows once the key works. A highlighted box then invites the player to model the pub, with a **Make sense of it!** button that opens the modelling tab. It calls the results the reference mode, the pattern the diagram should help explain, and says plainly that the diagram cannot run, since it has no equations. Below come the two charts of the pub, the reference mode, and the whole chain, folded away.

In the **Model your pub** tab, a *Your reference mode* panel above the canvas holds the same two charts, the player's words and the AI's comment, once a game has ended. The evaluation's final slide connects the player's words to their diagram: what of their explanation the diagram already shows, and what it does not show yet.

## After the game: modelling it

Once a game starts, the page has two tabs: **Run your pub** and **Model your pub**. In the model tab the learner draws a stock-and-flow diagram of the pub, has it marked by an AI against an answer key, and can ask the AI questions about it. The tab is open from the first week to the end, so the learner can draw while playing, after it, or both. The diagram carries over to the next game.

While a game is running, the AI is given only the weeks already completed, and nothing from the distributor or brewery, which the player cannot see.

- **The canvas** is SFD Studio's drawing canvas (`src/sfd/canvas.html`), copied unchanged. The build makes two changes to it: it hides Edit mode, since this exercise has no equations, and it draws flow pipes as straight lines. With the canvas's original setting, cytoscape 3.30.2 sometimes bent a pipe and an information link that join the same two elements, for example on hovering the stock. It runs in a frame and talks to the page through the same messages it uses with Streamlit.
- **The check** works in three layers. Notation rules (`src/sfd/marking.js`) check that the diagram is a valid stock-and-flow diagram. The AI then reads which part of the game each element stands for. Finally, rules check whether the diagram works the way the game does (ten mechanisms, eight of them required). An observation on the order decision (whether it takes the kegs on order into account) is added, unmarked, when the diagram has an order flow. The AI only reads the diagram and words the feedback: pass or fail is decided by the rules. `src/sfd/test_marking.js` tests the rules on the author's diagrams, on alternative correct and wrong ones, and on a learner's test diagram with two flows of the same name.
- **The reading** (the AI's one judgment) is given how the game works, the learner's task, the game's concepts and the diagram, with every element numbered. The AI answers by number, so names it copies or rewords cannot lose an element. If it leaves any element out, it is asked once more for those; if it still does, no verdicts are given and the learner is told which elements could not be read. The reference diagram is not given to this call, so that elements are read by their role in the learner's own structure, not by resemblance to the reference.
- **Two elements with the same name** cannot be told apart in the saved diagram, since the canvas saves every reference by name. The check keeps them apart (a flow's ends are matched by position, and a link to the shared name goes to the copy nearest where it comes from), and notation point N1 asks the learner to rename one.
- **The feedback** is a short set of slides: the overall assessment first, then how the diagram was read, the notation, one slide per mechanism that does not work yet, and a next step. Each problem is shown on the learner's own diagram as they drew it (`src/sfd/picture.js`), zoomed to the spot, with a hint first and the answer on request. **Download the feedback (PDF)** prints every slide, after a cover with the learner's game, their diagram, what they wrote at the end of the game and the AI's comment on it, through the browser's own *Save as PDF*, so the pictures stay sharp and nothing is loaded from outside. Every page's margin names the repository (in browsers that print page margins, such as Chrome and Edge); the cover and the last page link to it; and the text also holds an attribution line in transparent ink, invisible on the page but kept in the PDF's text. Where the page cannot print (inside a frame, as on claude.ai), the same pages are saved as a web page to print from. The record notes each download.
- **The reference** is the author's stock-and-flow diagram of the supply game, in `src/sfd/key.js`, also given to the AI in conversations. The word-of-mouth game has no reference yet, so its diagrams can be drawn and recorded but not checked.
- **The AI** is called straight from the browser with a key the learner pastes under *AI settings* (Anthropic, OpenAI or Google, as in SFD Studio). The key is kept only in the page's memory. The feedback and the answers are grounded in the author's reference diagram, the learner's diagram and the learner's own game.
- **One evaluation, shared**: the evaluation's steps and its two prompts are in `src/sfd/evaluate.js`, used both by the app and by the test page in `tests/`, so the tests run exactly the code a learner gets. The reading call runs at temperature 0 (a model that does not take one is asked again without it, and Gemini 3.5 and later, which Google says ignore it, are not sent one; the record then says "not accepted"); the wording runs at the model's default. Every evaluation in the record carries the app's version, these settings, and the time and tokens of each AI call.
- **Importing a diagram**: *Import a diagram (JSON)* loads a diagram saved from this page or from SFD Studio (`my-model.json`), or the last diagram in a modelling record. The canvas restarts with it, and the record notes the import as a step, with SFD Studio's question about where the model comes from.
- **The record**: one record for the session, in SFD Studio's modelling-process format (`bluejay-modelling-process`, version 1, SHA-256 chain). It holds every change to the diagram, every exchange with the AI and every reason the learner gives, and, in time order between them, each game played: a `game` event when it starts, a `week` event for each week played and a `game_end` event. The downloaded file opens, verifies and replays in SFD Studio, which passes over the game events in its replay.

The recording code (`src/sfd/process_log.js`) and the AI client (`src/sfd/llm_client.js`) are ports of SFD Studio's `process_log.py` and `llm_client.py`.

## Where the rules come from

The supply chain is that of the Beer Game as described in Sterman (1989), and the three computer-played positions use the ordering rule estimated in that paper.

The supply game follows it with two changes: the units are renamed (keg, pub, brewery), and the order delay is removed, so delivery takes three weeks from ordering.

Word of mouth adds four more: the pub's customers do not wait, the crowd depends on how it was served, the cellar has a limit, and there is no money. The numbers behind these (cellar size, how fast the crowd grows and recovers, how many people one turned-away customer puts off) are design choices of this game, not estimates from any source. They are set in `CFG` at the top of `src/engine.js`.

## Files

- `index.html`: the whole app in one file. This is all GitHub Pages needs.
- `src/`: the source (`engine.js` for the rules, `ui.js` for the screen, `style.css`, `body.html`) and `test_engine.js`.
- `build.py`: joins the source into `index.html`, and builds the test page `tests/runner.html`. Run `python3 build.py`. It also sets `APP_VERSION`, the version recorded with every evaluation: raise it whenever the evaluation, its prompts or its rules change.
- `tests/`: the performance tests: 59 test diagrams, the answer sheet listing their flaws, the test page and the marking. See `tests/README.md`.

## Licence

Copyright © 2026 Shahin Ashkiani.

- **The code** (the game, the modelling canvas, the assessment and the test page: `index.html`, `build.py`, `pyproject.toml`, the files in `src/`, and the `.js`, `.html` and `.css` files in `tests/`) is licensed under the GNU Affero General Public License, version 3 or any later version (AGPL-3.0-or-later). See `LICENSE`. You may use, change and share it, provided that what you share stays under the same licence; if you run a changed version for others to use over a network, you must offer them its source code.
- **Everything else** (the test diagrams in `tests/diagrams/` and `tests/hand/`, the answer sheet, and the documentation, including this README) is licensed under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0). See `LICENSE-CC-BY-SA-4.0.txt`. You may use, adapt and share it, crediting Beer Game Lab and Shahin Ashkiani, provided that adaptations are shared under the same licence.

## Reference

Sterman, J. D. (1989). Modeling managerial behavior: Misperceptions of feedback in a dynamic decision making experiment. *Management Science*, 35(3), 321–339.

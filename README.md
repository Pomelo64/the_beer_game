# Beer Game Lab

*Play the Beer Game, then model it.*

A one-player version of the Beer Game, following Sterman (1989). You are the retailer: you ship cases of beer to your customers and order more from a wholesaler. The wholesaler, distributor and factory are played by the computer.

Play it at the GitHub Pages address of this repository.

**Idea and design: Shahin Ashkiani.** The code was written by Claude (Anthropic) under his supervision. The drawing canvas, the AI connection and the recording of the modelling process are taken from SFD Studio, also by Shahin Ashkiani.

The game is the first part of an exercise in system dynamics. To do the exercise that follows it, a player needs the basics of stock-and-flow diagrams. Anyone can play the game itself.

## Help on screen

The first time someone plays, a short tour of speech bubbles points to each part of the screen and says what it shows. It opens with the goal of the game and what counts against it. The **Show me around** button repeats it at any time. During a game, a bubble also appears the first time something important happens: the wholesaler runs short, or customer orders go on the backlog.

Throughout the game, a line under the score says what adds to it. Each time the cost goes up, the number blinks from white to red: pale for an ordinary week, hot red for a bad one.

## The game

- Each week customers order cases of beer, one case each. You ship their cases from your inventory. An order you cannot fill goes on your backlog: customers never cancel, they wait, and the backlog is filled first when cases arrive.
- Your order reaches the wholesaler at once. Cases you order now arrive three weeks later, if the wholesaler has them. What it cannot send goes on back order.
- A case in your inventory costs £0.50 a week. A case on your backlog costs £1 a week. There are no other costs.
- Customer orders are 4 cases a week, then 8 from week 5. The game stops after 36 weeks; the player is told it runs for up to 50.
- The score is your total cost.

The people on screen are the customers: coming in, with their orders filled, or waiting on the backlog. One box is one case.

A second game, *word of mouth* (customers who are not served leave and tell others), is hidden for now. Its code is kept in `src/engine.js` and `src/ui.js`; the opening screen's choice between the two games is hidden in `src/body.html`.

## After the game: how your store did

The results open with a message built from the player's own game: their cost against the lowest the game allows (£31, found by a computer search over the retailer's orders with hindsight, in `CFG.best`), how much of it came from cases held and how much from cases on backlog, and, where they happened, weeks with orders on the backlog, cases piling up or sitting idle, orders far above demand and weeks the wholesaler ran short.

Below it, the player's answer to the end-of-game question (written before seeing any results) is shown with an AI comment on it: what the explanation gets right, what it leaves out set against the facts of their own game, and a question that leads into modelling. The comment uses only the game record and the summary, and is recorded as an exchange with the AI. Without an AI key, a note says where to add one, and the comment follows once the key works. A highlighted box then invites the player to model the store, with a **Make sense of it!** button that opens the modelling tab. It calls the results the reference mode, the pattern the diagram should help explain, and says plainly that the diagram cannot run, since it has no equations. Below come the two charts of the store, the reference mode, and the whole chain, folded away.

In the **Model your store** tab, a *Your reference mode* panel above the canvas holds the same two charts, the player's words and the AI's comment, once a game has ended. The evaluation's final slide connects the player's words to their diagram: what of their explanation the diagram already shows, and what it does not show yet.

## After the game: modelling it

Once a game starts, the page has two tabs: **Run your store** and **Model your store**. In the model tab the learner draws a stock-and-flow diagram of the store, has it marked by an AI against an answer key, and can ask the AI questions about it. The tab is open from the first week to the end, so the learner can draw while playing, after it, or both. The diagram carries over to the next game.

While a game is running, the AI is given only the weeks already completed, and nothing from the distributor or factory, which the player cannot see.

- **The canvas** is SFD Studio's drawing canvas (`src/sfd/canvas.html`), copied unchanged. The build makes two changes to it: it hides Edit mode, since this exercise has no equations, and it draws flow pipes as straight lines. With the canvas's original setting, cytoscape 3.30.2 sometimes bent a pipe and an information link that join the same two elements, for example on hovering the stock. It runs in a frame and talks to the page through the same messages it uses with Streamlit.
- **The check** works in three layers. Notation rules (`src/sfd/marking.js`) check that the diagram is a valid stock-and-flow diagram. The AI then reads which part of the game each element stands for. Finally, rules check whether the diagram works the way the game does (ten mechanisms, eight of them required, and two optional parts: the delivery delay and the costs per case). Notes are added when an element is drawn as the wrong type, including a constant drawn as a stock, and when something changes a constant. An observation on the order decision (whether it takes the cases on order into account) is added, unmarked, when the diagram has an order flow. The AI only reads the diagram and words the feedback: pass or fail is decided by the rules. `src/sfd/test_marking.js` tests the rules on the reference, on the authors' first draft, on alternative correct and wrong ones, and on a learner's test diagram with two flows of the same name. Every check, with the labels the AI gives and the instructions it is given, is listed in [ASSESSMENT_CHECKS.md](ASSESSMENT_CHECKS.md).
- **The reading** (the AI's one judgment) is given how the game works, the learner's task, the game's concepts and the diagram, with every element numbered. The AI answers by number, so names it copies or rewords cannot lose an element. If it leaves any element out, it is asked once more for those; if it still does, no verdicts are given and the learner is told which elements could not be read. The reference diagram is not given to this call, so that elements are read by their role in the learner's own structure, not by resemblance to the reference.
- **Two elements with the same name** cannot be told apart in the saved diagram, since the canvas saves every reference by name. The check keeps them apart (a flow's ends are matched by position, and a link to the shared name goes to the copy nearest where it comes from), and notation point N1 asks the learner to rename one.
- **The feedback** is a short set of slides: the overall assessment first, then how the diagram was read, the notation, one slide per mechanism that does not work yet, and a next step. Each problem is shown on the learner's own diagram as they drew it (`src/sfd/picture.js`), zoomed to the spot, with a hint first and the answer on request. **Download the feedback (PDF)** prints every slide, after a cover with the learner's game, their diagram, what they wrote at the end of the game and the AI's comment on it, through the browser's own *Save as PDF*, so the pictures stay sharp and nothing is loaded from outside. Every page's margin names the repository (in browsers that print page margins, such as Chrome and Edge); the cover and the last page link to it; and the text also holds an attribution line in transparent ink, invisible on the page but kept in the PDF's text. Where the page cannot print (inside a frame, as on claude.ai), the same pages are saved as a web page to print from. The record notes each download.
- **The reference** is the authors' stock-and-flow diagram of the retailer, in `src/sfd/key.js`, also given to the AI in conversations: a backlog of customer orders (filled by the incoming orders, emptied by the orders filled), the cases on order (filled by the orders placed, emptied by the arrivals), the inventory (filled by the arrivals, emptied by the shipments) and the total cost (filled by the cost per week). The customer demand, the order decision and the wholesaler's capacity are outside inputs. The inventory and the backlog inform the shipments, which inform the orders filled, and both inform the cost per week. Three constants are optional: the delivery delay, the holding cost per case and the backlog cost per case.
- **The AI** is called straight from the browser with a key the learner pastes under *AI settings* (Anthropic, OpenAI or Google, as in SFD Studio). The key is kept only in the page's memory. The feedback and the answers are grounded in the author's reference diagram, the learner's diagram and the learner's own game.
- **One evaluation, shared**: the evaluation's steps and its two prompts are in `src/sfd/evaluate.js`, used both by the app and by the test page in `tests/`, so the tests run exactly the code a learner gets. The reading call runs at temperature 0 (a model that does not take one is asked again without it, and Gemini 3.5 and later, which Google says ignore it, are not sent one; the record then says "not accepted"); the wording runs at the model's default. Every evaluation in the record carries the app's version, these settings, and the time and tokens of each AI call.
- **Importing a diagram**: *Import a diagram (JSON)* loads a diagram saved from this page or from SFD Studio (`my-model.json`), or the last diagram in a modelling record. The canvas restarts with it, and the record notes the import as a step, with SFD Studio's question about where the model comes from.
- **The record**: one record for the session, in SFD Studio's modelling-process format (`bluejay-modelling-process`, version 1, SHA-256 chain). It holds every change to the diagram, every exchange with the AI and every reason the learner gives, and, in time order between them, each game played: a `game` event when it starts, a `week` event for each week played and a `game_end` event. The downloaded file opens, verifies and replays in SFD Studio, which passes over the game events in its replay.

The recording code (`src/sfd/process_log.js`) and the AI client (`src/sfd/llm_client.js`) are ports of SFD Studio's `process_log.py` and `llm_client.py`.

## Where the rules come from

The Beer Game was developed at MIT in the early 1960s (Martinez-Moyano, 2024). This version follows the game as Sterman (1989) describes it: its four positions (retailer, wholesaler, distributor, factory), its unit (cases), its costs, its customer demand, its two-week shipping and production delays, and the ordering rule estimated in that paper, which the three computer-played positions use. It differs in four ways:

- one person plays, as the retailer;
- the mailing delay for orders is removed: an order reaches the supplier at once and is acted on the following week, so cases arrive three weeks after ordering, not four;
- the game stops after 36 weeks;
- the computer-played positions aim for a stock that keeps the chain in balance at the start (14.72 cases), not the 17 of Sterman's estimates.

Like Sterman's game, it leaves out much of what a real retailer faces: customers never cancel, word of mouth does not change how many come, and there are no prices, revenue or competitors.

### The equations

Weeks $t = 1, \dots, 36$. Positions $i = 1$ (retailer) to $4$ (factory); position $i+1$ supplies position $i$. Each position has an inventory $I_i$, a backlog $B_i$, and two weeks of shipments in transit, $T^1_i$ (arriving next week) and $T^2_i$ (the week after). In `src/engine.js`, `beginWeek` runs the first five lines below and `endWeek` the orders.

Incoming orders, read and filled the same week:

$$D_1(t) = 4 \text{ for } t < 5, \quad 8 \text{ for } t \ge 5; \qquad D_i(t) = O_{i-1}(t-1), \quad i = 2, 3, 4$$

Arrivals, shipments, inventory and backlog:

$$A_i(t) = T^1_i(t-1), \qquad X_i(t) = \min\{ I_i(t-1) + A_i(t),\; B_i(t-1) + D_i(t) \}$$

$$I_i(t) = I_i(t-1) + A_i(t) - X_i(t), \qquad B_i(t) = B_i(t-1) + D_i(t) - X_i(t)$$

Shipping (and the factory's production) takes two weeks:

$$T^1_i(t) = T^2_i(t-1), \qquad T^2_i(t) = X_{i+1}(t) \;\; (i = 1, 2, 3), \qquad T^2_4(t) = O_4(t-1)$$

Cost, with $h = £0.50$ and $b = £1$ per case per week; the score is $C_1(36)$:

$$C_i(t) = C_i(t-1) + h\, I_i(t) + b\, B_i(t)$$

Orders: the player chooses $O_1(t)$. The other positions follow Sterman's anchoring-and-adjustment rule, with $\theta = 0.36$, $\alpha_S = 0.26$, $\beta = 0.34$ and $S' = 12 + 8\beta = 14.72$:

$$\hat{D}_i(t) = \theta D_i(t) + (1 - \theta) \hat{D}_i(t-1), \qquad SL_i(t) = T^1_i(t) + T^2_i(t) + B_{i+1}(t) \;\; (i = 2, 3), \qquad SL_4(t) = T^1_4(t) + T^2_4(t)$$

$$O_i(t) = \max\left\{0,\; \operatorname{round}\left[\hat{D}_i(t) + \alpha_S\left(S' - (I_i(t) - B_i(t)) - \beta\, SL_i(t)\right)\right]\right\}$$

At the start every position has $I_i = 12$, $B_i = 0$, $T^1_i = T^2_i = 4$, $O_i = 4$ and $\hat{D}_i = 4$.

The word-of-mouth game, hidden for now, changes the retailer's customers: they do not wait, the crowd depends on how it was served, the inventory has a limit, and there is no money. The numbers behind these are design choices of this game, not estimates from any source, set in `CFG` at the top of `src/engine.js`.

## Files

- `index.html`: the whole app in one file. This is all GitHub Pages needs.
- `src/`: the source (`engine.js` for the rules, `ui.js` for the screen, `style.css`, `body.html`) and `test_engine.js`.
- `build.py`: joins the source into `index.html`, and builds the test page `tests/runner.html`. Run `python3 build.py`. It also sets `APP_VERSION`, the version recorded with every evaluation: raise it whenever the evaluation, its prompts or its rules change.
- `ASSESSMENT_CHECKS.md`: every check of the assessment: the notation rules, the 16 labels the AI gives, the ten structures and the type notes checked on those labels, their known limits, and the AI's instructions word for word.
- `docs/supporting_information.pdf` (and its source, `.md`): the same text as the paper's supporting information.
- `tests/`: the performance tests: 58 test diagrams, the answer sheet listing their flaws, the test page and the marking. See `tests/README.md`.

## Licence

Copyright © 2026 Shahin Ashkiani.

- **The code** (the game, the modelling canvas, the assessment and the test page: `index.html`, `build.py`, `pyproject.toml`, the files in `src/`, and the `.js`, `.html` and `.css` files in `tests/`) is licensed under the GNU Affero General Public License, version 3 or any later version (AGPL-3.0-or-later). See `LICENSE`. You may use, change and share it, provided that what you share stays under the same licence; if you run a changed version for others to use over a network, you must offer them its source code.
- **Everything else** (the test diagrams in `tests/diagrams/` and `tests/hand/`, the answer sheet, and the documentation, including this README) is licensed under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0). See `LICENSE-CC-BY-SA-4.0.txt`. You may use, adapt and share it, crediting Beer Game Lab and Shahin Ashkiani, provided that adaptations are shared under the same licence.

## References

Martinez-Moyano, I. J. (2024). History of the Beer Game. *System Dynamics Review*, 40(2), e1767. https://doi.org/10.1002/sdr.1767

Sterman, J. D. (1989). Modeling managerial behavior: Misperceptions of feedback in a dynamic decision making experiment. *Management Science*, 35(3), 321–339.

---
title: "Supporting information"
subtitle: "What to build next? Innovating support systems for system dynamics education and practice, from framework to prototype"
geometry: margin=2.2cm
fontsize: 10pt
mainfont: DejaVu Serif
---

# S. The checks of Beer Game Lab's assessment

This supplement sets out every check that Beer Game Lab's assessment makes. The checks are the same in versions 2.3 to 2.3.2; the paper's tests used version 2.3. The code is at <https://github.com/Pomelo64/the_beer_game>, where the same text is kept as `ASSESSMENT_CHECKS.md`.

## S0. How the assessment works

The assessment runs in four steps. Two are done by rules, written as code in the app; two are done by a language model. The rules are deterministic: the same diagram with the same labels always gets the same findings.

1. **Notation (rules).** Rules N1 to N8 and W1 to W2 (Table S1) read the learner's diagram alone and ask whether it is drawn by the rules of stock-and-flow notation.
2. **Classification (language model).** The model is given how the game works, the task, the 16 parts of the game, C1 to C16 (Table S2), and the learner's diagram with every element numbered. It returns one thing: a label for each element, the code of the part it stands for, or "not part of the game". It does not judge whether the diagram is right, is not shown the reference diagram and is not told what the rules check. An element may carry several labels, and several elements may carry the same label.
3. **Structures and types (rules).** Rules M1 to M10 (Table S3) check, on those labels, whether the diagram contains the structure that shows each of the game's ten mechanisms. Rules K1 to K4 (Table S4) compare each element's type with the type of the part it was labelled as.
4. **Wording (language model).** The model is given the findings, how the game works and the task, and words them as slides, a hint first and the answer on request. It is told the findings are final and cannot change them; if the call fails, the slides use the rules' own text.

The language model therefore decides only what each element is; the rules decide what is wrong. The model still affects the findings through its labels: if it labels an element as the wrong part, the rules test the wrong structure.

**An example.** In the worked example of the paper, the model labels the stock "waiting customer orders" C3 (the backlog), the stock "ordered cases" C2 (the cases on order) and the auxiliary "wholesaler's capacity" C12. Rule N2 finds the link from "wholesaler's capacity" into the stock "ordered cases": an error, since a stock changes only through its flows. Rule M7 looks for a flow labelled C8 that drains a stock labelled C3, and for a chain of links from that stock to a flow labelled C9 or C8. With the link from "waiting customer orders" to its outflow removed, no such chain exists: M7 is missing, an error.

Each finding is either an error, which the learner is asked to correct, or a point to check, which may be intended. Only W1 and W2 are points to check. An element labelled "not part of the game", a missing structure and a wrong type are errors.

In the tables, an element **informs** another when a chain of information links runs from the first to the second without passing through a stock. A flow **fills** the stock at its downstream end and **drains** the stock at its upstream end. "A C3 stock" means any stock the model labelled C3.

## S1. Notation rules (step 1)

| Rule | Finding | The diagram breaks the rule when | Why |
|:--|:----|:-------------------|:--------------|
| N1 | error | two elements have the same name | a reader, and the check, cannot tell which one a link goes to |
| N2 | error | a link points into a stock | a stock changes only through its flows |
| N3 | error | a link starts or ends at a cloud | a cloud is outside the model: nothing is read from it or sent to it by a link |
| N4 | error | a flow runs to or from an element that is not a stock (an auxiliary or another flow) | flows carry material between stocks, or to and from clouds |
| N5 | error | a flow is not attached at one end | |
| N6 | error | neither end of a flow is a stock | the flow fills and drains nothing |
| N7 | error | a flow leaves and enters the same stock | the flow changes nothing |
| N8 | error | no flow fills or drains a stock | the stock never changes |
| W1 | point to check | no link informs a flow | what sets its rate? This is fine if the flow is meant as an outside input |
| W2 | point to check | an auxiliary informs nothing | it affects nothing in the diagram |

## S2. The 16 parts of the game: the labels of step 2

The model judges by meaning and by the element's place in the structure (what a flow fills and drains, what a link informs), not by its name: learners name things in their own words. If it leaves an element unlabelled, it is asked once more; if it still does, no findings are given.

| Label | Part | Type | What it is |
|:--|:-------|:-----|:--------------|
| C1 | inventory | stock | cases on hand at the retailer |
| C2 | cases on order | stock | cases ordered but not yet arrived, including any the wholesaler holds on back order; may be drawn as several stocks in a row |
| C3 | backlog | stock | customer orders received and not yet filled: customers waiting for their cases |
| C4 | total cost | stock | the cost added up so far |
| C5 | orders placed | flow | the retailer's orders, which fill the cases on order |
| C6 | arrivals | flow | cases arriving, from the cases on order into the inventory (or between stocks of a chain of cases on order) |
| C7 | incoming orders | flow | customer orders arriving each week, which fill the backlog |
| C8 | orders filled | flow | customer orders filled, which drain the backlog |
| C9 | shipments | flow | cases going out of the inventory to customers |
| C10 | cost per week | flow | the cost added each week, which fills the total cost |
| C11 | customer demand | outside input | how many cases customers order each week |
| C12 | the wholesaler's capacity | outside input | what the wholesaler is able to send |
| C13 | the order decision | outside input | how many cases the player orders (may also be modelled) |
| C14 | delivery delay | constant, optional | the three weeks a delivery takes |
| C15 | holding cost per case | constant, optional | the £0.50 a week each case in inventory costs |
| C16 | backlog cost per case | constant, optional | the £1 a week each case on backlog costs |

## S3. Structures checked on the labels (step 3)

Each rule checks one structure; the structure shows one mechanism of the game. When the structure is present the mechanism is shown; when it is not, it is missing, an error. Eight structures are required and two important: the overall assessment counts the required ones present ("6 of 8 required mechanisms work"), and every missing one, required or important, gets a slide, the required first. O1 and O2 only note that an optional part is drawn and are never errors. The titles in the last column are the ones the learner sees.

| Rule | Weight | Structure required | Mechanism it shows |
|:--|:--|:-------------|:----------|
| M1 | required | a C6 flow drains a C2 stock and fills a C1 stock | **Deliveries take time.** Cases ordered take three weeks to reach the inventory; until then they are on order. |
| M2 | required | a C5 flow fills a C2 stock | **Orders pile up while you wait.** Each order adds to the cases the retailer is waiting for. |
| M3 | required | a C2 stock exists; a C12 element informs a C6 flow; no flow drains a C2 stock into a cloud | **Nothing you order is lost.** When the wholesaler runs short, it sends what it can and keeps the rest on back order. |
| M4 | required | a C1 stock informs every C9 flow (if there is none, every C8 flow) | **You can ship only what you have.** Only cases in the inventory can be shipped. |
| M5 | important | at least one C9 and one C8 flow exist, and each is tied to one of the other: the same element, or one informs the other | **Every case shipped fills an order.** Each case that leaves the inventory fills one customer order. |
| M6 | required | a C7 flow fills a C3 stock, and every flow that drains a C3 stock is labelled C8 | **Unfilled orders wait on the backlog.** An order that cannot be filled goes on the backlog; customers never cancel. |
| M7 | required | a C8 flow drains a C3 stock, and a C3 stock informs a C9 flow or a C8 flow that drains a C3 stock | **The backlog is filled from inventory.** What is shipped depends on the orders waiting and the cases in inventory. |
| M8 | important | a C11 element informs a C7 flow | **Demand comes from outside.** The retailer does not choose how many cases customers order. |
| M9 | required | the first C10 flow that fills a C4 stock is informed by a C1 stock and by a C3 stock, and no flow drains a C4 stock | **Your cost adds up, and never falls.** Each week every case in inventory costs £0.50 and every case on backlog £1. |
| M10 | required | a C10 flow exists, and no C5 or C6 flow informs the first one | **Ordering costs nothing.** Placing an order is free, and so are the cases. |
| O1 | optional | a C14 element informs a C6 flow | **The delivery delay is shown.** |
| O2 | optional | a C15 and a C16 element each inform a C10 flow | **The cost per case is shown.** |

The order decision (C13) is not checked. When the diagram has a C5 flow, the feedback adds an observation, never an error: whether the order decision is informed by a C2 stock, that is, takes the cases already on order into account.

## S4. Types checked on the labels (step 3)

Each note is an error. Elements labelled C11 to C13, the outside inputs, may be drawn as any type and are not checked.

| Rule | The diagram has | Why it is wrong |
|:--|:-----------|:-----------|
| K1 | an element labelled C1 to C4 drawn as a flow or an auxiliary | the part accumulates: it is a stock |
| K2 | an element labelled C5 to C10 drawn as a stock | the part is a rate: a flow |
| K3 | an element labelled C14 to C16 drawn as a stock or a flow | the part is a constant: an auxiliary that nothing changes |
| K4 | an element labelled C14 to C16, drawn as an auxiliary, with links pointing into it | nothing in the game changes a constant |

## S5. Known limits of the rules

The rules find only the flaws they were written to find, and accept only the correct variants they were written for, so a correct diagram that departs from the reference in a way they do not anticipate can be flagged. This is the cost of verdicts that are predictable and can be checked, as the paper's limits of the demonstration explain. The cases on order (C2) may be drawn as a chain of stocks in a row, as one diagram of the test set does; other departures are not anticipated. For example, a backlog (C3) drawn as two stocks is flagged however the flow between them is labelled, since a flow out of a C3 stock that is not labelled C8 reads as customers cancelling (M6), and a total cost (C4) drawn as two stocks, each with its own C10 flow, is flagged by M9, which examines only the first C10 flow; for the same reason, M10 misses a link from a C5 flow into the second C10 flow. None of the test set's correct diagrams departs from the reference in these ways, so the test results do not cover them.

## S6. What the language model is given

Both calls are given the same description of the game and the same task, word for word as below. Neither is given the reference diagram or the learner's own game.

**How the game works**

> The learner plays the retailer in a one-player version of the Beer Game (factory, distributor, wholesaler, retailer). Each week customers order cases of beer, one case each. The retailer ships cases to them from its inventory and orders more cases from its wholesaler. The wholesaler gets the order at once and says what it can send; the cases reach the retailer three weeks after it ordered them. When the wholesaler runs short it sends what it can and keeps the rest on back order, to send later: nothing ordered is lost. A customer order the retailer cannot fill goes on its backlog. Customers never cancel: they wait, and the backlog is filled first when cases arrive. Each week every case in inventory costs £0.50 and every case on backlog costs £1. These are the only costs: ordering and the cases themselves are free. The player's one decision each week is how many cases to order, and the goal is to keep the total cost low.

**The task given to the learner**

> Draw a stock-and-flow diagram of your store that shows how the game works: how cases reach your inventory and leave it, what happens to customer orders you cannot fill, and what your cost depends on. Your orders can come from outside the diagram, as an input. Name things in your own words. No equations are needed.

### The classification (step 2)

The call runs at temperature 0. Its instructions:

> You read a learner's stock-and-flow diagram of the retailer in a one-player Beer Game and say which CONCEPT of the game each of the learner's elements stands for.
>
> Judge by meaning and by the element's place in the structure (what a flow fills and empties, what a link informs), not by its name alone: learners use their own words.
>
> An element may stand for several concepts when it plays several roles (a flow from a cloud straight into the inventory, with no cases on order, can be both "orders placed" and "arrivals"). A concept may be drawn as several elements (cases on order as two stocks in a row).
>
> Map an element by the role it plays even if it is drawn as the wrong kind (a stock drawn as an auxiliary): the rules notice the kind themselves.
>
> An element that stands for no concept is an extra: give a short, neutral comment on it.
>
> You only map. Do not judge whether the diagram is right.
>
> Every element has a number (E1, E2, ...). Refer to elements only by their numbers. Two elements may have the same name: the numbers tell them apart, and so do a flow's ends.
>
> Answer for every element: each number appears exactly once, either in "elements" or in "extras".
>
> Reply ONLY with JSON, no markdown fences: {"elements": [{"id": "E1", "concepts": ["C1"], "reason": "<a few words>"}], "extras": [{"id": "E2", "comment": "<one short sentence>"}]}

Its request holds, in order: how the game works; the task; the 16 parts of Table S2, each with its name, type, meaning and a few example names; and the learner's diagram, with every stock, flow and auxiliary numbered (E1, E2, ...), each flow's two ends, and every information link. Names are shown but never matched on: the model answers by number.

### The wording (step 4)

The call runs at the model's default temperature. Its instructions:

> You write the feedback slides a beginner sees after their stock-and-flow diagram of the retailer in a one-player Beer Game has been checked. The verdicts come from fixed rules and are final: never contradict them, add problems, or call something fine that the rules say does not work.
>
> Voice: warm, encouraging and explanatory, in plain English for a beginner. Praise only what the rules confirm, and name it specifically. Frame each problem as the next thing to understand. Never use the word "wrong". Be honest about how far the learner is.
>
> Give hints, not answers: do not tell them which link or flow to add. Say what the game does in general terms. You are not given the learner's game, so never cite weeks or numbers from it.
>
> Reply ONLY with JSON, no markdown fences: {"headline": "<one sentence>", "overall": "<2-4 sentences>", "slides": {"<mechanism id>": "<2-3 sentences: what the game does, ending with the hint question>"}, "wrap": "<1-2 sentences: the single most useful next step>"}

Its request holds how the game works, the task, and the findings: the counts of required and important mechanisms shown, the mechanisms shown, each missing mechanism with what the game does and the rule's own hint, the notation findings, the optional parts drawn, any change since the learner's last submission, and the observation on the order decision. If the call fails, the slides are worded by the rules' own text.

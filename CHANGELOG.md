# Changelog

Players see a short version of this under **Settings**. Update `js/version.js` at the same time.

## 2.19, January 2, 2027

**Bond angles in 3D, and a tutorial on VSEPR.**

- The bond angle step is a ball-and-stick model in 3D. Drag beside it to turn it. Drag a ringed atom, or move the slider, to change the angle. "Flat" turns the two bonds to face you, so what you see is the real angle.
- Arrows and two bars show the pushes: the two bonds push each other apart, and everything else pushes them together. They're equal only at the stable angle. Guided shows them from the start, and Exam shows them after you answer.
- The magnets and glowing spots are gone. The angle goes exactly where you put it.
- The rules under the slider run from small to big, like the slider, with a line from each one to its spot. Tap a rule to try it.
- `js/push.js` works out the pushes: each region is a point on a ball, and points push apart with 1/distance². One rule, that a lone pair pushes 1.25 times as hard as a bond, gives 109.5° for CH₄, 106.7° for NH₃ (measured: 107°) and 104.4° for H₂O (measured: 104.5°). For other molecules, the pushes are scaled to balance at the measured angle.
- Molecule shapes (`js/vsepr.js`, `#/vsepr`): 14 short steps on VSEPR with the same model. Push it out of shape, let go, and watch it settle. It has four quick checks, and a page where you can try every shape from 2 to 6 regions. Review cards and exam lessons about shapes open it too.
- Fixed: since 2.17, a style meant for the exams put pale ovals over the symbols in the periodic table. `tests/styles.test.js` now checks for that.

## 2.18, January 1, 2027

**Exams are full pages.**

- The practice exams, lessons and "Build your own" fill the screen. The title, the way back and Home stay at the top, and the buttons stay at the bottom. On a wide screen, the exams and their versions sit side by side.
- Each page has its own address, so Back goes to the page before, as on any website. `#/exam/m1/know`, `/lessons`, `/plan`, `/lesson/lewis` and `#/exam/own` are new.
- Escape no longer shuts an exam.

## 2.17, January 1, 2027

**Practice midterms and finals.**

- Midterm 1 (17 questions, 94 points), midterm 2 (19, 84) and the final (27, 124), three versions of each. The questions are our own, in the style of CHEM 3A, with points and a scorecard for each one.
- **Exam** is the whole paper with no help. Structures are drawn on screen: tap a bond, an atom or an arrow. Then you get the paper back marked, with the scorecard line behind every lost point. Work on paper counts: change a score by hand if a grader would.
- **Guided** teaches the idea behind each question first, with a worked example, then checks each step and explains it.
- 55 lessons, one for each kind of question: the idea, the steps, a worked example, the usual mistake and quick questions. "Your plan" puts the ones that cost the most points on top, and drills them.
- "Know by heart" has the tables to learn for each exam, and opens the matching Match up decks.
- `papers/` has every exam as a PDF with room to work, an answer key with the scorecards, and a tutor guide for each exam. `tools/make_papers.py` makes them from the same questions.
- `js/mockmark.js` marks line by line from the scorecard: wrong units, rounding, a missing lone pair, or a mistake that follows from your own earlier answer. Numbers are checked with every sensible molar mass and rounding.
- Checked by two outside readers. One answered every question without seeing the key. The other flipped a coin to answer right or wrong, and said what each answer should score.
- The save service can hold extra versions for chosen accounts (`PAPERS`).
- "Practice exam" on the first page is now "Practice exams". The sheet you build yourself is under "Build your own".
- `tests/mock.test.js` builds every exam, checks the arithmetic and the chemistry, and marks right and wrong answers of every kind.

## 2.16, December 31, 2026

**Written structures follow OpenStax 4.4 and 4.5.**

- Lone pairs were placed one after another, so two on the same side came out lopsided (water, CO₂, CH₂O, KrF₂). They're now placed together: on the sides of the letter, and even.
- The layout is the book's. Chains run straight, bonds meet at right angles, NH₃ has its pair on top and an H underneath, and only centers like CO₃²⁻ and BF₃, and C=C, use 120°. Every resonance form keeps its letters in the same places.
- Formal charges sit beside their own atom, clear of dots, bonds and brackets. In NO₃⁻, two of them used to run together.
- The same drawing is used on the finish screen, in paper answers, exam pictures, review cards, worked hints and when the game draws the answer. Levels about shape still draw the answer nearer the real shape.
- The finish screen says "3D shape: bent".
- `tests/paperform.test.js` reads every drawing: 124 compounds, every resonance form, and the lone pairs on the bigger molecules.

## 2.15, December 30, 2026

**Suggests what to practice next.**

- `js/next.js` works out the next step for levels, Lewis structures, the book, Match up, the practice exam and Build a test. It looks at what was right the first time, over everything and over the last five rounds, and gives a reason in one sentence.
- Someone getting nearly everything right moves on after one clean round, gets longer rounds, stops counting electrons on every structure, and goes to a mix in Exam once they know every kind. After a hard round it repeats the round in Guided, and after two it goes back to the kind or level it builds on.
- The first page shows the suggestion under each kind of practice. After a break of ten hours or more with four or more ideas due, a quick review comes first. Each setup sheet opens on the suggestion, marked, and anything else is a tap away. The main button on the results follows it too.
- The save keeps the last 30 rounds (`past`): when, what, and how many were right the first time. Old saves work without it.
- `tests/next.test.js` plays it through as quick, steady and struggling players, and checks that everyone gets to the end.
- "Erase my stars and record" now clears Match up and practice exam scores too.

## 2.14, December 30, 2026

**Dr. Slug's new poses.**

- The 28 drawings in `assets/variants/` are in the game, as small pictures in `poses/`, made by `tools/make_slug_poses.py`. They line up with the moving puppet, so he changes pose without shifting. The motion comes from `assets/variants-anim.js`.
- One pose, one meaning (`js/poses.js`): thumbs up for right, a cheer for three in a row or a finished molecule, puzzled for a first miss, and covered in soot for a second miss on the same step. He holds the pointer during hints, worked answers and reviews, a clipboard for written questions and exams, and a magnifier when you check your paper.
- He moves when you do something, then keeps still while you think. With reduced motion on, he changes pose and doesn't move.
- Every level has an outfit on its setup sheet. Results have a party hat for three stars, and a graduation cap for three stars in Exam or 90% on a practice exam.
- On phones, Hint and Skip make room for him, so he never covers them.

## 2.13, December 30, 2026

**The model and the written structure, together.**

- When a molecule is finished, the board shows the Lewis structure in black on white, the way it's written on an exam, beside the turning 3D model. It has the lone pairs, brackets and charge, and the formal charges on the levels that teach them. Line drawings show for the bigger molecules.
- Both are large when there's room. When there isn't, one is a thumbnail, and a tap swaps them. They never overlap.

**Checking your paper, without the ticking.**

- The steps on screen already check the work, so the last step is now a review. It lists what to compare, one line at a time ("Same bonds and lone pairs"), puts any line you missed on screen first, and shows the correct drawing on the board.
- It ends with **I understand it** or **Add another practice problem**. The second adds a similar problem to the tube, on paper, and keeps the idea open until tomorrow. Explain questions end the same way.
- Entropy sums with one product no longer say "188.8 = 188.8".

## 2.12, December 30, 2026

**Sign up with an email. No password.**

- The first visit asks for an email, once. Everyone gets a code when they sign up, and it works on any phone or computer. **Save Progress** on the first page shows it any time.
- Type the same email somewhere else and the game knows you've played. Addresses on the service's list are emailed a link that opens the save. Everyone else types their code.
- Opening a save's link now takes one tap, or none on a device with no stars. An emailed link can hold a few saves, and they're put together.
- The service keeps a keyed hash of the address, not the address (`cloud/worker.js`). It sends at most one email a minute and five a day to an address.
- The code no longer shows on the results.
- A practice exam like the OpenStax exercises now always has at least one (a), (b), (c) list, if the topics have any. About one in several thousand came out without.

## 2.11, December 30, 2026

**Saves are backed up online.**

- The Cloudflare service in `cloud/` is running, and `js/config.js` points to it. Only slugchemistry.com uses it. Copies of the game anywhere else save in the browser, as before.
- The first results after a new code is made show the code and a link, once. After that it's in **Settings, Your save**.
- Stars from before this update go up on the next visit. If the service has lost a code, the browser's copy goes up under a new one.

## 2.10, December 30, 2026

**Links, and progress that survives updates.**

- **Links** (`js/links.js`): `#/level/lone`, `#/level/lone/H2O`, `#/read/4.4`, `#/round/lone/H2O,NH3`, `#/match/ions` and `#/exam/...`. A question's link carries its seed, so the numbers match. Copy buttons are on level cards, on each question, on results and on the exam. Opening a link leaves the round in progress alone and doesn't give stars.
- The address follows the game, so Back goes to the first page and a reload carries on with the same question.
- **The save format** (`js/save.js`) has a version number and upgrade steps. It keeps anything it doesn't recognize, so an old tab can't throw away what a newer version saved. It puts a copy aside at the start of each day, before each update, and before you erase or load anything. **Settings, Earlier saves** goes back to one.
- **Ids never change** (`js/ids.js`): levels, ideas and questions are saved by id, and `tests/ids.json` lists every id released so far, 2,331 of them. `tests/ids.test.js` stops an update that drops or renumbers one. Checked against every release since 2.1: nothing was ever lost.
- `tests/saves/` has real saves from seven old releases. Each one still opens with its stars, ideas, round and exam.
- A practice exam keeps its pages as they were made, so a printed sheet always matches its key. A question being worked on paper is asked again only if an update changed it.
- **Saves online** (`cloud/`): a small Cloudflare service that keeps a copy under a code. It's ready and tested, and off until its address goes in `js/config.js`.

## 2.9, December 30, 2026

**Questions set out like a CHEM 3A exam, and a second reader for every answer.**

- **Practice exam** has two forms. *Like a CHEM 3A final* follows a real UCSC final: a sheet of equations and constants, multiple choice you answer with a letter, a printed structure to mark up (lone pairs, hydrogen-bonding hydrogens, orbitals in the sigma and pi bonds), and long questions with titles. *Like the OpenStax exercises* gives one task and then (a), (b), (c) and so on, in 31 kinds (`js/sets.js`). New files: `js/molfig.js` draws black-on-white structures, `js/given.js` asks about them.
- **Parentheses.** `js/maths.js` adds them wherever two operations share a line, such as `(0.75 × 0.08206 × 295) ÷ 10.0`. It adds nothing else, and `tests/maths.test.js` checks that on 250,000 lines.
- **Blind review.** A separate model answered all 3,520 multiple-choice questions and 750 written parts without seeing the key, then compared. It agreed on 99.5% of the multiple choice, and no key was wrong. The gaps were in the written answers and are fixed: keys that left out part of what was asked, a few that were wrong, questions that needed a table of values, and unlikely equilibrium constants. A second round on the changed questions agreed on 283 of 283 multiple choice and 740 of 751 written parts, and those 11 are fixed too.
- **Printed numbers add up.** Some steps printed a rounded number and carried on with the full one, so the last digit could be off by one. Every step now starts from what's printed. `tests/sums.test.js` works out all 34,500 printed lines of arithmetic.
- Corrected chemistry: ethanol mixes with hexane, so that comparison is about water; CO₂ goes straight to gas at −78 °C; balancing in base is only asked for ions that exist in base; lithium and sodium metal no longer go into water solutions; the reason for osmosis; ring and amide nitrogens explain both sp³ (by counting) and sp² (with resonance).

## 2.8.1, December 30, 2026

**Practice exam fixes.**

- The printed sheet squeezed its answer spaces to a sliver, because they shared a class name with the periodic table. They have their own now, and a question's first line stays with its first part.
- Three light questions (`jump:up`) stopped the exam from opening. They have two steps, and the written version asked for three.
- Four particle questions (`kmt:`) have nothing to write down, so an exam could come out a question short. They aren't picked any more.
- Empirical formula questions with aluminum or calcium said the mass was "undefined". Masses now come from the same table the answers use.
- `tests/paper.test.js` now writes out every problem in the catalog, not only each level's core list: 13,813 questions from 1,262 problems.

## 2.8, December 30, 2026

**Every topic gets drilled.**

- A review of all 111 sections found that chapters 8 to 11 only had quick quizzes. Eight new levels: Squeeze it, heat it; Mixed, made and leaked; Warm it up; Add up the heat; Melt it, boil it; Stack the atoms; How strong is it?; Freeze lower, boil higher (`js/ch08.js`, `js/ch10.js`, pictures in `js/scenes5.js`). There are 61 levels now. `tests/middle.check.py` works out every answer again. It caught planted mistakes in all 21 kinds of problem.
- **Guided** rounds are built by `COACH.drill`. An idea you haven't got right twice comes up twice, an easier problem and then a harder one, with other ideas in between. Each round also asks quick questions from one of the book sections the level covers, the ones you know least first. All 89 sections that have quick questions belong to a level.
- **Match up** (`js/facts.js`, `js/match.js`): 29 decks and 347 pairs. Tap a word, then what goes with it. A miss tells you what it was, and the pair comes back. Levels offer their decks as a warm-up.
- **Practice exam** (`js/exam.js`): 4, 8 or 14 written questions from the topics you pick. Work on paper, or print it. Mark it with the answer key, see your score by topic, and practice what you missed in Guided. It keeps your exam if you leave.
- Balancing and limiting reactants start with a picture of what goes in: packed metal atoms, and gases that come in pairs.
- One question about representative elements is clearer, and labels that ran together in the energy hill and Boltzmann pictures are fixed.

## 2.7, December 29, 2026

**Chapters 16 to 20.**

- Eleven levels: Pass the electrons, Build a battery, Plate it, How fast is it?, Rate laws, Over the hill, Around the table, Metals with company, Colors and magnets, Inside the nucleus, Half and half again (`js/ch16.js`, `js/ch18.js`, pictures in `js/scenes4.js`).
- **I just read…** has six questions for each section from 16.1 to 20.6 (`js/ch20.js`).
- `tests/later.check.py` works out every answer again from its own constants. It caught 17 of 17 mistakes planted to test it.
- The game is now called Dr. Slug's Chemistry.
- Titles of ranking problems no longer list the items in the right order.

## 2.6, December 29, 2026

**Questions on paper.**

- The last problem of a round comes as an exam question: a stem, lettered parts and points (`js/paper.js`). You write it out, tap **I've written it**, and the hands-on steps check each part. Numbers are typed, in Guided too. At the end you mark your own page against the model answer. **Question** beside the steps shows it again.
- Miss part of one and three more drop in: two hands-on problems on the same idea, then a new one to write. After two rounds of that, the idea rests until your next review.
- 592 problems have a paper version. It uses the same numbers as the screen, and a problem keeps its numbers when you leave, skip or reload. **Settings, Questions on paper** has the end of each round, whenever it suits, or never. `tests/paper.test.js` reads every one.

**Chapters 13 to 15.** Six levels, 20 ideas and 175 problems, with a review for each idea (`js/ch13.js`, `js/scenes3.js`).

- **Two-way reactions**, **Push it, and it pushes back** and **ICE tables** (chapter 13), **Acids and pH** and **Buffers and titrations** (chapter 14), **Dissolve or drop** (chapter 15).
- `tests/equil.check.py` works out every answer again on its own.

**Changes**

- Exam says "Draw the Lewis structure of" and leaves the electron count to you. Guided still teaches the count, and so does a test you build with it switched on.
- Dr. Slug doesn't walk across any more. He stands in his spot, blinks, waves, dozes off if nothing happens, and dances when an answer is right (`js/idle.js`). The race in Exam is off by default. **Settings, Race Dr. Slug** brings it back.
- Chain mode is hidden by default. **Settings, Chain mode** shows its button on the first page.
- Ranking problems listed their atoms in the right order in the title, which gave the answer away. The title is now jumbled.
- A flask in the browser tab.

## 2.5, December 29, 2026

**Chapter 12, thermodynamics.** Three levels, 13 ideas and 164 problems, with a review for each idea.

- **Spread out** (12.1 and 12.2). What happens by itself, counting microstates by moving atoms between two boxes, whether entropy goes up or down, and ranking entropy.
- **Second and third laws** (12.3). ΔS = q ÷ T, adding up S°, the third law, and a slider that shows the entropy of the system, the surroundings and the universe as the temperature changes.
- **Free energy** (12.4). The four cases, ΔG = ΔH − TΔS, the temperature where a reaction switches direction, adding up ΔG°f, and linked reactions like ATP in a cell.
- Every number comes from the book's Appendix G. `tests/thermo.check.py` works out every answer again on its own.
- New chapters now plug in as packs. `js/pack.js` says what one looks like, and `js/ch12.js` is the first.

## 2.4, December 29, 2026

**Guided teaches before it asks.**

- **Review screens** (`js/review.js`). The first time an idea comes up you see two short screens: the key points with a picture, then a worked example that opens one step at a time. After that it's one quick reminder, or the full review again after a miss. **Review** beside the steps opens it any time, and it's free. **Settings, Review before questions** has every question, new ideas only, or never. Exam has none.
- **Counting.** Guided says where each number comes from: the corner of the box is the protons, the mass number minus the protons is the neutrons, the column is the valence electrons. Then it shows the multiplying and adding.

**Fixed after two independent bug reviews**, one of the code and one by playing every level and mode.

- *Points and progress.* Leaving after the last problem lost the level's stars. Skip, the back arrow or a reload could erase a miss or lose a finished count. A skipped problem could be traded for another and never come back. In a section quiz, a miss could cost nothing.
- *Saves.* Two open tabs overwrote each other. A copied save didn't come back after Erase. A damaged or very old save could stop the game from starting.
- *Building.* On a phone, tapped-in atoms could land under the electron bar. The outer atoms of SF₆ and SeF₆ joined each other instead of the center. The electron step now says to join the atoms first. Turning the phone during a hint changed the size of your drawing.
- *Exam* showed help it shouldn't: electrons in use, live atom counts and green seesaws while balancing, green percent bars, and the word Ice, Water or Steam. The last goal in chain mode had no way out, so it has **Give up**.
- *Chain mode.* A slow screen could drop atoms for the wrong goal, and a hint could be lost while a molecule was clearing.
- *Screens.* Formulas in messages showed their code (`H<sub>2</sub>O`). The Exam periodic table covered its own buttons. Skip stayed gray after more pills dropped in. Enter on a button pressed Submit instead. A chapter near the end of the book opened out of sight.

**Dr. Slug** has new art, a new crawl and a new wave (`js/slug.js`, `js/slugart.js`).

## 2.3.1, December 29, 2026

Two independent reviewers read every question, answer and explanation. No Lewis structure was wrong. What they found, now fixed:

- **Ranking hints.** The hint for ions with the same number of electrons, and for the pairs that break the trend (Mg and Al, P and S), pointed to the wrong order.
- **What's wrong with a drawing.** A molecule in two pieces said "Oxygen has no bond yet" when it had one. A wrong order of atoms now gets the chain spelled out (C–O–C). A formal charge message blamed an atom that was right.
- **Exam.** "Which is the coldest?" and two others showed a number pad and no choices. 26.85 °C is accepted for 300 K. The unweighted average of an element's isotopes no longer passes. "Write 18,600 in scientific notation" needs scientific notation.
- **Sig figs** in density, molarity, gas and heat questions match the numbers given.
- **Chain mode** goals written as formulas need the atoms in that order: CH₃CHO no longer accepts vinyl alcohol. Sulfur, phosphorus and chlorine say they can pass 8 outside this game.
- **Reasons.** The worked answers follow the book for atoms past row 2, say why the H in an acid sits on oxygen, and say which atom shares and why. Shape, light, mole and force explanations show the steps instead of repeating the answer.
- Names: tetraphosphorus decaoxide, and H₂⁺ is a hydrogen molecule minus one electron.
- The pill in the tube no longer gives away the orbital or the mystery formula.

## 2.3, December 29, 2026

- **Hint** (Guided only) works through the right answer and says why at each step. On a Lewis structure it builds the molecule in front of you, in the book's order (`js/worked.js`), then clears it so you can build it yourself. Everywhere else it fills in the answer with the reason. A hinted step earns 60% of its points, doesn't count toward mastering the idea, and adds an extra pill.
- **Skip** moves a problem to the end of the test tube, and you come back to it. A finished electron count stays finished.
- **Submit** replaces Lock it in, Lock the ions and the rest. It's always in the same place, right under the test tube.
- After the electron count, the empty board says what's next: "Step 2 of 2, Now draw Cl₂". Exam gave no sign that there was a second step.
- The row of dots is labeled **Valence electrons**, and the first structure of each game shows how to assign them.
- **Odd numbers of electrons.** Tapping an atom always added a pair, so NO could reach 12 of 11. A tap now adds the single electron when only one is left, and the game says which atom gets it and why.
- Messages in Guided give the reason, in short sentences.
- Elements you've used stay lit in the periodic table and can still be tapped. The number goes away once there are none left to place.

## 2.2.1, December 29, 2026

- Chain mode bug: after you cleared a molecule that wasn't the goal, the board was refilled for the next pill, so the goal could become impossible (H₂O₂ with no two oxygens side by side). The goal can now always be built.
- **Build a test** did nothing when pressed since 2.2, because it read a note only chain mode has. It opens again, and all 33 topics start from it in both modes.
- The "bonds each makes" row used numbers that looked like a count of what's left. Each atom now shows its bonds as lines, with no numbers.

## 2.2, December 29, 2026

- **Chain mode** (`js/chain.js`), from the opening page. Atoms sit in staggered columns. Swipe from one to a neighbor to share a pair of electrons, and swipe the same two again to share another. A molecule clears only when every atom is full, then the rest fall and new atoms drop in. Go over and it snaps, says which atom had too many, and drops an extra pill in the tube.
- The tube sets the goals, in ten ideas: two atoms, oxygen, nitrogen, carbon, double bonds, triple bonds, molecules by name only, electrons in all, shapes, and one row down. A round covers the seven you know least and ends on any molecule with 7 atoms or more. The board can always build the goal, and there's no timer.
- Guided shows single electrons in gold and lone pairs in pale blue, with a count on each atom you've joined. Exam shows none of that.
- Every molecule you make goes in a collection of 87. Names and formulas are checked in `tests/chain.test.js`.
- Chain mode follows the octet rule with no formal charges, so ions, CO, O₃ and the rule breakers stay in the levels.
- In the atom builder, a hint that arrived late could show up on the next problem. It no longer does.

## 2.1, December 29, 2026

- **UC Santa Cruz blue and gold.** The blackboard stays, now in a campus blue frame with a gold tray. The opening page looks out past the redwoods to Monterey Bay, and the stars you earn land in the night sky over the same bay (`js/campus.js`). Colors are the university's own: blue `#003c6c` and gold `#fdc700`.
- **You say how many electrons each bond holds.** A new bond starts dashed with a question mark, and you pick 1 each (2 total), 2 each (4 total) or 3 each (6 total) before it counts. Bonds to hydrogen or a halogen ask once per molecule. The board no longer stops you at the right number of dots, either.
- **A hand shows the moves on your first Lewis structure:** drag an atom from the periodic table, bring the next one close, then add a pair of electrons. Each one shows until you've done it once.
- The periodic table is set in Barlow Semi Condensed, so the letters are bigger in the same boxes.
- **A test tube to clear.** The problem you're on glows at the bottom. Get it right and it pops, and the rest fall. Miss it and an extra one on the same idea drops in, two pills later. Rush mode, which added pills on a timer, is gone.
- **Two modes.** Guided is the tutor. Exam has no help and one try. Both pick harder or easier problems to match how you're doing. Standard is gone, and stars earned there still count.
- **Ideas.** Every level is split into the ideas it teaches (`js/coach.js`). A round covers each idea at least once. Three dots show how well you know each one, and ideas come back for a quick review after 1, 3 and 7 days, then further apart. After three misses on one idea, it waits for the next review.
- **The tutor** (`js/tutor.js`). In the atom builder, an arrow carries the number from the periodic table to the control it belongs on, and a "You" tag shows which element you've built so far. When you count valence electrons, the number travels from its column to the atom. Once you know an idea, the tutor waits until you ask, slip or pause.
- **More problems** (`js/catalog.js`). 752 problems across the ideas, up from 270, with 124 molecules instead of 72. Many have new numbers every time. Checked against outside data in `tests/catalog.check.py`.
- In the atom builder, electrons are numbered in each shell, with the last one bigger and at the top. The follow-up question shows what changed with a dashed outline.
- At the end of a round, points count up, each star lands as the bar passes its mark, and Dr. Slug celebrates.
- Counts beside atoms in Lewis structures have square corners, so they don't look like electrons.

## 2.0, December 29, 2026

- Counts on everything you build. In the atom builder: protons in red, neutrons in gray, and a number on each shell that turns dark when the shell is complete.
- On Lewis structures, a number beside each atom shows how many electrons are around it. The same idea carries through formal charge, orbitals, ions, molecular orbitals, regions, sigma and pi, and bond energies.
- **Lewis structures** has its own button: just building, by type or one molecule at a time.
- **I just read…** makes a level from any section or chapter, 1 to 11 plus 21.1, with 189 new questions.
- The periodic table follows the color code of the common laminated study sheet, with names, masses and solid, liquid and gas marks. Early levels stop at argon, later ones at xenon. The gap in the middle explains the elements in the problem.
- Each box can show the number that helps: valence electrons, ion charge, electronegativity or subshell. Settings can fix the rows, the number and the colors.
- Laid out for a computer: the whole table along the bottom, questions beside the board, and keyboard shortcuts. Phones keep the stacked layout.
- The opening page is a whiteboard, and the game is played on a blackboard.
- The next problem's pill flies to the middle of the board and pops open. On a computer the pills wait at the far right, so the question sits next to the board.
- Dr. Slug races you for a speed bonus on Standard and Exam, with a time worked out from each problem's steps. On Guided he stands still.
- The periodic table steps aside for problems it can't help with, like significant figures.
- Background music with its own switch. The first tap is no longer silent.
- A new Dr. Slug.

## 1.5, December 29, 2026

- Checked by two independent reviews against UCSC's summer 2026 CHEM 3A schedules.
- Type number answers on Standard and Exam.
- Choosing the best structure, energy diagrams, orbital shapes, solubility, phases and scientific notation.
- Tested in Chrome 109 to 159.

## 1.0, December 29, 2026

- 33 levels, from atoms to a CHEM 3A style final, with saving and an optional AWS backup.

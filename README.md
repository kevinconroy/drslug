# Dr. Slug's Chemistry

A chemistry game you play in a browser. Drag atoms up, build the molecule, clear the test tube.

It follows [OpenStax Chemistry: Atoms First 2e](https://openstax.org/details/books/chemistry-atoms-first-2e), with Lewis structures at the center and everything that leads up to them and builds on them. The topics were checked against UC Santa Cruz's two summer 2026 CHEM 3A schedules. Molecular orbitals and Crack the formula are in the book but not named on those schedules, so the game marks them as bonus levels. It isn't affiliated with OpenStax or UC Santa Cruz.

## The levels

| Part | Levels | Book chapters |
| --- | --- | --- |
| Atoms | Build an atom, Measure up, Tune the light, Electron jumps, Fill the orbitals, Size and grip | 1, 2, 3 |
| Ions and bonds | Trade electrons, Tug of war, Name that compound | 4 |
| Lewis structures | First bonds, Lone pairs, Doubles and triples, Longer chains, Rule breakers, Formal charge, Resonance flip | 4 |
| Shapes and orbitals | Bond angles, Molecular shapes, Polar or not, Hybrid orbitals, Sigma and pi, Molecular orbitals | 4, 5 |
| Molecules together | Line drawings, Sticky molecules, Molecules in motion | 21, 10, 8 |
| Moles and reactions | Count by weighing, Crack the formula, Mix a solution, What kind of reaction, Grams to grams, What runs out first, Smash and build | 6, 7, 9 |
| The final | Long questions that mix everything, like a CHEM 3A final | |
| Gases | Squeeze it, heat it; Mixed, made and leaked | 8 |
| Heat | Warm it up, Add up the heat | 9 |
| Liquids, solids and solutions | Melt it, boil it; Stack the atoms; How strong is it?; Freeze lower, boil higher | 10, 11 |
| Thermodynamics | Spread out, Second and third laws, Free energy | 12 |
| Equilibrium, acids and bases | Two-way reactions, Push it, and it pushes back, ICE tables, Acids and pH, Buffers and titrations, Dissolve or drop | 13, 14, 15 |
| Electrochemistry | Pass the electrons, Build a battery, Plate it | 16 |
| How fast it goes | How fast is it?, Rate laws, Over the hill | 17 |
| The elements up close | Around the table, Metals with company, Colors and magnets | 18, 19 |
| The nucleus | Inside the nucleus, Half and half again | 20 |

**Guided** is a tutor: a short review of the key points comes before each question, arrows point from the periodic table to each step, **Hint** works through the answer and says why, and you get three tries. **Exam** has no help and one try, and you type your answers. It words things the way an exam does. Both pick harder or easier problems to match how you're doing.

Each round is a test tube of problems. Get one right and it pops. Miss one and another on the same idea drops in a little later. The tube is clear when every idea is. **Skip** sends a problem to the top of the tube.

The last problem of a round is for paper. It reads like a midterm question, with parts and points. Write it out, check each part on screen, then look over your own page against a short list. Miss some of it and you get two hands-on problems, then a new one to write.

In Guided, an idea you're still learning comes up twice in a round, with other ideas in between. Each round also asks quick questions from a book section the level covers, so playing the levels covers the whole book.

## Links

| Link | Opens |
|---|---|
| `slugchemistry.com/#/level/lone` | A level. Add `?mode=exam` for Exam |
| `slugchemistry.com/#/level/lone/H2O` | One question from it |
| `slugchemistry.com/#/read/4.4` | The quiz for a section. `#/read/4` is the whole chapter |
| `slugchemistry.com/#/round/lone/H2O,NH3,CH4` | Exactly these questions |
| `slugchemistry.com/#/match/ions` | A Match up deck |
| `slugchemistry.com/#/vsepr` | The VSEPR tutorial. `#/vsepr/5` opens one step |
| `slugchemistry.com/#/exam` | Practice exams. `#/exam/m1`, `#/exam/m2` and `#/exam/f` open one, and `#/exam/m1/a?mode=exam` opens version A as an exam. Add `/know`, `/lessons` or `/lesson/lewis` to an exam for what to know by heart, its lessons, or one lesson |

The game has a copy button for each of these. Questions with numbers in them get `?n=...`, so everyone sees the same numbers.

## Match up and Practice exams

**Match up** is for facts you just have to know: ions, shapes, units, equations and key words, in 29 decks. Tap a word, then what goes with it. There's no timer, and pairs you miss come back. The decks are plain text in `js/facts.js`.

**Practice exams** has midterm 1, midterm 2 and the final, three versions of each, in the style of CHEM 3A, with points and a scorecard for every question. The questions are our own. *Guided* teaches the idea behind each question, then checks the steps. *Exam* is the whole paper, then a marked copy. `papers/` has them as PDFs, with answer keys and tutor guides. After any change to the questions or lessons, run `python3 tools/make_papers.py`.

**Build your own** makes a sheet of 4, 8 or 14 written questions from the topics you pick, in one of two forms. *Like a CHEM 3A final* has an equation sheet, multiple choice, printed structures to mark up and long titled questions. *Like the OpenStax exercises* gives one task and a list from (a) on. Do it on paper or print it, mark it with the answer key, and it shows your score by topic. **Practice what I missed** starts a Guided round on the weak ones.

## Chain mode

An extra game, off by default. Turn it on under **Settings**.

Atoms fall into staggered columns. Each swipe between neighbors shares one pair of electrons, and swiping the same two again makes a double bond. When every atom is full, the molecule clears and more atoms drop in. The tube says what to build: formulas first, then names, electron counts and shapes.

## Run it

There's nothing to build. Open `index.html`, or serve the folder:

    python3 -m http.server

It's laid out for a computer and works on phones and tablets too, with a mouse or touch. Tested in Chrome 109 and later. Keyboard shortcuts for most steps are listed under **Settings**. Lone pairs and a few board steps still need a mouse or touch.

## Post an update

1. Change the files, or edit them right on GitHub.
2. Add a line to `CHANGELOG.md`, and the short version players see to `js/version.js`.
3. Push to `main`. GitHub runs the checks in `tests/`, then puts the game online. If a check fails, the site stays on the last good version.

The game is at [slugchemistry.com](https://slugchemistry.com). **Settings, Pages** has the source set to GitHub Actions and the domain to `slugchemistry.com`. At Namecheap, four A records point `@` to GitHub (185.199.108.153 to 185.199.111.153) and a CNAME points `www` to `kevinconroy.github.io`.

Mistakes and ideas go under **Issues**. There's a form for each, and the game links to it from **Settings, What's new**.

## Saving

Progress is saved in the browser. **Settings, Copy my save** gives you text you can paste into another browser. **Earlier saves** goes back to a copy from before an update, from the start of a day, or from before you erased it.

### Keep old saves working

Saves and links hold ids, so never reuse or drop one. Add new quick questions at the end of a list. If you rename or remove a level, an idea or a question, say so in `js/ids.js`. Then record what's new with `node tests/ids.test.js --accept`. The tests stop an update that would break someone's progress.

To change the save format, raise `FORMAT` in `js/save.js`, add a step to `UPGRADE`, and add a save from the last release to `tests/saves/`.

### Save online

GitHub Pages can't store anything, so backups go to a small service on Cloudflare's free plan. It's in [`cloud/`](cloud/README.md), and `js/config.js` has its address. Only slugchemistry.com uses it. Any other copy of the game saves in the browser only. Players sign up with an email and no password, get a code, and press **Save Progress** on the first page to see it.

Safari can clear a site's saved data after seven days of use without a visit, so the AWS version also keeps a copy in the cloud. It starts by itself after the first level and gives a short code, like `K7QF-29TM-XWBA`, for picking up on another device. The code is the only key, and there are no logins. A save holds stars, scores and settings, and no names or emails.

## Put it on AWS

One private S3 bucket holds the game and the saves. CloudFront serves it over HTTPS, and one small Lambda function reads and writes the saves. No servers and no database.

1. Sign in to AWS and open **CloudShell** (the terminal icon in the top bar).
2. Get this folder there: `git clone` it, or use **Actions, Upload file** with a zip and then `unzip`.
3. Run it:

       ./aws/deploy.sh

   To also get an email if spending is on track to pass $5 a month:

       ALERT_EMAIL=you@example.com ./aws/deploy.sh

The first run takes a few minutes and ends by printing the address. Run it again after any change to update the game. `./aws/remove.sh` takes everything down, saves included.

## Tests

    ./tests/run.sh                 # everything below, in order

    node tests/chem.test.js        # every Lewis structure, shape and angle
    node tests/cards.test.js       # every question has its right answer on offer
    node tests/worked.test.js      # the steps Hint shows, for every molecule
    python3 tests/thermo.check.py  # chapter 12: every answer worked out again from Appendix G
    python3 tests/equil.check.py   # chapters 13 to 15: every answer worked out again
    python3 tests/middle.check.py  # chapters 8 to 11: every answer worked out again
    python3 tests/later.check.py   # chapters 16 to 20: every answer worked out again
    node tests/match.test.js       # Match up: every deck, and that no board has two right answers
    node tests/scenes.test.js      # pictures: every one exists, and no two share a name
    node tests/maths.test.js       # parentheses in every line of math, and nothing else changed
    node tests/sums.test.js        # every printed line of arithmetic gives the answer that's printed
    node tests/mock.test.js        # the practice midterms and finals: arithmetic, chemistry and marking
    node tests/exam.test.js        # both forms of the practice exam, printed structures and lists
    node tests/paper.test.js       # the exam questions for paper: every one can be made and has a model answer
    node tests/review.test.js      # the review before each question: every idea has one, and it doesn't give away the answer
    node tests/save.test.js        # saves: merging, damaged saves, two open tabs, and real saves from old releases
    node tests/ids.test.js         # no level, idea or question that was ever released has gone missing or been renumbered
    node tests/links.test.js       # every level, question, section and deck has a link that opens it
    node tests/cloud.test.js       # the online save service, with a real database
    node tests/chain.test.js       # chain mode: names, goals, and that every board has an answer
    python3 tests/atoms.check.py   # recomputes every number with separate constants
    node tests/table.test.js       # the periodic table, and which elements it points out
    python3 tests/more.check.py    # the same for reactions, energy, light and big molecules
    python3 tests/book.check.py    # the same for the section quizzes

## What's where

| File | What it holds |
| --- | --- |
| `js/data.js` | Elements, compounds, levels |
| `js/chem.js` | Checks Lewis structures, shapes, angles, polarity |
| `js/cards.js`, `js/atoms.js` | Every question outside the Lewis levels |
| `js/catalog.js` | More molecules, atoms, names, reactions and short questions, sorted by idea |
| `js/coach.js` | The ideas in each level, what comes next, and when ideas come back |
| `js/tutor.js` | The arrows and tags in Guided |
| `js/worked.js` | The worked answers Hint shows, step by step, with reasons |
| `js/review.js` | The review before each question in Guided: key points, a picture and a worked example for every idea |
| `js/pack.js`, `js/ch08.js`, `js/ch10.js`, `js/ch12.js`, `js/ch13.js`, `js/ch16.js`, `js/ch18.js`, `js/ch20.js` | Chapters 8 and up. A pack holds a chapter's levels, cards, questions and reviews |
| `js/scenes2.js`, `js/scenes3.js`, `js/scenes4.js`, `js/scenes5.js` | The pictures and hands-on steps for those chapters |
| `js/facts.js`, `js/match.js` | Match up: the decks, and the game |
| `js/push.js`, `js/vsepr.js` | How hard electrons push each other, the 3D model for bond angles, and the VSEPR tutorial |
| `js/mockq.js`, `js/mocks.js` | Practice midterms and finals: the questions with their scorecards, and what goes in each version |
| `js/mockmark.js`, `js/mockteach.js` | Marking them line by line, and the lesson behind each kind of question |
| `js/mock.js`, `js/mockdraw.js`, `js/mockprint.js` | Their screens, drawings and printed pages |
| `papers/`, `tools/make_papers.py` | The PDFs, and what makes them |
| `js/exam.js` | The sheet you build yourself, its answer key and the score |
| `js/sets.js` | OpenStax-style lists for the practice exam |
| `js/given.js`, `js/molfig.js` | Questions on a printed structure, and the structures |
| `js/maths.js` | Parentheses in every line of math |
| `js/paper.js` | Questions to work out on paper: exam wording, points and model answers |
| `js/idle.js` | What Dr. Slug does between answers, and his dances |
| `js/chain.js` | Chain mode: the board, its goals and the molecules it can name |
| `js/scenes.js` | The hands-on steps: orbitals, scales, beakers |
| `js/book.js` | The questions behind **I just read…**, by chapter and section |
| `js/slug.js` | Dr. Slug: how he looks, moves and feels |
| `js/slugart.js` | His artwork, made from `assets/dr-slug.svg` by `tools/make_slug_art.py` |
| `js/next.js` | What to practice next, from past rounds, and why |
| `js/poses.js`, `js/slugposes.js`, `poses/` | His 28 poses, when each one shows, and what he wears for each level. Made from `assets/variants/` by `tools/make_slug_poses.py` |
| `js/ptable.js` | The periodic table: elements, colors, labels, and options for what to show |
| `js/board.js` | The blackboard |
| `js/campus.js` | The redwoods and Monterey Bay, by day and by night |
| `js/sound.js` | Sound effects and music, all made in code |
| `js/version.js` | What's new, as players see it |
| `js/game.js` | Screens, drawing, scoring |
| `js/save.js` | Saving, upgrading old saves, copying and backing up |
| `js/ids.js` | What became of ids that were renamed or removed |
| `js/links.js` | Links, the address bar and the copy buttons |
| `cloud/` | Saves online, for Cloudflare |
| `aws/` | The AWS setup |
| `tools/make_big_molecules.py` | Made `js/big.js` with RDKit |

## License

GPL-3.0. See `LICENSE`.

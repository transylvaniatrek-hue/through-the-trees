# Through the Trees

A cozy workshop game. Plain HTML, CSS and JavaScript: no build step, no server, no accounts.

- `js/data.js` has every price, timer, grant and upgrade.
- `js/sim.js` has the rules, `js/view.js`, `js/art.js` and `js/people.js` draw the shop and everyone in it, `js/ui.js` has the menus, `js/tutorial.js` has Day 0.
- `js/mini.js` has the break room and its six mini games, and `js/words.js` has the words for Password Recovery.
- Progress is saved in the player's own browser. Options has a backup code for moving it.

To host it: put these files at the root of a GitHub repository, then Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
Fonts are under the SIL Open Font License (see `fonts/`).

// Before the page is drawn: the interface style chosen last time ('vector' unless the player chose 'print'),
// so the first screen does not flash the other one. main.js keeps it in step with the saved game.
try { document.documentElement.dataset.ui = localStorage.getItem('si-ui') === 'print' ? 'print' : 'vector'; } catch (e) { document.documentElement.dataset.ui = 'vector'; }

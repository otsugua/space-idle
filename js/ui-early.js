// Before the page is drawn: the interface style chosen last time ('vector' unless the player chose another), so the
// first screen does not flash a different one. main.js keeps it in step with the saved game. Every style but 'print'
// is dark, and shares the rules under html[data-dark].
(function () {
  const ok = ['vector', 'amber', 'phosphor', 'schema', 'print'];
  let n = 'vector';
  try { const v = localStorage.getItem('si-ui'); if (ok.includes(v)) n = v; } catch (e) { }
  const d = document.documentElement; d.dataset.ui = n;
  if (n === 'print') delete d.dataset.dark; else d.dataset.dark = '';
})();

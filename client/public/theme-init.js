// Apply the saved theme before first paint. Default: system preference.
// Kept as a file (not inline) so a strict Content-Security-Policy can allow it.
(function () {
  try {
    var t = localStorage.getItem('cm-theme');
    if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();

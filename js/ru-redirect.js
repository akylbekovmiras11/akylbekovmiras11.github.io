/* Old /ru/ address: remember Russian and open the main page. */
(function () {
  var q = '?lang=ru';
  try { localStorage.setItem('lang', 'ru'); q = ''; } catch (e) {}
  location.replace('../' + q + location.hash);
})();

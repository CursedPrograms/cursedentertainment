// Keeps music playing across pages: every page of the site runs inside player.html, whose player bar
// never reloads. This script, on each page:
//  - opened directly: reopens the page inside player.html (so the bar is there);
//  - inside player.html: when a SoundCloud track is played here, hands it to the bar (same track, same
//    moment) and pauses this copy; links to other sites open in a new tab so the music isn't cut off.
(function () {
  'use strict';
  var here = document.currentScript;
  var root = new URL('../', here.src);                       // scripts/ sits in the site's root folder

  var shell = null;
  try {
    if (window.top !== window && /\/player\.html$/.test(window.top.location.pathname)) shell = window.top;
  } catch (e) { /* inside someone else's page: leave it alone */ }

  // Opened on its own (a link from outside, a bookmark): show it inside the player instead.
  if (window.top === window) {
    if (location.pathname.indexOf(root.pathname + 'pages/') === 0) {
      var rel = location.pathname.slice(root.pathname.length) + location.search;
      location.replace(new URL('player.html', root).href + '#' + rel);
    }
    return;
  }
  if (!shell) return;

  // Tell the player which page this is, straight away, for its address bar and tab title
  // (a page's "load" can wait a long time on outside scripts).
  if (window.parent === shell) {
    shell.postMessage({ type: 'cursed-page', path: location.pathname + location.search, title: document.title },
                      location.origin);
  }

  // Other sites open in a new tab (they'd stop the music, and many refuse to be framed anyway).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.protocol.indexOf('http') === 0 && url.origin !== location.origin) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
  }, true);

  // SoundCloud players on this page: on Play, move the track to the bar.
  var players = document.querySelectorAll('iframe[src*="w.soundcloud.com/player"]');
  if (!players.length) return;
  function hook() {
    Array.prototype.forEach.call(players, function (f) {
      var w = window.SC.Widget(f);
      w.bind(window.SC.Widget.Events.PLAY, function () {
        w.getCurrentSoundIndex(function (index) {
          w.getPosition(function (pos) {
            w.pause();
            shell.postMessage({ type: 'cursed-play', src: f.src, index: index || 0, pos: pos || 0 }, location.origin);
          });
        });
      });
    });
  }
  if (window.SC && window.SC.Widget) return hook();
  var s = document.createElement('script');
  s.src = 'https://w.soundcloud.com/player/api.js';
  s.onload = hook;
  document.head.appendChild(s);
})();

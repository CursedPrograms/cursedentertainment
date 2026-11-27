// The player shell: the site runs in #page; SoundCloud tracks hand over to the bar (#sc), which never
// reloads, so music keeps playing while you move between pages.
// Pages talk to it through scripts/persistent-player.js (postMessage, same origin only).
(function () {
  'use strict';
  var frame = document.getElementById('page');
  var bar = document.getElementById('bar');
  var scFrame = document.getElementById('sc');
  var label = bar.querySelector('.bar-label');
  var widget = null;

  // Only pages of this site may be opened in the frame (no other sites, no javascript: links).
  function safePath(p) {
    p = decodeURIComponent(p || '').replace(/^\/+/, '');
    return /^[\w\-./]+\.html([?#][\w\-=&.%]*)?$/.test(p) && p.indexOf('..') === -1 ? p : 'pages/home.html';
  }

  var root = location.pathname.replace(/[^/]*$/, '');          // the folder player.html is in
  frame.src = safePath(location.hash.slice(1));

  // Keep the address bar and the tab title in step with the page in the frame (for bookmarks and Back).
  frame.addEventListener('load', function () {
    try {
      var loc = frame.contentWindow.location;
      var rel = loc.pathname.indexOf(root) === 0 ? loc.pathname.slice(root.length) : loc.pathname;
      history.replaceState(null, '', '#' + rel + loc.search);
      document.title = frame.contentDocument.title || 'Cursed Entertainment';
    } catch (e) { /* not one of our pages */ }
  });
  window.addEventListener('hashchange', function () {
    var want = safePath(location.hash.slice(1));
    try {
      if (frame.contentWindow.location.pathname.slice(root.length) === want.split(/[?#]/)[0]) return;
    } catch (e) { /* fine */ }
    frame.src = want;
  });

  // A page in the frame says where it is: follow it in the address bar and the tab title.
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'cursed-page') return;
    var path = String(e.data.path || '');
    var rel = path.indexOf(root) === 0 ? path.slice(root.length) : path.replace(/^\/+/, '');
    history.replaceState(null, '', '#' + rel);
    document.title = String(e.data.title || 'Cursed Entertainment');
  });

  // A page started a SoundCloud track: play it in the bar from the same track and moment.
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'cursed-play') return;
    var src = String(e.data.src || '');
    if (src.indexOf('https://w.soundcloud.com/player/') !== 0) return;
    var url = src.replace(/([?&])visual=true/, '$1visual=false').replace(/([?&])auto_play=false/, '$1auto_play=true')
                 .replace(/([?&])color=[^&]*/, '$1color=%23f088e9');
    var index = e.data.index | 0, pos = +e.data.pos || 0;
    bar.hidden = false;
    document.body.classList.add('playing');
    scFrame.src = url;
    widget = SC.Widget(scFrame);
    widget.bind(SC.Widget.Events.READY, function () {
      var go = function () { if (pos > 0) widget.seekTo(pos); widget.play(); };
      if (index > 0) { widget.skip(index); setTimeout(go, 400); } else go();
    });
    // the track's name next to NOW PLAYING (the slim player is too small to show it)
    widget.bind(SC.Widget.Events.PLAY, function () {
      widget.getCurrentSound(function (sound) {
        if (sound && sound.title) label.textContent = 'NOW PLAYING · ' + sound.title;
      });
    });
  });

  document.getElementById('bar-close').addEventListener('click', function () {
    if (widget) widget.pause();
    scFrame.removeAttribute('src');
    widget = null;
    bar.hidden = true;
    document.body.classList.remove('playing');
  });
})();

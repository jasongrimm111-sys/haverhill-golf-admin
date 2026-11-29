// The admin must never be shown inside another site's frame (clickjacking). GitHub Pages cannot send X-Frame-Options, so the page stays hidden unless it is the top window.
if (window.top === window.self) { var s = document.getElementById('nofr'); if (s) s.remove(); } else { try { window.top.location = window.self.location; } catch (e) {} }

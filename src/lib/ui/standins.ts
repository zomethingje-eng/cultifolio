// Round 265 (r67h engines 4 on GitHub's Linux runner): the stand-in faces loaded before the body is laid out.
//
// theme.css declares a stand-in for each web font on each platform ("Source Sans 3 Fallback Liberation" and the rest),
// a local face scaled to the web font, so that text drawn before the web fonts arrive wraps where it will after. Chromium
// and WebKit load the stand-in the page's text asks for as they lay it out. Firefox does not: while a web font loads it
// sets the text in its default face and starts no load for the stand-ins further down the stack, and when a stand-in does
// load it does not lay that text out again. On Linux the front page at 390 px then set its headline on three lines and
// moved 99 px when the web font came (seven diagnostic runs on GitHub, branch round-265-diag, 15 December 2026; the last
// ran this line's rule and held the page still in Firefox, Chromium and WebKit).
//
// So app.html runs this line straight after the page's head, where a script waits for the stylesheets: it asks for every
// stand-in face theme.css declares. They are local files, so each loads or fails at once (237 ms into the page, the same
// millisecond it was asked for, in Firefox on the runner), and the body is laid out in them. A face the platform lacks
// fails silently and the stack goes on as before. It reads nothing and writes nothing.
export const STANDIN_KICK =
  "try{document.fonts.forEach(function(f){if(f.family.indexOf(' Fallback ')>0&&f.status==='unloaded')f.load().catch(function(){/*a face this platform lacks: the stack goes on*/})})}catch(e){/*no font list: the stack as before*/}";

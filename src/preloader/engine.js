// The preloader: what covers the page while the site's script and first photograph arrive.
//
// This file is not part of the site's bundle. The build writes it into index.html as it is
// (scripts/preloader-inline.ts), so it runs before any of the site's own code has come, and
// it leaves `window.__fkp` behind: the dashboard draws its preview with the same code
// (src/lib/preloader.ts says what is in it). Plain JavaScript for that reason: nothing here
// is compiled, and nothing is imported.
//
// Which design shows, and whether any does, is set in the dashboard (Effects, "When the page
// opens") and kept in the content as `page.preloader` (src/content/preloader.ts). It is read
// from the copy of the published content this browser kept from its last visit. A first
// visit has no copy, so the published content is asked for here, before the site's script
// is even fetched, and lib/live.ts takes the same answer instead of asking again.
//
// Every design is drawn from the site's own colours and fonts, on the dark ground the hero
// opens on, and sized in container units, so the dashboard's small preview and a full
// screen are the same picture.
(function () {
  "use strict";

  /** Written in by the build: the files of the site's two built-in fonts, by family name. */
  var FONTS = __FONTS__;
  /** Written in by the build: where the published content is read from. Empty: no database. */
  var DOC = __DOC__;

  // The two shapes of the mark (components/LogoMark.tsx), in a 500 by 609.08 box.
  var A =
    "M60.1,420.86l232.85-290.44c27.72-34.57,22.16-85.07-12.41-112.78h0c-34.57-27.72-85.07-22.16-112.78,12.41L35.27,195.29c-55.43,69.14-44.32,170.13,24.82,225.56h0Z";
  var B =
    "M499.99,529.85c-.55,43.96-36.37,79.23-80.21,79.23-.34,0-.68-.01-1.02-.01l-95.42-1.2c-40.19-.5-76.75-15.74-104.59-40.52l-.1.12c-66.35-58.74-72.52-160.15-13.78-226.5l63.26-71.45c15.85-17.91,37.93-27.05,60.1-27.05,18.91,0,37.89,6.64,53.16,20.16,33.17,29.37,36.26,80.08,6.88,113.25l-63.33,71.53,95.84,1.21c44.3.55,79.77,36.92,79.21,81.23Z";
  // Where each shape's curve changes hands, and how far along its outline that is (0 to 1).
  var POINTS_A = [[60.1, 420.86, 0], [292.95, 130.42, 0.35], [280.54, 17.64, 0.47], [167.76, 30.05, 0.58], [35.27, 195.29, 0.78]];
  var POINTS_B = [
    [499.99, 529.85, 0], [419.78, 609.08, 0.1], [323.34, 607.87, 0.18], [218.75, 567.35, 0.27], [204.87, 340.97, 0.47],
    [268.13, 269.52, 0.55], [328.23, 242.47, 0.6], [388.27, 375.88, 0.75], [324.94, 447.41, 0.82], [420.78, 448.62, 0.9],
  ];

  /** The lines of "Designer at work" when none were written in the dashboard. */
  var LINES = [
    "Kerning the kerning",
    "Nudging it 1px to the left",
    "Naming 214 layers",
    "Exporting final_FINAL_v7.png",
    "Making the blue more blue",
    "Aligning to a grid nobody will notice",
  ];

  /** What "Font picker" tries on: the font, what it is called, and why not. */
  var TRIES = [
    ['"Times New Roman",Times,serif', "Times New Roman", "Too 1997."],
    ['"Courier New",Courier,monospace', "Courier", "Too hacker movie."],
    ['"Comic Sans MS","Comic Sans","Chalkboard SE","Comic Neue",cursive', "Comic Sans", "Absolutely not."],
    ['Impact,Haettenschweiler,"Arial Narrow Bold",fantasy', "Impact", "This is not a meme."],
  ];

  var RISE = "cubic-bezier(.2,.8,.2,1)";
  var SWEEP = "cubic-bezier(.76,0,.24,1)";
  var SPRING = "cubic-bezier(.3,1.5,.5,1)";
  var DISPLAY = "font-family:var(--display-font),system-ui,sans-serif;font-weight:800;";

  var CSS = [
    // What every design stands on.
    ".fkp{position:fixed;inset:0;z-index:2147483000;container-type:size;overflow:hidden;background:var(--bg);color:var(--fg);font-family:var(--body-font),system-ui,sans-serif;font-size:16px;line-height:1.2;text-align:left;-webkit-font-smoothing:antialiased;user-select:none;--p:0}",
    ".fkp-box{position:absolute;z-index:1}",
    ".fkp-clear{background:transparent}",
    ".fkp *,.fkp *::before,.fkp *::after{box-sizing:border-box;margin:0;padding:0}",
    ".fkp i,.fkp b{font-style:normal;font-weight:inherit}",
    ".fkp-c{position:absolute;inset:0;display:grid;place-items:center}",
    ".fkp-logo{display:block;height:100%;width:auto;overflow:visible;fill:currentColor}",
    ".fkp-mono{font-family:var(--mono-font),ui-monospace,monospace;font-size:max(10px,1.5cqmin);font-weight:500;letter-spacing:.14em;text-transform:uppercase}",
    ".fkp-out{pointer-events:none;animation:fkp-fade .5s ease forwards}",
    ".fkp-lock,.fkp-lock body{overflow:hidden!important}",
    "@keyframes fkp-fade{to{opacity:0}}",
    "@keyframes fkp-hide{from{opacity:1}to{opacity:0}}",
    "@keyframes fkp-show{to{opacity:1}}",
    "@keyframes fkp-draw{to{stroke-dashoffset:0}}",
    "@keyframes fkp-wipe{from{clip-path:inset(0)}to{clip-path:inset(0 0 100% 0)}}",
    ".st-l{height:16cqmin}",

    // 1. The mark: its outline is drawn, it fills, and the page is entered through it.
    ".m1-w{display:grid;justify-items:center;gap:5cqmin}",
    ".m1-l{height:24cqmin}",
    ".m1-l svg{stroke:currentColor;stroke-width:4;stroke-linejoin:round;fill-opacity:0}",
    ".m1-l path{stroke-dasharray:1;stroke-dashoffset:1;animation:fkp-draw 1.1s cubic-bezier(.65,0,.35,1) .1s forwards,m1-ink .45s ease 1.05s forwards}",
    ".m1-l path+path{animation-delay:.3s,1.25s}",
    ".m1-l img{animation:m1-img .9s " + RISE + " both}",
    "@keyframes m1-ink{to{fill-opacity:1;stroke-width:0}}",
    "@keyframes m1-img{from{opacity:0;transform:scale(.9)}}",
    ".m1-b{width:18cqmin;height:2px;border-radius:2px;background:var(--line);overflow:hidden;transition:opacity .2s}",
    ".m1-b i{display:block;height:100%;background:var(--accent);transform-origin:0 50%;transform:scaleX(var(--p))}",
    ".fkp-out .m1-b{opacity:0}",
    ".fkp-out .m1-l{animation:m1-thru .8s cubic-bezier(.7,0,.9,.4) forwards}",
    "@keyframes m1-thru{to{transform:scale(22);opacity:0}}",
    ".fkp-out.fkp-d-mark{animation:fkp-fade .45s ease .3s forwards}",

    // 2. Pen tool: the mark is drawn as a vector path, anchor by anchor, then selected.
    ".p2-a{position:relative;height:26cqmin}",
    ".p2-a svg{stroke-linejoin:round}",
    ".p2-f{fill:var(--fg);opacity:0;animation:fkp-show .45s ease 1.75s forwards}",
    ".p2-s{fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:1;stroke-dashoffset:1;animation:fkp-draw .8s linear .2s forwards}",
    ".p2-s2{animation-duration:1s;animation-delay:.7s}",
    ".p2-pt{fill:var(--bg);stroke:var(--accent);stroke-width:3;opacity:0;animation:fkp-show .01s linear forwards;animation-delay:calc(var(--d) * 1s)}",
    ".p2-n{fill:var(--fg);stroke:var(--bg);stroke-width:2.5;offset-rotate:0deg;opacity:0}",
    '.p2-n1{offset-path:path("' + A + '");animation:p2-go .8s linear .2s forwards}',
    '.p2-n2{offset-path:path("' + B + '");animation:p2-go 1s linear .7s forwards}',
    "@keyframes p2-go{0%{offset-distance:0%;opacity:1}99%{opacity:1}100%{offset-distance:100%;opacity:0}}",
    ".p2-x{position:absolute;inset:-2.4cqmin;border:1px solid var(--accent);opacity:0;animation:fkp-show .2s ease 1.95s forwards}",
    ".p2-x b{position:absolute;width:max(6px,1.2cqmin);height:max(6px,1.2cqmin);background:var(--bg);border:1px solid var(--accent)}",
    ".p2-x b:nth-child(1){left:0;top:0;translate:-50% -50%}",
    ".p2-x b:nth-child(2){right:0;top:0;translate:50% -50%}",
    ".p2-x b:nth-child(3){left:0;bottom:0;translate:-50% 50%}",
    ".p2-x b:nth-child(4){right:0;bottom:0;translate:50% 50%}",
    ".p2-t{position:absolute;left:-2.4cqmin;bottom:calc(100% + 2.4cqmin + 5px);padding:.35em .7em;background:var(--accent);color:var(--bg);white-space:nowrap;letter-spacing:.04em;text-transform:none;opacity:0;animation:fkp-show .2s ease 1.95s forwards}",
    ".p2-i img{animation:m1-img .7s " + RISE + " both}",
    ".p2-i .p2-x,.p2-i .p2-t{animation-delay:.8s}",
    ".fkp-out .p2-a{animation:p2-out .5s ease forwards}",
    "@keyframes p2-out{to{transform:translateY(-3cqmin) scale(.96)}}",

    // 3. Make the logo bigger: a client keeps asking, the mark keeps growing, until it is the screen.
    ".b3-l{position:absolute;left:50%;top:36cqh;height:8cqmin;translate:-50% -50%;transform-origin:33% 36%}",
    ".b3-l .fkp-logo{animation:b3-grow 2.8s linear forwards}",
    "@keyframes b3-grow{0%,28%{scale:1;animation-timing-function:" + SPRING + "}36%,58%{scale:1.7;animation-timing-function:" + SPRING + "}66%,86%{scale:2.9;animation-timing-function:" + SPRING + "}96%,100%{scale:5}}",
    ".b3-c{position:absolute;left:50%;bottom:8cqh;translate:-50% 0;width:min(86cqw,64cqmin);display:grid;gap:1.1cqmin}",
    ".b3-m{justify-self:start;max-width:92%;padding:.6em .95em;border-radius:1.2em 1.2em 1.2em .3em;background:var(--surface);border:1px solid var(--line);font-size:max(12px,2.1cqmin);font-weight:500;opacity:0;animation:b3-pop .4s " + SPRING + " forwards}",
    ".b3-m b{display:block;margin-bottom:.15em;font-size:.72em;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}",
    ".b3-m:nth-child(1){animation-delay:.25s}",
    ".b3-m:nth-child(2){animation-delay:1.2s}",
    ".b3-m:nth-child(3){animation-delay:2.05s;font-weight:800}",
    ".b3-m:nth-child(4){animation-delay:2.85s}",
    ".b3-me{justify-self:end;border-radius:1.2em 1.2em .3em 1.2em;background:var(--accent);border-color:transparent;color:var(--bg)}",
    ".b3-me b{color:inherit;opacity:.7}",
    "@keyframes b3-pop{from{opacity:0;transform:translateY(1.2cqmin) scale(.9)}to{opacity:1;transform:none}}",
    ".fkp-out .b3-c{opacity:0;transition:opacity .2s}",
    ".fkp-out .b3-l{animation:b3-fill .65s cubic-bezier(.7,0,1,.6) forwards}",
    "@keyframes b3-fill{to{scale:30}}",
    ".fkp-out.fkp-d-bigger{animation:fkp-fade .4s ease .4s forwards}",

    // 4. Counter: one large number, and the page slides up from under it.
    ".c4{position:absolute;inset:0;display:grid;grid-template-rows:auto 1fr auto auto;padding:5cqmin 6cqmin}",
    ".c4-r{display:flex;justify-content:space-between;gap:2em;color:var(--muted);opacity:0;animation:fkp-show .5s ease .1s forwards}",
    ".c4-n{align-self:end;display:flex;align-items:flex-start;" + DISPLAY + "font-size:min(40cqmin,34cqw);line-height:.8;letter-spacing:-.045em;font-variant-numeric:tabular-nums;transition:transform .8s " + SWEEP + "}",
    ".c4-n sup{margin:.18em 0 0 .12em;font-size:.2em;line-height:1;letter-spacing:0;color:var(--accent)}",
    ".c4-b{height:2px;margin:3.5cqmin 0 2.5cqmin;background:var(--line)}",
    ".c4-b i{display:block;height:100%;background:var(--accent);transform-origin:0 50%;transform:scaleX(var(--p))}",
    ".fkp-out.fkp-d-counter{animation:fkp-wipe .8s " + SWEEP + " forwards}",
    ".fkp-out .c4-n{transform:translateY(-12cqh)}",

    // 5. Stuck at 99: the bar races to 99% and then takes its time, as they all do.
    ".s5-w{width:min(80cqw,72cqmin)}",
    ".s5-r{display:flex;align-items:flex-end;justify-content:space-between;color:var(--muted)}",
    ".s5-n{" + DISPLAY + "font-size:max(28px,8cqmin);line-height:1;letter-spacing:-.03em;color:var(--fg);font-variant-numeric:tabular-nums}",
    ".s5-b{height:max(8px,1.6cqmin);margin:2cqmin 0 2.4cqmin;border-radius:99px;background:var(--surface);border:1px solid var(--line);overflow:hidden}",
    ".s5-b i{display:block;height:100%;width:0;border-radius:inherit;background:var(--accent)}",
    ".s5-j{animation:s5-j .4s ease}",
    "@keyframes s5-j{25%{transform:translateX(-.6cqmin)}50%{transform:translateX(.5cqmin)}75%{transform:translateX(-.3cqmin)}}",
    ".s5-c{min-height:1.3em;font-size:max(13px,2.5cqmin);font-weight:500;color:var(--muted)}",
    ".s5-c span{display:inline-block;animation:s5-in .3s ease both}",
    "@keyframes s5-in{from{opacity:0;transform:translateY(.5em)}}",
    ".s5-ok .s5-b i{background:var(--brand-yellow)}",
    ".s5-ok .s5-c{color:var(--fg)}",
    ".fkp-out.fkp-d-stuck{animation:fkp-wipe .7s " + SWEEP + " forwards}",

    // 6. Designer at work: a log of what is "really" happening behind the page.
    ".e6-w{width:min(84cqw,74cqmin);transition:transform .5s ease}",
    ".e6-k{margin-bottom:3cqmin;color:var(--muted)}",
    ".e6-l{list-style:none;display:flex;flex-direction:column;height:7.2em;overflow:hidden;font-size:max(14px,3.1cqmin);font-weight:600}",
    ".e6-l li{flex:none;display:flex;align-items:center;gap:.7em;height:1.8em;color:var(--muted);animation:e6-in .3s ease both}",
    ".e6-l li span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}",
    ".e6-l li.e6-on{color:var(--fg)}",
    ".e6-l i{flex:none;width:.85em;height:.85em;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent);animation:e6-spin .7s linear infinite}",
    ".e6-l li.e6-ok i{width:.5em;height:.85em;margin:0 .175em;border-radius:0;border:solid var(--accent);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-.1em,-.1em);animation:none}",
    "@keyframes e6-in{from{opacity:0;transform:translateY(.8em)}}",
    "@keyframes e6-spin{to{transform:rotate(360deg)}}",
    ".fkp-out .e6-w{transform:translateY(-3cqmin)}",

    // 7. Letters: the name rises letter by letter, then the screen opens like two doors.
    ".l7-d{position:absolute;left:0;right:0;height:50.5%;background:var(--bg)}",
    ".l7-d1{top:0}",
    ".l7-d2{bottom:0}",
    ".l7-w{display:grid;justify-items:center}",
    ".l7-n{" + DISPLAY + "font-size:min(calc(86cqw / (var(--n) * .7)),24cqh);line-height:1;letter-spacing:-.02em;text-transform:uppercase;white-space:nowrap}",
    ".l7-n span{display:inline-block;overflow:hidden;vertical-align:top;padding:.08em 0}",
    ".l7-n i{display:inline-block;transform:translateY(110%);animation:l7-up .75s " + RISE + " forwards;animation-delay:calc(var(--i) * 55ms + .15s)}",
    "@keyframes l7-up{to{transform:none}}",
    ".l7-r{width:100%;height:2px;margin:2.2cqmin 0 2.6cqmin;background:var(--accent);transform:scaleX(0);animation:l7-up .8s " + SWEEP + " .7s forwards}",
    ".l7-m{margin-right:-.42em;letter-spacing:.42em;color:var(--muted);opacity:0;animation:fkp-show .6s ease 1.1s forwards}",
    ".fkp-out.fkp-d-letters{animation:none}",
    ".fkp-out .l7-n i{animation:l7-off .4s cubic-bezier(.7,0,.84,0) forwards;animation-delay:calc(var(--i) * 18ms)}",
    "@keyframes l7-off{from{transform:none}to{transform:translateY(-110%)}}",
    ".fkp-out .l7-r{animation:l7-shut .3s ease forwards}",
    "@keyframes l7-shut{from{transform:none}to{transform:scaleX(0)}}",
    ".fkp-out .l7-m{animation:fkp-hide .25s ease forwards}",
    ".fkp-out .l7-d1{animation:l7-o1 .75s " + SWEEP + " .4s forwards}",
    ".fkp-out .l7-d2{animation:l7-o2 .75s " + SWEEP + " .4s forwards}",
    "@keyframes l7-o1{to{transform:translateY(-101%)}}",
    "@keyframes l7-o2{to{transform:translateY(101%)}}",

    // 8. Fill: the motto in outline, filling with the brand's yellow from the bottom up.
    ".f8-w{display:grid;gap:3cqmin}",
    ".f8-t{position:relative;" + DISPLAY + "font-size:min(calc(84cqw / (var(--n) * .6)),calc(62cqh / var(--r)));line-height:.95;letter-spacing:-.035em;white-space:nowrap}",
    ".f8-t span{display:block}",
    ".f8-o{color:transparent;-webkit-text-stroke:max(1px,.18cqmin) var(--fg)}",
    ".f8-f{position:absolute;inset:0;color:var(--brand-yellow);clip-path:inset(calc((1 - var(--p)) * 100%) 0 0 0)}",
    ".f8-r{display:flex;justify-content:space-between;color:var(--muted)}",
    ".f8-r b{color:var(--brand-yellow)}",
    ".fkp-out.fkp-d-fill{animation:fkp-wipe .8s " + SWEEP + " forwards}",

    // 9. Viewfinder: a camera finds its focus on the mark, and the shutter opens on the page.
    ".v9-s{position:absolute;left:0;right:0;z-index:2;height:50.5%;background:#000}",
    ".v9-s1{top:0;transform:translateY(-101%)}",
    ".v9-s2{bottom:0;transform:translateY(101%)}",
    ".v9{position:absolute;inset:0}",
    ".v9-k{position:absolute;width:5cqmin;height:5cqmin;border:solid var(--fg);opacity:.9}",
    ".v9-k1{left:5cqmin;top:5cqmin;border-width:2px 0 0 2px}",
    ".v9-k2{right:5cqmin;top:5cqmin;border-width:2px 2px 0 0}",
    ".v9-k3{left:5cqmin;bottom:5cqmin;border-width:0 0 2px 2px}",
    ".v9-k4{right:5cqmin;bottom:5cqmin;border-width:0 2px 2px 0}",
    ".v9-g{position:absolute;inset:0;opacity:.08;background:linear-gradient(var(--fg),var(--fg)) 33.33% 0/1px 100% no-repeat,linear-gradient(var(--fg),var(--fg)) 66.66% 0/1px 100% no-repeat,linear-gradient(var(--fg),var(--fg)) 0 33.33%/100% 1px no-repeat,linear-gradient(var(--fg),var(--fg)) 0 66.66%/100% 1px no-repeat}",
    ".v9-t{position:absolute;display:flex;align-items:center;gap:.6em}",
    ".v9-t1{left:8cqmin;top:7cqmin}",
    ".v9-t2{right:8cqmin;top:7cqmin;font-variant-numeric:tabular-nums}",
    ".v9-t3{left:8cqmin;bottom:7cqmin;color:var(--muted)}",
    ".v9-t4{right:8cqmin;bottom:7cqmin;color:var(--muted)}",
    ".v9-t1 b{width:.8em;height:.8em;border-radius:50%;background:var(--brand-red);animation:v9-blink 1s steps(2,jump-none) infinite}",
    "@keyframes v9-blink{to{opacity:.15}}",
    ".v9-m{position:absolute;left:50%;top:50%;height:17cqmin;translate:-50% -50%;filter:blur(1.8cqmin);opacity:.6;animation:v9-foc 1.6s ease .25s forwards}",
    "@keyframes v9-foc{35%{filter:blur(.3cqmin);opacity:.9}60%{filter:blur(1.1cqmin);opacity:.75}100%{filter:blur(0);opacity:1}}",
    ".v9-f{position:absolute;left:50%;top:50%;width:27cqmin;height:27cqmin;translate:-50% -50%;color:var(--fg);animation:v9-hunt 1.6s ease .25s both,v9-lock .01s linear 1.85s forwards}",
    "@keyframes v9-hunt{0%{transform:scale(1.35);opacity:0}15%{opacity:1}35%{transform:scale(.94)}60%{transform:scale(1.12)}100%{transform:none}}",
    "@keyframes v9-lock{to{color:var(--accent)}}",
    ".v9-f b{position:absolute;width:18%;height:18%;border:solid currentColor}",
    ".v9-f b:nth-child(1){left:0;top:0;border-width:2px 0 0 2px}",
    ".v9-f b:nth-child(2){right:0;top:0;border-width:2px 2px 0 0}",
    ".v9-f b:nth-child(3){left:0;bottom:0;border-width:0 0 2px 2px}",
    ".v9-f b:nth-child(4){right:0;bottom:0;border-width:0 2px 2px 0}",
    ".fkp-out.fkp-d-viewfinder{animation:v9-bg .01s linear .2s forwards}",
    "@keyframes v9-bg{to{background:transparent}}",
    ".fkp-out .v9{animation:v9-off .01s linear .2s forwards}",
    "@keyframes v9-off{to{visibility:hidden}}",
    ".fkp-out .v9-s1{animation:v9-a .8s forwards}",
    ".fkp-out .v9-s2{animation:v9-b .8s forwards}",
    "@keyframes v9-a{0%{transform:translateY(-101%);animation-timing-function:cubic-bezier(.7,0,1,1)}22%,40%{transform:none;animation-timing-function:cubic-bezier(.3,0,.2,1)}100%{transform:translateY(-101%)}}",
    "@keyframes v9-b{0%{transform:translateY(101%);animation-timing-function:cubic-bezier(.7,0,1,1)}22%,40%{transform:none;animation-timing-function:cubic-bezier(.3,0,.2,1)}100%{transform:translateY(101%)}}",

    // 10. Slate: a clapperboard with the site's name on it claps, and the page is the take.
    ".t10-w{width:min(76cqw,60cqmin);animation:t10-in .6s " + RISE + " both}",
    "@keyframes t10-in{from{opacity:0;transform:translateY(-7cqmin) rotate(-4deg)}}",
    ".t10-a,.t10-h{height:5.4cqmin;border:2px solid var(--fg);border-radius:.8cqmin;background:repeating-linear-gradient(-55deg,var(--fg) 0 2.6cqmin,var(--bg) 2.6cqmin 5.2cqmin)}",
    ".t10-a{margin-bottom:.5cqmin;transform-origin:1.2cqmin 100%;transform:rotate(-20deg);animation:t10-clap 1.7s linear .2s forwards}",
    ".t10-h{background:repeating-linear-gradient(55deg,var(--fg) 0 2.6cqmin,var(--bg) 2.6cqmin 5.2cqmin)}",
    "@keyframes t10-clap{0%,64%{transform:rotate(-20deg);animation-timing-function:cubic-bezier(.6,0,1,.5)}72%{transform:rotate(0);animation-timing-function:ease-out}79%{transform:rotate(-4deg);animation-timing-function:ease-in}86%,100%{transform:rotate(0)}}",
    ".t10-b{margin-top:.5cqmin;border:2px solid var(--fg);border-radius:.8cqmin .8cqmin 1.6cqmin 1.6cqmin;background:var(--surface);animation:t10-fl .35s ease 1.42s}",
    "@keyframes t10-fl{0%{background:var(--fg)}}",
    ".t10-b p{display:flex;align-items:baseline;justify-content:space-between;gap:1em;min-width:0;padding:1.5cqmin 2.2cqmin;border-top:1px solid var(--line)}",
    ".t10-b>p:first-child{border-top:0}",
    ".t10-b span{flex:none;color:var(--muted);font-size:.8em}",
    ".t10-b b{" + DISPLAY + "font-size:max(14px,3cqmin);letter-spacing:0;text-transform:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".t10-g{display:grid;grid-template-columns:1fr 1fr 1fr;border-top:1px solid var(--line)}",
    ".t10-g p{flex-direction:column;align-items:flex-start;gap:.35em;border-top:0;border-left:1px solid var(--line)}",
    ".t10-g p:first-child{border-left:0}",
    ".fkp-out .t10-w{animation:t10-out .4s cubic-bezier(.6,0,.9,.4) forwards}",
    "@keyframes t10-out{to{transform:translateY(6cqmin) scale(.94);opacity:0}}",

    // 11. Corner: the mark drifts from wall to wall like an old screensaver, and hits the corner dead on.
    "@property --k11-k{syntax:'<number>';inherits:false;initial-value:0}",
    ".fkp-d-corner{--cx:0%;--cy:0%}",
    ".k11-l{position:absolute;left:0;top:0;height:13cqmin;will-change:transform;transition:color .15s}",
    ".k11-l .fkp-logo{transform-origin:var(--cx) var(--cy)}",
    ".k11-t{position:absolute;left:0;right:0;bottom:6cqmin;display:flex;justify-content:center;gap:1.6em;color:var(--muted)}",
    ".k11-t b{color:var(--fg);font-variant-numeric:tabular-nums}",
    ".k11-w{position:absolute;inset:0;display:grid;place-items:center;" + DISPLAY + "font-size:min(16cqmin,15cqw);letter-spacing:-.03em;opacity:0}",
    ".k11-r{position:absolute;left:var(--cx);top:var(--cy);width:20cqmin;height:20cqmin;margin:-10cqmin;border:2px solid var(--brand-yellow);border-radius:50%;opacity:0}",
    ".k11-hit .k11-r{animation:k11-ring .8s ease-out forwards}",
    ".k11-hit .k11-r+.k11-r{animation-delay:.12s}",
    ".k11-hit .k11-r+.k11-r+.k11-r{animation-delay:.24s}",
    "@keyframes k11-ring{from{opacity:.9;transform:scale(.2)}to{opacity:0;transform:scale(4)}}",
    ".k11-hit .k11-w{animation:b3-pop .4s " + SPRING + " .05s forwards}",
    ".k11-hit .k11-l .fkp-logo{animation:k11-pop .5s " + SPRING + "}",
    "@keyframes k11-pop{40%{scale:1.4}}",
    ".fkp-out.fkp-d-corner{animation:k11-open .7s cubic-bezier(.6,0,.9,.5) forwards;-webkit-mask:radial-gradient(circle at var(--cx) var(--cy),transparent calc(var(--k11-k) * 142cqmax),#000 calc(var(--k11-k) * 142cqmax + 1px));mask:radial-gradient(circle at var(--cx) var(--cy),transparent calc(var(--k11-k) * 142cqmax),#000 calc(var(--k11-k) * 142cqmax + 1px))}",
    "@keyframes k11-open{to{--k11-k:1}}",

    // 12. Font picker: the name tries on four fonts, is talked out of each, and settles on the site's own.
    ".f12-w{display:grid;justify-items:center;gap:3cqmin;width:94cqw;transition:transform .5s ease}",
    ".f12-k{color:var(--muted)}",
    ".f12-n{height:1.25em;font-size:min(calc(88cqw / (var(--n) * .64)),19cqh);line-height:1.25;font-weight:700;white-space:nowrap}",
    ".f12-n span{display:inline-block;animation:f12-sw .22s ease both}",
    "@keyframes f12-sw{from{opacity:0;transform:translateY(.12em) skewX(-6deg)}}",
    ".f12-ok .f12-n{" + DISPLAY + "letter-spacing:-.02em}",
    ".f12-u{width:min(30cqw,24cqmin);height:2px;background:var(--accent);transform:scaleX(0);transition:transform .5s " + SWEEP + "}",
    ".f12-ok .f12-u{transform:none}",
    ".f12-v{min-height:1.3em;font-size:max(13px,2.6cqmin);font-weight:500;color:var(--muted)}",
    ".f12-v b{font-weight:600;color:var(--fg)}",
    ".f12-v span{display:inline-block;animation:s5-in .25s ease both}",
    ".f12-ok .f12-v b{color:var(--accent)}",
    ".fkp-out .f12-w{transform:translateY(-3cqmin)}",

    // 13. Pixel perfect: a pointer drags the mark to the centre, lands one pixel out, and a key nudges it home.
    ".n13{position:absolute;inset:0}",
    ".n13-g{position:absolute;background:var(--brand-red);opacity:0;transition:opacity .12s}",
    ".n13-g1{left:50%;top:0;bottom:0;width:1px}",
    ".n13-g2{top:50%;left:0;right:0;height:1px}",
    ".n13-g.n13-on{opacity:.9}",
    ".n13-m{position:absolute;left:50%;top:46%;height:20cqmin;translate:-50% -50%;transform:translate(calc(var(--dx) * 1cqmin),calc(var(--dy) * 1cqmin));transition:scale .6s ease}",
    ".n13-g2{top:46%}",
    ".n13-x{position:absolute;inset:-1.6cqmin;border:1px solid var(--accent);opacity:0;transition:opacity .15s}",
    ".n13-x b{position:absolute;width:max(6px,1.2cqmin);height:max(6px,1.2cqmin);background:var(--bg);border:1px solid var(--accent)}",
    ".n13-x b:nth-child(1){left:0;top:0;translate:-50% -50%}",
    ".n13-x b:nth-child(2){right:0;top:0;translate:50% -50%}",
    ".n13-x b:nth-child(3){left:0;bottom:0;translate:-50% 50%}",
    ".n13-x b:nth-child(4){right:0;bottom:0;translate:50% 50%}",
    ".n13-drag .n13-x{opacity:1}",
    ".n13-p{position:absolute;left:50%;top:46%;width:max(18px,3.4cqmin);height:max(18px,3.4cqmin);overflow:visible;fill:var(--fg);stroke:var(--bg);stroke-width:1.5;stroke-linejoin:round;transform:translate(calc(var(--px) * 1cqmin),calc(var(--py) * 1cqmin));transition:opacity .2s}",
    ".n13-r{position:absolute;left:0;right:0;top:calc(46% + 15cqmin);display:flex;justify-content:center;gap:1.4em;color:var(--muted);font-variant-numeric:tabular-nums;transition:opacity .2s}",
    ".n13-r b{color:var(--fg)}",
    ".n13-ok .n13-r,.n13-ok .n13-r b{color:var(--accent)}",
    ".n13-k{position:absolute;left:50%;bottom:8cqh;translate:-50% 0;display:grid;place-items:center;width:max(34px,6cqmin);height:max(34px,6cqmin);border-radius:max(6px,1.2cqmin);border:1px solid var(--line);border-bottom-width:3px;background:var(--surface);color:var(--fg);font-family:inherit;font-size:max(14px,2.6cqmin);font-weight:600;opacity:0;transition:opacity .2s}",
    ".n13-key .n13-k{opacity:1}",
    ".n13-hit .n13-k{animation:n13-press .3s ease}",
    "@keyframes n13-press{40%{transform:translateY(2px);background:var(--accent);color:var(--bg)}}",
    ".fkp-out .n13-g,.fkp-out .n13-k,.fkp-out .n13-r,.fkp-out .n13-p{opacity:0}",
    ".fkp-out .n13-m{scale:1.08}",
    ".fkp-out.fkp-d-nudge{animation:fkp-fade .45s ease .15s forwards}",

    // 14. Construction: the circles and lines the mark is built from are drawn, as on a brand sheet, then the mark.
    ".g14-w{display:grid;justify-items:center;gap:2.5cqmin}",
    ".g14-s{display:block;height:min(58cqh,56cqmin,84cqw);width:auto;overflow:visible}",
    ".g14-s line,.g14-s circle,.g14-s rect{fill:none;stroke-width:2.5;stroke-dasharray:1;stroke-dashoffset:1;animation:fkp-draw .8s cubic-bezier(.65,0,.35,1) forwards;animation-delay:calc(var(--i) * 45ms + .1s)}",
    ".g14-s line,.g14-s rect{stroke:var(--muted);opacity:.6}",
    ".g14-s circle{stroke:var(--accent)}",
    ".g14-s text{fill:var(--accent);font-family:var(--mono-font),ui-monospace,monospace;font-size:28px;letter-spacing:.06em;opacity:0;animation:fkp-show .4s ease 1.15s forwards}",
    ".g14-f{fill:var(--fg);opacity:0;animation:fkp-show .5s ease 1.55s forwards}",
    ".g14-c{transition:opacity .25s}",
    ".g14-d{animation:g14-dim .5s ease 1.9s forwards}",
    "@keyframes g14-dim{to{opacity:.7}}",
    ".g14-k{display:flex;gap:1.6em;color:var(--muted);opacity:0;animation:fkp-show .5s ease 1.2s forwards;transition:visibility 0s .2s}",
    ".g14-k b{color:var(--accent);text-transform:none}",
    ".g14-u{position:relative;display:grid;place-items:center}",
    ".g14-u .g14-s *{stroke-width:.35}",
    ".g14-m{position:absolute;height:44%;opacity:0;animation:fkp-show .5s ease 1.55s forwards}",
    ".fkp-out .g14-c{opacity:0}",
    ".fkp-out .g14-k{visibility:hidden}",
    ".fkp-out.fkp-d-grid{animation:fkp-fade .45s ease .3s forwards}",

    // 15. Lorem ipsum: the placeholder headline is selected and deleted, and the real name is typed in.
    ".i15-w{display:grid;gap:2.4cqmin;max-width:86cqw}",
    ".i15-k{color:var(--muted)}",
    ".i15-h{" + DISPLAY + "display:grid;height:1.1em;font-size:min(calc(86cqw / (var(--n) * .62)),20cqh);line-height:1.1;letter-spacing:-.03em;white-space:nowrap}",
    ".i15-ph{color:var(--muted)}",
    ".i15-s{display:grid;height:1.4em;font-size:max(14px,3cqmin);line-height:1.4;font-weight:500;color:var(--muted);white-space:nowrap}",
    // Both wordings of a line stand in its place unseen, so the block is as wide as the wider and never shifts.
    ".i15-h>*,.i15-s>*{grid-area:1/1}",
    ".i15-g{visibility:hidden}",
    ".i15-h span,.i15-s span{position:relative;display:inline-block}",
    ".i15-h span::before,.i15-s span::before{content:'';position:absolute;inset:0 -.06em;background:var(--accent);opacity:.4;transform:scaleX(0);transform-origin:0 50%;transition:transform .3s ease}",
    ".i15-sel span::before{transform:none}",
    ".i15-c{display:inline-block;width:max(2px,.06em);height:.85em;margin-left:.05em;vertical-align:-.06em;background:var(--accent);animation:v9-blink .8s steps(2,jump-none) infinite}",
    ".i15-ok .i15-k{color:var(--accent)}",
    ".fkp-out.fkp-d-lorem{animation:i15-out .7s " + SWEEP + " forwards}",
    "@keyframes i15-out{from{clip-path:inset(0)}to{clip-path:inset(0 0 0 100%)}}",

    // 16. Inchworm: the mark's curved half inches along looking for its dash, finds it, and the two make the mark.
    ".w16-s{display:block;width:min(98cqw,135cqh);height:auto;overflow:visible}",
    ".w16-g{stroke:var(--line);stroke-width:2;transition:opacity .35s}",
    ".w16-b{fill:none;stroke:var(--fg);stroke-linecap:round;stroke-linejoin:round}",
    ".w16-a{fill:var(--accent);transition:fill .3s}",
    ".w16-f{fill:var(--fg);opacity:0}",
    ".w16-e ellipse{fill:var(--bg)}",
    ".w16-e circle{fill:var(--fg)}",
    ".w16-q{" + DISPLAY + "font-size:70px;text-anchor:middle;fill:var(--brand-yellow);opacity:0;transition:opacity .12s}",
    ".w16-all{transform-origin:450px 248px}",
    ".w16-ok .w16-a{fill:var(--fg)}",
    ".w16-ok .w16-f{opacity:1}",
    ".w16-ok .w16-b,.w16-ok .w16-e,.w16-ok .w16-g{opacity:0}",
    ".w16-ok .w16-all{animation:w16-pop .45s " + SPRING + "}",
    "@keyframes w16-pop{0%{transform:scale(.94,1.06)}}",
    ".fkp-out .w16-s{animation:m1-thru .8s cubic-bezier(.7,0,.9,.4) forwards}",
    ".fkp-out.fkp-d-worm,.fkp-out.fkp-d-nap{animation:fkp-fade .45s ease .3s forwards}",

    // 17. The knight: "Fares" is Arabic for knight. The mark rides in with its sword up, cuts the word
    // "Loading" in two, and the name takes the word's place.
    ".h17-w{display:grid;justify-items:center;gap:3cqmin}",
    ".h17-s{display:block;width:min(98cqw,150cqh);height:auto;overflow:visible}",
    ".h17-t{" + DISPLAY + "font-size:86px;letter-spacing:-.02em;fill:var(--muted)}",
    ".h17-n{fill:var(--fg)}",
    ".h17-x{stroke:var(--fg);stroke-width:3;stroke-linecap:round}",
    ".h17-h{fill:var(--fg)}",
    ".h17-f{opacity:.55}",
    ".h17-b{fill:var(--fg)}",
    ".h17-e{fill:var(--bg)}",
    ".h17-r{fill:none;stroke:color-mix(in srgb,var(--fg) 45%,var(--bg));stroke-width:3.5;stroke-linecap:round}",
    ".h17-c{fill:var(--accent)}",
    ".h17-v{stroke:var(--bg);stroke-width:16}",
    ".h17-a{fill:var(--accent);transition:fill .3s}",
    ".h17-k{color:var(--muted);transition:color .3s}",
    ".h17-k span{margin:0 .35em;font-family:system-ui,sans-serif;font-size:1.3em;letter-spacing:0}",
    ".h17-ok .h17-a{fill:var(--fg)}",
    ".h17-ok .h17-k{color:var(--accent)}",
    ".h17-ok .w16-g{opacity:0}",
    ".fkp-out.fkp-d-knight{animation:h17-out .75s " + SWEEP + " forwards}",
    "@keyframes h17-out{from{clip-path:polygon(0% 0,200% 0,200% 100%,-40% 100%)}to{clip-path:polygon(160% 0,200% 0,200% 100%,120% 100%)}}",

    // 18. Caught napping: the mark is asleep on the job, and wakes with a start when the page is ready.
    ".z18-w{display:grid;justify-items:center;gap:1cqmin}",
    ".z18-z{" + DISPLAY + "fill:var(--muted)}",
    ".z18-k{min-height:1.3em;font-size:max(14px,2.8cqmin);font-weight:500;color:var(--muted);transition:opacity .2s}",
    ".z18-k span{display:inline-block;animation:s5-in .25s ease both}",
    ".z18-up .z18-k{color:var(--fg)}",
    ".fkp-out .z18-k{opacity:0}",
  ].join("");

  var esc = function (text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var q = function (root, selector) {
    return root.querySelector(selector);
  };
  var svg = function (inside) {
    return '<svg class="fkp-logo" viewBox="0 0 500 609.08" aria-hidden="true">' + inside + "</svg>";
  };
  /** The mark, or the logo uploaded in the dashboard in its place. */
  var logo = function (c) {
    if (c.logo) return '<img class="fkp-logo" src="' + esc(c.logo) + '" alt="">';
    return svg('<path pathLength="1" d="' + A + '"/><path pathLength="1" d="' + B + '"/>');
  };
  var corners = "<b></b><b></b><b></b><b></b>";

  // The mark's curved half as one thick line: a straight run, a bend of 131.5 degrees, a straight
  // run. Laid flat it is a worm; bent all the way it is the mark's own shape, at half its size, in
  // a scene 900 wide whose ground is at 400. Inchworm and Caught napping are both played by it.
  var HALF = { TAIL: 47.7, BEND: 91.8, NECK: 47.6, LONG: 187.1, FLOOR: 360, TURN: (131.5 * Math.PI) / 180, HOME: 534.8 };
  var easeIO = function (k) {
    k = Math.max(0, Math.min(k, 1));
    return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  };
  var overshoot = function (k) {
    k = Math.max(0, Math.min(k, 1));
    return 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
  };
  var fix = function (value) {
    return value.toFixed(1);
  };
  /** The half with its tail down at `tail` and its front bent up and back by `bent` of the whole turn, `lift` off the ground. */
  var curl = function (tail, bent, lift) {
    var y = HALF.FLOOR - lift;
    var at = tail - HALF.TAIL;
    var turn = bent * HALF.TURN;
    var d = "M" + fix(tail) + "," + fix(y) + " L" + fix(at) + "," + fix(y);
    if (turn < 0.01) return { d: d + " L" + fix(tail - HALF.LONG) + "," + fix(y), head: [tail - HALF.LONG, y], way: [-1, 0], fat: 80 };
    var round = HALF.BEND / turn;
    var x = at;
    var up = y;
    for (var i = 1; i <= 16; i++) {
      var angle = (turn * i) / 16;
      x = at - round * Math.sin(angle);
      up = y - round + round * Math.cos(angle);
      d += " L" + fix(x) + "," + fix(up);
    }
    var way = [-Math.cos(turn), -Math.sin(turn)];
    var head = [x + HALF.NECK * way[0], up + HALF.NECK * way[1]];
    return { d: d + " L" + fix(head[0]) + "," + fix(head[1]), head: head, way: way, fat: 80 };
  };
  /** Two eyes on the head of a pose, turned with it: one near the nose, one a little behind and higher. */
  var eyesOn = function (pose, look, open, lids, glints) {
    var fx = pose.way[0];
    var fy = pose.way[1];
    var places = [
      [pose.head[0] + fx * (15 + look) - fy * 10, pose.head[1] + fy * (15 + look) + fx * 10],
      [pose.head[0] + fx * (-13 + look) - fy * 14, pose.head[1] + fy * (-13 + look) + fx * 14],
    ];
    for (var i = 0; i < 2; i++) {
      lids[i].setAttribute("cx", fix(places[i][0]));
      lids[i].setAttribute("cy", fix(places[i][1]));
      lids[i].setAttribute("ry", fix(11 * open));
      glints[i].setAttribute("cx", fix(places[i][0] + 3.2));
      glints[i].setAttribute("cy", fix(places[i][1] - 4));
      glints[i].setAttribute("opacity", open < 0.5 ? 0 : 1);
    }
  };
  // The knight's horse, seen from its near side, in the same scene: the point on the ground under
  // its middle is 0,0 and it is 190 tall at the shoulder. The same drawing as the games and the
  // "page not found" scene (src/lib/horse.ts), copied here because nothing can be imported: a
  // change there is made here too.
  var HORSE = {
    body: "M50,-205C24,-197,-18,-194,-44,-200C-68,-209,-94,-204,-107,-184C-117,-168,-117,-146,-105,-129C-95,-117,-79,-113,-62,-116C-30,-110,8,-96,44,-97C72,-98,94,-110,103,-134C109,-152,105,-176,93,-190C81,-202,66,-207,50,-205Z",
    neck: "M36,-196C56,-232,84,-268,116,-296L152,-258C134,-234,118,-204,106,-158C88,-148,58,-158,36,-196Z",
    head: "M110,-294C120,-305,138,-304,148,-294L189,-236C197,-224,198,-210,190,-203C183,-197,173,-198,168,-205L157,-219C156,-236,146,-250,130,-256L110,-266Z",
    ear: "M121,-296L128,-330L140,-292Z",
    farEar: "M110,-294L113,-322L125,-293Z",
    // The cloth under the saddle, and the bridle: a band over the nose and one behind the jaw.
    cloth: "M-58,-203C-40,-198,-6,-196,22,-200L18,-166C-6,-160,-36,-162,-54,-168Z",
    bridle: "M163,-272L181,-201M118,-292L142,-248",
  };
  /** Counts the scenes drawn, so that each has names of its own for what it cuts with. */
  var drawn16 = 0;

  // Each design: how long its story takes (`min`), how long it rests on its last frame
  // (`hold`), how long it takes to leave (`out`), and what it draws. `run`, where there is
  // one, is called on every frame with how far along the wait is (0 to 1) and the time passed.
  var DESIGNS = {
    mark: {
      min: 1900,
      out: 800,
      html: function (c) {
        return '<div class="fkp-c"><div class="m1-w"><div class="m1-l">' + logo(c) + '</div><div class="m1-b"><i></i></div></div></div>';
      },
    },

    pen: {
      min: 2500,
      out: 550,
      html: function (c) {
        var frame = '<i class="p2-x">' + corners + '</i><span class="fkp-mono p2-t">logo_final_FINAL.svg</span>';
        if (c.logo) return '<div class="fkp-c"><div class="p2-a p2-i">' + logo(c) + frame + "</div></div>";
        var points = function (list, from, takes) {
          return list
            .map(function (point) {
              return '<rect class="p2-pt" x="' + (point[0] - 8) + '" y="' + (point[1] - 8) + '" width="16" height="16" style="--d:' + (from + point[2] * takes).toFixed(2) + '"/>';
            })
            .join("");
        };
        var nib = '<path d="M0,0 L9,36 L21,27 L44,50 L50,44 L27,21 L36,9 Z"/>';
        return (
          '<div class="fkp-c"><div class="p2-a">' +
          svg(
            '<path class="p2-f" d="' + A + '"/><path class="p2-f" d="' + B + '"/>' +
              '<path class="p2-s" pathLength="1" d="' + A + '"/><path class="p2-s p2-s2" pathLength="1" d="' + B + '"/>' +
              points(POINTS_A, 0.2, 0.8) + points(POINTS_B, 0.7, 1) +
              '<g class="p2-n p2-n1">' + nib + '</g><g class="p2-n p2-n2">' + nib + "</g>",
          ) +
          frame +
          "</div></div>"
        );
      },
    },

    bigger: {
      min: 3300,
      out: 800,
      html: function (c) {
        var said = function (who, text, mine) {
          return '<p class="b3-m' + (mine ? " b3-me" : "") + '"><b>' + who + "</b>" + text + "</p>";
        };
        return (
          '<div class="b3-l">' + logo(c) + '</div><div class="b3-c">' +
          said("Client", "Can you make the logo bigger?") + said("Client", "A bit bigger.") + said("Client", "BIGGER.") + said("Me", "Fine.", true) +
          "</div>"
        );
      },
    },

    counter: {
      min: 2000,
      hold: 250,
      out: 800,
      mono: true,
      html: function (c) {
        return (
          '<div class="c4"><div class="fkp-mono c4-r"><span>' + esc(c.name) + "</span><span>Portfolio &middot; " + c.year + "</span></div>" +
          '<div class="c4-n"><span data-n>0</span><sup>%</sup></div><div class="c4-b"><i></i></div>' +
          '<div class="fkp-mono c4-r"><span>Loading</span><span>' + esc(c.motto) + "</span></div></div>"
        );
      },
      run: function (root) {
        var number = q(root, "[data-n]");
        return function (p) {
          number.textContent = Math.round(p * 100);
        };
      },
    },

    stuck: {
      min: 3300,
      hold: 650,
      out: 700,
      mono: true,
      html: function () {
        return (
          '<div class="fkp-c"><div class="s5-w"><div class="s5-r"><span class="fkp-mono">Loading</span><span class="s5-n" data-n>0%</span></div>' +
          '<div class="s5-b"><i data-b></i></div><p class="s5-c" data-c>&nbsp;</p></div></div>'
        );
      },
      run: function (root) {
        var number = q(root, "[data-n]");
        var bar = q(root, "[data-b]");
        var caption = q(root, "[data-c]");
        var says = ["Almost there.", "Any second now.", "It\u2019s always the last 1%.", "There. 100%."];
        var shown = -1;
        return function (p, t) {
          var value = p >= 1 ? 100 : Math.min(99, Math.round(99 * (1 - Math.pow(1 - Math.min(t / 900, 1), 3))));
          number.textContent = value + "%";
          bar.style.width = value + "%";
          var at = p >= 1 ? 3 : t >= 2600 ? 2 : t >= 1800 ? 1 : t >= 1000 ? 0 : -1;
          if (at === shown) return;
          shown = at;
          caption.innerHTML = "<span>" + says[at] + "</span>";
          // The bar gives a little shake each time it is spoken to.
          bar.parentNode.classList.remove("s5-j");
          void bar.parentNode.offsetWidth;
          bar.parentNode.classList.add("s5-j");
          if (at === 3) root.classList.add("s5-ok");
        };
      },
    },

    excuses: {
      min: 2760,
      hold: 600,
      out: 500,
      mono: true,
      html: function (c) {
        return '<div class="fkp-c"><div class="e6-w"><p class="fkp-mono e6-k">' + esc(c.name) + ' &middot; getting ready</p><ul class="e6-l" data-l></ul></div></div>';
      },
      run: function (root, c) {
        var list = q(root, "[data-l]");
        var at = -1;
        var done = false;
        var add = function (text, last) {
          if (list.lastElementChild) list.lastElementChild.className = "e6-ok";
          var line = document.createElement("li");
          line.className = last ? "e6-on e6-ok" : "e6-on";
          line.innerHTML = "<i></i><span></span>";
          line.lastChild.textContent = text;
          list.appendChild(line);
          while (list.children.length > 4) list.removeChild(list.firstElementChild);
        };
        return function (p, t) {
          if (done) return;
          if (p >= 1) {
            done = true;
            return add("Ready.", true);
          }
          var step = Math.floor(t / 640);
          if (step > at) {
            at = step;
            add(c.lines[at % c.lines.length] + "\u2026");
          }
        };
      },
    },

    letters: {
      min: 1900,
      out: 1200,
      clear: true,
      mono: true,
      html: function (c) {
        var letters = Array.from(c.name);
        var index = 0;
        var name = letters
          .map(function (letter) {
            return letter === " " ? '<span style="width:.3em"></span>' : '<span><i style="--i:' + index++ + '">' + esc(letter) + "</i></span>";
          })
          .join("");
        return (
          '<div class="l7-d l7-d1"></div><div class="l7-d l7-d2"></div><div class="fkp-c"><div class="l7-w">' +
          '<p class="l7-n" style="--n:' + Math.max(letters.length, 4) + '" aria-label="' + esc(c.name) + '">' + name + "</p>" +
          '<div class="l7-r"></div><p class="fkp-mono l7-m">' + esc(c.motto) + "</p></div></div>"
        );
      },
    },

    fill: {
      min: 2000,
      hold: 250,
      out: 800,
      mono: true,
      html: function (c) {
        var words = (c.motto || c.name).split(/\s+/).filter(Boolean);
        // Up to three words stand one to a line; more are set in two lines.
        var rows = words.length <= 3 ? words : [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")];
        var longest = rows.reduce(function (most, row) {
          return Math.max(most, row.length);
        }, 3);
        var set = rows
          .map(function (row) {
            return "<span>" + esc(row) + "</span>";
          })
          .join("");
        return (
          '<div class="fkp-c"><div class="f8-w"><div class="f8-t" style="--n:' + longest + ";--r:" + rows.length + '"><div class="f8-o">' + set + '</div><div class="f8-f" aria-hidden="true">' + set + "</div></div>" +
          '<div class="fkp-mono f8-r"><span>' + esc(c.name) + "</span><b data-n>0%</b></div></div></div>"
        );
      },
      run: function (root) {
        var number = q(root, "[data-n]");
        return function (p) {
          number.textContent = Math.round(p * 100) + "%";
        };
      },
    },

    viewfinder: {
      min: 2250,
      out: 820,
      mono: true,
      html: function (c) {
        return (
          '<div class="v9-s v9-s1"></div><div class="v9-s v9-s2"></div><div class="v9"><i class="v9-g"></i>' +
          '<i class="v9-k v9-k1"></i><i class="v9-k v9-k2"></i><i class="v9-k v9-k3"></i><i class="v9-k v9-k4"></i>' +
          '<div class="fkp-mono v9-t v9-t1"><b></b>Rec</div><div class="fkp-mono v9-t v9-t2" data-n>00:00:00:00</div>' +
          '<div class="fkp-mono v9-t v9-t3">ISO 400 &middot; 1/50 &middot; F2.8</div><div class="fkp-mono v9-t v9-t4">4K &middot; 25</div>' +
          '<div class="v9-m">' + logo(c) + '</div><i class="v9-f">' + corners + "</i></div>"
        );
      },
      run: function (root) {
        var code = q(root, "[data-n]");
        var two = function (value) {
          return (value < 10 ? "0" : "") + value;
        };
        return function (p, t) {
          var frames = Math.floor(t / 40);
          code.textContent = "00:00:" + two(Math.floor(frames / 25) % 60) + ":" + two(frames % 25);
        };
      },
    },

    slate: {
      min: 2100,
      out: 450,
      mono: true,
      html: function (c) {
        var row = function (label, value) {
          return "<p><span>" + label + "</span><b>" + esc(value) + "</b></p>";
        };
        return (
          '<div class="fkp-c"><div class="t10-w"><div class="t10-a"></div><div class="t10-h"></div><div class="fkp-mono t10-b">' +
          row("Prod.", c.name) + '<div class="t10-g">' + row("Scene", "01") + row("Take", "47") + row("Roll", "A") + "</div>" +
          row("Note", c.motto || "Portfolio") + row("Date", c.date) + "</div></div></div>"
        );
      },
    },

    corner: {
      min: 2300,
      hold: 880,
      out: 700,
      mono: true,
      html: function (c) {
        return (
          '<div class="k11-l" data-l>' + logo(c) + '</div><p class="k11-w">Corner.</p><i class="k11-r"></i><i class="k11-r"></i><i class="k11-r"></i>' +
          '<p class="fkp-mono k11-t"><span data-s>Waiting for the corner</span><span>Bounces <b data-n>0</b></span></p>'
        );
      },
      run: function (root) {
        var mark = q(root, "[data-l]");
        var count = q(root, "[data-n]");
        var says = q(root, "[data-s]");
        var colours = ["var(--fg)", "var(--accent)", "var(--brand-yellow)", "var(--brand-red)"];
        var hits = 0;
        var glide = null;
        var hit = false;
        // Where a point that bounces between 0 and `room` is after travelling `far`, and which way it is going.
        var bounce = function (far, room) {
          var lap = ((far % (2 * room)) + 2 * room) % (2 * room);
          return { at: lap <= room ? lap : 2 * room - lap, on: lap <= room, walls: Math.floor(far / room) };
        };
        return function (p, t) {
          var wide = root.clientWidth - mark.offsetWidth;
          var tall = root.clientHeight - mark.offsetHeight;
          if (wide <= 0 || tall <= 0) return;
          // Worked out from the time alone, so a slow frame never slows the mark.
          var across = bounce(wide * 0.16 + (root.clientWidth * 0.6 * t) / 1000, wide);
          var down = bounce(tall * 0.28 + (root.clientHeight * 0.76 * t) / 1000, tall);
          var x = across.at;
          var y = down.at;
          // The page is ready: the mark makes for the corner it was already heading to.
          if (p > 0.9001 && !glide) {
            glide = { x: x, y: y, tx: across.on ? wide : 0, ty: down.on ? tall : 0, from: t };
            root.style.setProperty("--cx", across.on ? "100%" : "0%");
            root.style.setProperty("--cy", down.on ? "100%" : "0%");
          }
          if (glide) {
            var k = Math.min((t - glide.from) / 600, 1);
            k = k * k;
            x = glide.x + (glide.tx - glide.x) * k;
            y = glide.y + (glide.ty - glide.y) * k;
            if (k >= 1 && !hit) {
              hit = true;
              root.classList.add("k11-hit");
              mark.style.color = "var(--brand-yellow)";
              count.textContent = hits + 1;
              says.textContent = "It finally happened";
            }
          } else if (across.walls + down.walls !== hits) {
            hits = across.walls + down.walls;
            count.textContent = hits;
            mark.style.color = colours[hits % colours.length];
          }
          mark.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
        };
      },
    },

    fonts: {
      min: 2160,
      hold: 800,
      out: 550,
      mono: true,
      html: function (c) {
        return (
          '<div class="fkp-c"><div class="f12-w"><p class="fkp-mono f12-k">Choosing a font</p>' +
          '<p class="f12-n" data-n style="--n:' + Math.max(Array.from(c.name).length, 6) + ";font-family:" + esc(TRIES[0][0]) + '"><span>' + esc(c.name) + "</span></p>" +
          '<i class="f12-u"></i><p class="f12-v" data-v>&nbsp;</p></div></div>'
        );
      },
      run: function (root, c) {
        var name = q(root, "[data-n]");
        var verdict = q(root, "[data-v]");
        // The site's own display font, by the name a person would call it.
        var mine = (getComputedStyle(root).getPropertyValue("--display-font").split(",")[0] || "").replace(/["']/g, "").replace(/\s+Variable$/i, "").trim();
        var at = -1;
        return function (p, t) {
          var step = p > 0.9001 ? TRIES.length : Math.floor(t / 540) % TRIES.length;
          if (step === at) return;
          at = step;
          var settled = step === TRIES.length;
          root.classList.toggle("f12-ok", settled);
          name.style.fontFamily = settled ? "" : TRIES[step][0];
          name.innerHTML = "<span>" + esc(c.name) + "</span>";
          verdict.innerHTML = settled
            ? "<span><b>" + esc(mine || "This one") + ".</b> That\u2019s the one.</span>"
            : "<span><b>" + TRIES[step][1] + "?</b> " + TRIES[step][2] + "</span>";
        };
      },
    },

    nudge: {
      min: 2350,
      hold: 450,
      out: 600,
      mono: true,
      html: function (c) {
        return (
          '<div class="n13"><i class="n13-g n13-g1" data-g1></i><i class="n13-g n13-g2" data-g2></i>' +
          '<div class="n13-m" data-m style="--dx:9;--dy:-6">' + logo(c) + '<i class="n13-x">' + corners + "</i></div>" +
          '<svg class="n13-p" data-p viewBox="0 0 24 24" style="--px:44;--py:38" aria-hidden="true"><path d="M3 2 19 11 11.5 12.8 8 20Z"/></svg>' +
          '<p class="fkp-mono n13-r"><span>X <b data-x>72</b></span><span>Y <b data-y>\u221248</b></span><span data-s>Off centre</span></p>' +
          '<kbd class="n13-k">&larr;</kbd></div>'
        );
      },
      run: function (root) {
        var mark = q(root, "[data-m]");
        var hand = q(root, "[data-p]");
        var across = q(root, "[data-x]");
        var down = q(root, "[data-y]");
        var says = q(root, "[data-s]");
        var level = q(root, "[data-g2]");
        var plumb = q(root, "[data-g1]");
        var ease = function (k) {
          k = Math.max(0, Math.min(k, 1));
          return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        };
        var place = function (dx, dy, px, py) {
          mark.style.setProperty("--dx", dx.toFixed(3));
          mark.style.setProperty("--dy", dy.toFixed(3));
          hand.style.setProperty("--px", px.toFixed(3));
          hand.style.setProperty("--py", py.toFixed(3));
          // One step of the key is one pixel, whatever the screen.
          var x = dx > 0.61 ? Math.max(2, Math.round(dx * 8)) : dx > 0 ? 1 : 0;
          var y = Math.round(dy * 8);
          across.textContent = x;
          down.textContent = y < 0 ? "\u2212" + -y : y;
        };
        var stage = 0;
        return function (p, t) {
          if (stage === 4) return;
          if (t < 750) {
            // The pointer comes for the mark.
            var come = ease((t - 250) / 500);
            return place(9, -6, 44 + (10 - 44) * come, 38 + (-5 - 38) * come);
          }
          if (t < 1500) {
            if (stage < 1) {
              stage = 1;
              root.classList.add("n13-drag");
            }
            var dx = 9 - 8.4 * ease((t - 750) / 750);
            var dy = -6 * (1 - ease((t - 750) / 600));
            level.classList.toggle("n13-on", dy > -0.02);
            return place(dx, dy, dx + 1, dy + 1);
          }
          if (t < 2000) {
            if (stage < 2) {
              stage = 2;
              // Let go, but still selected: the arrow keys move what is selected.
              level.classList.add("n13-on");
              says.textContent = "So close";
            }
            if (t >= 1650) root.classList.add("n13-key");
            var away = ease((t - 1500) / 350);
            return place(0.6, 0, 1.6 + 12 * away, 1 + 11 * away);
          }
          // One press of the arrow key, and both guides agree.
          stage = 4;
          root.classList.add("n13-key", "n13-hit", "n13-ok");
          level.classList.add("n13-on");
          plumb.classList.add("n13-on");
          says.textContent = "Pixel perfect";
          place(0, 0, 13.6, 12);
        };
      },
    },

    grid: {
      min: 2250,
      out: 750,
      mono: true,
      html: function (c) {
        var n = 0;
        var line = function (x1, y1, x2, y2) {
          return '<line pathLength="1" style="--i:' + n++ + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
        };
        var ring = function (x, y, r) {
          return '<circle pathLength="1" style="--i:' + n++ + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
        };
        var note = '<p class="fkp-mono g14-k"><span>' + esc(c.name) + "</span><span>Construction</span><b>r &middot; 2r</b></p>";
        // An uploaded logo has no known geometry: it stands on a plain grid instead.
        if (c.logo) {
          return (
            '<div class="fkp-c"><div class="g14-w"><div class="g14-u"><svg class="g14-s" viewBox="0 0 100 100" aria-hidden="true"><g class="g14-c"><g class="g14-d">' +
            line(20, 0, 20, 100) + line(50, 0, 50, 100) + line(80, 0, 80, 100) + line(0, 20, 100, 20) + line(0, 50, 100, 50) + line(0, 80, 100, 80) +
            ring(50, 50, 30) + ring(50, 50, 42.4) +
            '</g></g></svg><div class="g14-m">' + logo(c) + "</div></div>" + note + "</div></div>"
          );
        }
        // The mark is five circles of two sizes, one twice the other, and the lines that join them.
        return (
          '<div class="fkp-c"><div class="g14-w"><svg class="g14-s" viewBox="-150 -120 800 850" aria-hidden="true"><g class="g14-c"><g class="g14-d">' +
          line(0, -90, 0, 700) + line(500, -90, 500, 700) + line(-110, 0, 610, 0) + line(-110, 609.08, 610, 609.08) +
          line(-21.2, 522.3, 374.3, 29) + line(-46, 296.7, 249.1, -71.4) + line(125.3, 430.8, 347.7, 179.7) + line(245.4, 537.3, 467.8, 286) + line(180, 445.6, 610, 451) +
          ring(230.36, 80.24, 80.2) + ring(160.45, 295.65, 160.4) + ring(324.94, 447.41, 160.4) + ring(328.2, 322.7, 80.2) + ring(419.8, 528.9, 80.2) +
          '<text x="326" y="52">r</text><text x="-118" y="306">2r</text><text x="508" y="350">2r</text><text x="520" y="540">r</text>' +
          '</g></g><path class="g14-f" d="' + A + '"/><path class="g14-f" d="' + B + '"/></svg>' + note + "</div></div>"
        );
      },
    },

    lorem: {
      min: 2750,
      hold: 400,
      out: 700,
      mono: true,
      html: function (c) {
        return (
          '<div class="fkp-c"><div class="i15-w"><p class="fkp-mono i15-k" data-k>Headline &middot; placeholder</p>' +
          '<div class="i15-h" style="--n:' + Math.max(Array.from(c.name).length, 11) + '"><i class="i15-g">Lorem ipsum</i><i class="i15-g">' + esc(c.name) + '</i><p class="i15-ph" data-h><span>Lorem ipsum</span></p></div>' +
          '<div class="i15-s"><i class="i15-g">Dolor sit amet, consectetur.</i><i class="i15-g">' + esc(c.motto || "Portfolio " + c.year) + '</i><p data-s><span>Dolor sit amet, consectetur.</span></p></div></div></div>'
        );
      },
      run: function (root, c) {
        var label = q(root, "[data-k]");
        var head = q(root, "[data-h]");
        var sub = q(root, "[data-s]");
        var name = Array.from(c.name);
        var line = Array.from(c.motto || "Portfolio " + c.year);
        var stage = 0;
        var typed = -1;
        var write = function (node, letters, from, takes, t) {
          var count = Math.min(Math.floor(((t - from) / takes) * (letters.length + 1)), letters.length);
          if (count === typed) return;
          typed = count;
          node.innerHTML = "<span>" + esc(letters.slice(0, count).join("")) + '</span><i class="i15-c"></i>';
        };
        var set = function (node, letters) {
          node.innerHTML = "<span>" + esc(letters.join("")) + "</span>";
        };
        return function (p, t) {
          if (stage === 0 && t >= 450) {
            stage = 1;
            head.classList.add("i15-sel");
          }
          if (stage === 1 && t >= 900) {
            stage = 2;
            typed = -1;
            head.classList.remove("i15-sel", "i15-ph");
          }
          if (stage === 2) {
            write(head, name, 900, 700, t);
            if (t >= 1750) {
              stage = 3;
              set(head, name);
              sub.classList.add("i15-sel");
            }
          }
          if (stage === 3 && t >= 2100) {
            stage = 4;
            typed = -1;
            sub.classList.remove("i15-sel");
            sub.style.color = "var(--fg)";
          }
          if (stage === 4) {
            write(sub, line, 2100, 450, t);
            if (t >= 2650) {
              stage = 5;
              set(sub, line);
              label.textContent = "Headline \u00b7 real content";
              root.classList.add("i15-ok");
            }
          }
        };
      },
    },
    worm: {
      min: 3250,
      hold: 500,
      out: 800,
      html: function (c) {
        // The scene is made of the mark's own geometry, so an uploaded logo gets the plain mark design.
        if (c.logo) return DESIGNS.mark.html(c);
        return (
          '<div class="fkp-c"><svg class="w16-s" viewBox="0 0 900 520" aria-hidden="true"><line class="w16-g" x1="30" y1="400" x2="870" y2="400"/>' +
          '<g class="w16-all"><path class="w16-a" data-a d="' + A + '"/><path class="w16-b" data-b/>' +
          '<path class="w16-f" transform="translate(325.4 96.2) scale(.4988)" d="' + B + '"/>' +
          '<g class="w16-e" data-e><ellipse rx="11"/><ellipse rx="11"/><circle r="3.4"/><circle r="3.4"/></g></g>' +
          '<text class="w16-q" data-q>?</text></svg></div>'
        );
      },
      run: function (root, c) {
        if (c.logo) return null;
        var body = q(root, "[data-b]");
        var dash = q(root, "[data-a]");
        var eyes = q(root, "[data-e]");
        var says = q(root, "[data-q]");
        var lids = eyes.querySelectorAll("ellipse");
        var glints = eyes.querySelectorAll("circle");
        var LONG = HALF.LONG;
        var SHORT = LONG * 0.55;
        var STEP = LONG - SHORT;
        var FLOOR = HALF.FLOOR;
        var HOME = HALF.HOME;
        var ease = easeIO;
        var spring = overshoot;
        var n = fix;
        var rear = curl;
        // Inching: the tail is drawn up to the head, the back arches, then the head reaches out.
        var inch = function (from, k) {
          var head = k < 0.5 ? from : from - STEP * ease(k * 2 - 1);
          var tail = k < 0.5 ? from + LONG - STEP * ease(k * 2) : from + SHORT;
          var span = tail - head;
          var arch = (0.42 * Math.sqrt(Math.max(LONG * LONG - span * span, 0))) / 0.75;
          return {
            d: "M" + n(tail) + "," + FLOOR + " C" + n(tail - span * 0.25) + "," + n(FLOOR - arch) + " " + n(head + span * 0.25) + "," + n(FLOOR - arch) + " " + n(head) + "," + FLOOR,
            head: [head, FLOOR],
            way: [-1, 0],
            fat: 80 + arch * 0.07,
          };
        };
        var done = false;
        return function (p, t) {
          if (done) return;
          // The story's own clock, a little quicker than the wall's.
          var s = t * 1.1;
          var pose;
          var look = 0;
          var open = 1;
          var word = "";
          // The dash: where its middle is, and how far it is tipped over.
          var ax = 220;
          var ay = FLOOR;
          var tip = 51.3;
          var seen = 1;
          if (s < 150) {
            pose = inch(768.3, 0);
          } else if (s < 950) {
            // In from the right, two steps.
            var step = Math.min(Math.floor((s - 150) / 400), 1);
            pose = inch(768.3 - STEP * step, (s - 150) / 400 - step);
          } else if (s < 1950) {
            // Up on its tail for a look: ahead, behind, ahead again, and there it is.
            var found = s >= 1750;
            var hop = found ? 24 * Math.sin(Math.PI * Math.min((s - 1750) / 200, 1)) : 0;
            pose = rear(600 + LONG, found ? 0.3 * (1 - ease((s - 1750) / 200)) : 0.3 * ease((s - 950) / 250), hop);
            look = s < 1300 ? 5 * ease((s - 1000) / 150) : s < 1600 ? 5 - 11 * ease((s - 1300) / 150) : -6 + 11 * ease((s - 1600) / 120);
            open = found ? 1.3 : s > 1480 && s < 1560 ? 0.12 : 1;
            word = found ? "!" : s > 1050 && s < 1600 ? "?" : "";
          } else if (s < 2730) {
            // Three quick steps to it.
            var quick = Math.min(Math.floor((s - 1950) / 260), 2);
            pose = inch(600 - STEP * quick, (s - 1950) / 260 - quick);
            look = 5;
            word = s < 2150 ? "!" : "";
          } else if (s < 2830) {
            // A nudge with the nose.
            var nudge = Math.sin((Math.PI * (s - 2730)) / 100);
            pose = rear(HOME, 0, 0);
            ax = 220 - 9 * nudge;
            ay = FLOOR - 7 * nudge;
            look = 5;
          } else {
            // The worm curls into its place, the dash hops up into its own, and that is the mark.
            var k = Math.min((s - 2830) / 600, 1);
            pose = rear(HOME, spring(k), 0);
            ax = 220 + (387.3 - 220) * ease(k);
            ay = FLOOR + (202.4 - FLOOR) * ease(k) - 60 * Math.sin(Math.PI * k);
            tip = 51.3 * (1 - spring(k));
            seen = 1 - Math.max(0, Math.min((k - 0.45) / 0.35, 1));
            if (k >= 1) {
              done = true;
              root.classList.add("w16-ok");
            }
          }
          body.setAttribute("d", pose.d);
          body.setAttribute("stroke-width", n(pose.fat));
          dash.setAttribute("transform", "translate(" + n(ax) + " " + n(ay) + ") rotate(" + n(tip) + ") scale(.4988) translate(-124 -212.9)");
          eyesOn(pose, look, open, lids, glints);
          eyes.setAttribute("opacity", n(seen));
          if (word) {
            says.textContent = word;
            says.setAttribute("x", n(pose.head[0] - 6));
            says.setAttribute("y", n(pose.head[1] - 62));
          }
          says.style.opacity = word ? 1 : 0;
        };
      },
    },
    knight: {
      min: 3050,
      hold: 650,
      out: 750,
      mono: true,
      html: function (c) {
        // The rider is the mark itself, so an uploaded logo gets the plain mark design.
        if (c.logo) return DESIGNS.mark.html(c);
        var id = "h17-" + ++drawn16;
        var word = '<text class="h17-t" x="425" y="400">LOADING</text>';
        return (
          '<div class="fkp-c"><div class="h17-w"><svg class="h17-s" viewBox="0 0 900 420" aria-hidden="true">' +
          // The cut runs through the word from end to end, a little downhill.
          '<defs><clipPath id="' + id + 'a"><polygon points="380,220 900,220 900,382 380,350.8"/></clipPath>' +
          '<clipPath id="' + id + 'b"><polygon points="380,350.8 900,382 900,480 380,480"/></clipPath></defs>' +
          '<line class="w16-g" x1="30" y1="400" x2="870" y2="400"/>' +
          '<g data-w1><g clip-path="url(#' + id + 'a)">' + word + '</g></g><g data-w2><g clip-path="url(#' + id + 'b)">' + word + "</g></g>" +
          '<line class="h17-x" data-x x1="395" y1="351.7" x2="395" y2="351.7" opacity="0"/>' +
          '<text class="h17-t h17-n" data-n x="362" y="400" opacity="0">' + esc(c.name) + "</text>" +
          // The horse, drawn standing over the point on the ground under its middle: its tail, the legs of
          // its far side, its trunk (body, neck and head, saddle cloth), the legs of its near side, the rein.
          '<g class="h17-h" data-h><path data-tail/><path class="h17-f" data-leg/><path class="h17-f" data-leg/>' +
          '<g data-trunk><path d="' + HORSE.body + '"/>' +
          '<g data-neck><path class="h17-f" d="' + HORSE.farEar + '"/><path data-mane/><path d="' + HORSE.neck + '"/><path d="' + HORSE.head + '"/><path d="' + HORSE.ear + '"/>' +
          '<circle class="h17-e" cx="147" cy="-271" r="3.8"/><circle class="h17-e" cx="187" cy="-213" r="2.2"/>' +
          '<path class="h17-r" d="' + HORSE.bridle + '"/><path data-lock/></g>' +
          '<path class="h17-c" d="' + HORSE.cloth + '"/></g><path data-leg/><path data-leg/><path class="h17-r" data-rein/></g>' +
          '<g data-k><path class="h17-b" d="' + B + '"/><line class="h17-v" data-visor/><path class="h17-a" data-a d="' + A + '"/></g></svg>' +
          '<p class="fkp-mono h17-k">Fares<span lang="ar" dir="rtl">\u0641\u0627\u0631\u0633</span>\u00b7 Arabic for knight</p></div></div>'
        );
      },
      run: function (root, c) {
        if (c.logo) return null;
        var horse = q(root, "[data-h]");
        var rider = q(root, "[data-k]");
        var sword = q(root, "[data-a]");
        var visor = q(root, "[data-visor]");
        var tail = q(root, "[data-tail]");
        var mane = q(root, "[data-mane]");
        var lock = q(root, "[data-lock]");
        var rein = q(root, "[data-rein]");
        var trunk = q(root, "[data-trunk]");
        var neck = q(root, "[data-neck]");
        var legs = root.querySelectorAll("[data-leg]");
        var above = q(root, "[data-w1]");
        var below = q(root, "[data-w2]");
        var cut = q(root, "[data-x]");
        var name = q(root, "[data-n]");
        var n = fix;
        var DEG = Math.PI / 180;
        var mix = function (from, to, k) {
          return from + (to - from) * k;
        };
        var line = function (el, x1, y1, x2, y2) {
          el.setAttribute("x1", n(x1));
          el.setAttribute("y1", n(y1));
          el.setAttribute("x2", n(x2));
          el.setAttribute("y2", n(y2));
        };
        // A round spot, and a limb that narrows from one joint to the next: both drawn the same way round, so they join.
        var spot = function (x, y, r) {
          return "M" + n(x - r) + "," + n(y) + "a" + n(r) + "," + n(r) + " 0 1,0 " + n(2 * r) + ",0a" + n(r) + "," + n(r) + " 0 1,0 " + n(-2 * r) + ",0Z";
        };
        var taper = function (x1, y1, x2, y2, w1, w2, flat) {
          var dx = x2 - x1;
          var dy = y2 - y1;
          var far = Math.sqrt(dx * dx + dy * dy) || 1;
          var nx = -dy / far;
          var ny = dx / far;
          var a = w1 / 2;
          var b = w2 / 2;
          return (
            "M" + n(x1 + nx * a) + "," + n(y1 + ny * a) + "L" + n(x2 + nx * b) + "," + n(y2 + ny * b) +
            "L" + n(x2 - nx * b) + "," + n(y2 - ny * b) + "L" + n(x1 - nx * a) + "," + n(y1 - ny * a) + "Z" + (flat ? "" : spot(x1, y1, a) + spot(x2, y2, b))
          );
        };
        // One leg: where it is in its stride, and how much of a stride it is taking (0: standing on `rest`).
        // On the ground it is straight and swept back under the horse; in the air it comes forward folded.
        var limb = function (el, fore, stride, much, lift, rest) {
          var at = ((stride % 1) + 1) % 1;
          var STANCE = 0.36;
          var ahead = fore ? 46 : 18;
          var behind = fore ? -40 : -58;
          var upper, fold, open;
          if (at < STANCE) {
            upper = mix(ahead, behind, at / STANCE);
            fold = 0;
            open = at / STANCE;
          } else {
            var k = (at - STANCE) / (1 - STANCE);
            upper = mix(behind, ahead, easeIO(k));
            fold = Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.12)), 0.8);
            open = 1 - k;
          }
          upper = mix(rest, upper, much);
          fold *= much;
          open *= much;
          // Reared up, the forelegs are drawn in under the chest.
          if (fore) {
            upper += 52 * lift;
            fold = Math.min(1, fold + 0.85 * lift);
          }
          var lower = fore ? upper - 112 * fold : upper + 28 - 16 * open + 70 * fold;
          var x = fore ? 66 : -72;
          var y = fore ? -137 : -142;
          var kx = x + (fore ? 62 : 66) * Math.sin(upper * DEG);
          var ky = y + (fore ? 62 : 66) * Math.cos(upper * DEG);
          var fx = kx + (fore ? 54 : 62) * Math.sin(lower * DEG);
          var fy = ky + (fore ? 54 : 62) * Math.cos(lower * DEG);
          // The hoof points a little ahead of the cannon when the leg is off the ground.
          var toe = lower + (fore ? 1 : -1) * 22 * fold;
          el.setAttribute(
            "d",
            taper(x, y, kx, ky, fore ? 40 : 56, fore ? 21 : 23) + taper(kx, ky, fx, fy, fore ? 20 : 22, 14) + taper(fx, fy, fx + 18 * Math.sin(toe * DEG), fy + 18 * Math.cos(toe * DEG), 15, 24, true)
          );
        };
        var fitted = false;
        var done = false;
        return function (p, t) {
          if (done) return;
          // How far along the stretch from `from` to `to` the time is, 0 to 1.
          var u = function (from, to) {
            return Math.max(0, Math.min((t - from) / (to - from), 1));
          };
          // In at a gallop, slowing; up on the hind legs with the sword drawn back; the cut; then the
          // horse is gone and the rider stands as the mark.
          var much = 1 - u(1150, 1330);
          var beat = Math.min(t, 1330) / 430;
          var lift = easeIO(u(1300, 1560));
          var hit = Math.pow(u(1560, 1700), 2);
          var down = easeIO(u(2150, 2750));
          var home = overshoot(u(2150, 2700));
          var grown = 1 - down;
          var x = -300 + 490 * (1 - Math.pow(1 - u(0, 1330), 1.7));
          // How stretched out the horse is: 1 with the fore legs reaching and the hind legs behind, -1 gathered.
          var reach = Math.cos(2 * Math.PI * (beat - 0.4)) * much;
          var bob = -11 * much * (0.5 - 0.5 * reach);
          var pitch = -3.2 * reach * much;
          var rear = -21 * lift * (1 - hit) + 2.5 * hit * (1 - u(1700, 2000));
          var stands = "translate(" + n(x) + " " + n(400 + bob) + ") rotate(" + n(rear) + " -86 0) rotate(" + n(pitch) + " 0 -150)";
          horse.setAttribute("transform", stands);
          horse.setAttribute("opacity", n(1 - u(2150, 2420)));
          // The back stretches a little in the reach and bunches in the gather.
          trunk.setAttribute("transform", "scale(" + (1 + 0.022 * reach).toFixed(3) + " " + (1 - 0.016 * reach).toFixed(3) + ")");
          // Hind and fore pairs land almost together, the way a gallop goes.
          limb(legs[0], false, beat + 0.09, much, 0, -10);
          limb(legs[1], true, beat + 0.57, much, lift * (1 - hit) * 0.8, -7);
          limb(legs[2], false, beat, much, 0, -26);
          limb(legs[3], true, beat + 0.46, much, lift * (1 - hit), 5);
          // The neck goes out and down in the reach, arches back as the horse rears, and drops as it lands.
          var nod = much * (3 + 5 * reach) - 9 * lift * (1 - hit) + 22 * hit;
          neck.setAttribute("transform", "rotate(" + n(nod) + " 70 -165)");
          // Tail and mane stream out behind at the gallop, and fall when the horse stands.
          var flow = Math.max(much, 0.25 * lift * (1 - hit));
          var wave = 10 * much * Math.sin(2 * Math.PI * (beat * 2 + 0.1));
          var tx = mix(-128, -214, flow);
          var ty = mix(-58, -176, flow) + wave;
          var mx = (tx - 100) / 2 - mix(30, 4, flow);
          var my = (ty - 186) / 2 - mix(4, 30, flow);
          tail.setAttribute(
            "d",
            "M-92,-200Q" + n(mx - 4) + "," + n(my - 26 - wave * 0.4) + " " + n(tx) + "," + n(ty) + "Q" + n(tx + 20) + "," + n(ty + 22) + " " + n(tx + 34) + "," + n(ty + 44 - wave) +
              "Q" + n(mx + 22) + "," + n(my + 30) + " -100,-158Z"
          );
          // The mane: three locks along the crest, each thrown back by the wind, and the forelock.
          var blow = mix(8, 40, flow);
          var up = mix(4, -14, flow) + wave * 0.5;
          var locks = [
            [112, -292, 96, -272],
            [90, -270, 72, -244],
            [68, -240, 52, -208],
          ];
          var hair = "";
          for (var i = 0; i < locks.length; i++) {
            var l = locks[i];
            hair += "M" + l[0] + "," + l[1] + "Q" + n(l[0] - blow * 0.7) + "," + n(l[1] + up - 6) + " " + n(l[2] - blow - i * 5) + "," + n(l[3] + up) + "Q" + n(l[2] - 8) + "," + n(l[3] - 4) + " " + l[2] + "," + l[3] + "Z";
          }
          mane.setAttribute("d", hair);
          lock.setAttribute("d", "M118,-298Q" + n(134 - blow * 0.3) + "," + n(-316 + up * 0.4) + " " + n(126 - blow * 0.8) + "," + n(-300 + up) + "Q124,-292 132,-294Z");
          // One rein, from the bit back to the rider's hand; it follows the neck.
          var turn = nod * DEG;
          var bx = 70 + 106 * Math.cos(turn) + 41 * Math.sin(turn);
          var by = -165 + 106 * Math.sin(turn) - 41 * Math.cos(turn);
          rein.setAttribute("d", "M" + n(bx) + "," + n(by) + "Q" + n(bx / 2 + 16) + "," + n(by / 2 - 120) + " -16,-238");

          // The rider is the mark, small, in the saddle; when the horse is gone it comes down as the mark, full size.
          var size = mix(0.3, 0.4988, home);
          var ox = mix(-111, 70 - x, down);
          var oy = mix(-372, 96.2 - 400, down);
          rider.setAttribute("transform", stands + " translate(" + n(ox) + " " + n(oy) + ") scale(" + size.toFixed(4) + ")");
          // The sword is the dash, drawn thin while it is a blade. It turns about the hand that holds it:
          // carried slanting back behind the helmet, drawn further back as the horse rears, then swung
          // over and held out from the chest at the word, above the horse's lowered neck.
          var back = lift * (1 - hit);
          var turn = mix(-53.7 - 5 * back, 37.3, hit) * (1 - home);
          var sx = mix(175.7 - 10 * back, 462.7, hit) * (1 - home);
          var sy = mix(-112 + 7 * back, 99, hit) * (1 - home);
          sword.setAttribute(
            "transform",
            "translate(" + n(sx + 74) + " " + n(sy + 275) + ") rotate(" + n(turn - 51.3) + ") scale(" + mix(0.75, 1, down).toFixed(3) + " " + mix(0.34, 1, down).toFixed(3) + ") rotate(51.3) translate(-74 -275)"
          );
          // The slit of the rider's helmet, cut in from the front of the head.
          line(visor, 412 - 66 * grown, 316, 412, 316);
          visor.setAttribute("opacity", grown > 0.02 ? 1 : 0);

          // The cut is a line of light through the word; a beat later the top of the word slides off along it.
          var lit = u(1650, 1760);
          line(cut, 395, 351.7, 395 + 490 * lit, 351.7 + 29.4 * lit);
          cut.setAttribute("opacity", n(t < 1650 ? 0 : 1 - u(1900, 2200)));
          var slide = Math.pow(u(1880, 2420), 2);
          var fall = Math.pow(u(2080, 2460), 2);
          above.setAttribute("transform", "translate(" + n(90 * slide) + " " + n(5.4 * slide + 150 * fall) + ") rotate(" + n(7 * fall) + " 640 360)");
          above.setAttribute("opacity", n(1 - u(2200, 2440)));
          var sink = Math.pow(u(2040, 2420), 2);
          below.setAttribute("transform", "translate(0 " + n(46 * sink) + ")");
          below.setAttribute("opacity", n(1 - u(2140, 2400)));

          // The name stands where the word stood, sized to the room it has.
          var risen = u(2460, 2980);
          if (risen > 0 && !fitted) {
            fitted = true;
            var wide = name.getComputedTextLength();
            if (wide > 510) name.style.fontSize = n((86 * 510) / wide) + "px";
          }
          name.setAttribute("opacity", n(risen));
          name.setAttribute("transform", "translate(0 " + n(30 * Math.pow(1 - risen, 3)) + ")");
          if (t >= 3000) {
            done = true;
            root.classList.add("h17-ok");
          }
        };
      },
    },
    nap: {
      min: 1700,
      hold: 1700,
      out: 800,
      html: function (c) {
        if (c.logo) return DESIGNS.mark.html(c);
        return (
          '<div class="fkp-c"><div class="z18-w"><svg class="w16-s" viewBox="0 70 900 350" aria-hidden="true"><line class="w16-g" x1="30" y1="400" x2="870" y2="400"/>' +
          '<g class="w16-all"><path class="w16-a" data-a d="' + A + '"/><path class="w16-b" data-b/>' +
          '<path class="w16-f" transform="translate(325.4 96.2) scale(.4988)" d="' + B + '"/>' +
          '<g class="w16-e" data-e><ellipse rx="11"/><ellipse rx="11"/><circle r="3.4"/><circle r="3.4"/></g></g>' +
          '<text class="z18-z" data-z>z</text><text class="z18-z" data-z>z</text><text class="z18-z" data-z>Z</text>' +
          '<text class="w16-q" data-q>!</text></svg><p class="z18-k" data-k><span>Shh\u2026 still loading.</span></p></div></div>'
        );
      },
      run: function (root, c) {
        if (c.logo) return null;
        var body = q(root, "[data-b]");
        var dash = q(root, "[data-a]");
        var eyes = q(root, "[data-e]");
        var says = q(root, "[data-q]");
        var line = q(root, "[data-k]");
        var snores = root.querySelectorAll("[data-z]");
        var lids = eyes.querySelectorAll("ellipse");
        var glints = eyes.querySelectorAll("circle");
        var n = fix;
        var FLOOR = HALF.FLOOR;
        // Where it lies asleep, stretched out, with its dash dropped beside it.
        var BED = 676;
        var woke = -1;
        var owned = false;
        var done = false;
        return function (p, t) {
          if (done) return;
          if (woke < 0 && p > 0.9001) woke = t;
          var w = woke < 0 ? -1 : t - woke;
          var u = function (from, to) {
            return Math.max(0, Math.min((w - from) / (to - from), 1));
          };
          var pose;
          var open = 0.1;
          var look = 0;
          var ax = 282;
          var ay = FLOOR;
          var tip = 51.3;
          var seen = 1;
          if (w < 70) {
            // Asleep: the breath fills it and lets it down again.
            var breath = 0.5 - 0.5 * Math.cos((t / 1500) * 2 * Math.PI);
            pose = curl(BED, 0.04 + 0.04 * breath, 0);
            pose.fat = 80 + 6 * breath;
          } else {
            // Up with a start; a look down at the dash on the floor; the dash hops into its place; nothing happened.
            var jump = u(70, 430);
            pose = curl(BED + (HALF.HOME - BED) * easeIO(jump), 0.04 + 0.96 * overshoot(jump), 38 * Math.sin(Math.PI * jump));
            var hop = u(600, 1060);
            ax = 282 + (387.3 - 282) * easeIO(hop);
            ay = FLOOR + (202.4 - FLOOR) * easeIO(hop) - 60 * Math.sin(Math.PI * hop);
            tip = 51.3 * (1 - overshoot(hop));
            open = w < 620 ? 1.45 : w > 1130 && w < 1210 ? 0.1 : 1;
            look = -8 * easeIO(u(430, 540)) + 12 * easeIO(u(640, 1000));
            seen = 1 - u(1300, 1480);
            if (w >= 1060 && !owned) {
              owned = true;
              root.classList.add("z18-up");
              line.innerHTML = "<span>I wasn\u2019t sleeping.</span>";
            }
            if (w >= 1480) {
              done = true;
              root.classList.add("w16-ok");
            }
          }
          body.setAttribute("d", pose.d);
          body.setAttribute("stroke-width", n(pose.fat));
          dash.setAttribute("transform", "translate(" + n(ax) + " " + n(ay) + ") rotate(" + n(tip) + ") scale(.4988) translate(-124 -212.9)");
          eyesOn(pose, look, open, lids, glints);
          eyes.setAttribute("opacity", n(seen));
          // Three snores drift up from the head, one after another, each bigger than the last.
          for (var i = 0; i < 3; i++) {
            var far = (t / 1700 + i / 3) % 1;
            snores[i].setAttribute("x", n(pose.head[0] + 6 + 52 * far + 7 * Math.sin(far * 7)));
            snores[i].setAttribute("y", n(pose.head[1] - 52 - 96 * far));
            snores[i].setAttribute("font-size", n(22 + 30 * far));
            snores[i].setAttribute("opacity", w >= 0 ? 0 : n(0.9 * Math.sin(Math.PI * far)));
          }
          says.setAttribute("x", n(pose.head[0] - 6));
          says.setAttribute("y", n(pose.head[1] - 62));
          says.style.opacity = w >= 0 && w < 560 ? 1 : 0;
        };
      },
    },
  };
  var ORDER = ["mark", "pen", "bigger", "counter", "stuck", "excuses", "letters", "fill", "viewfinder", "slate", "corner", "fonts", "nudge", "grid", "lorem", "worm", "knight", "nap"];

  var styled = false;
  function style() {
    if (styled) return;
    styled = true;
    var sheet = document.createElement("style");
    sheet.id = "fkp-style";
    sheet.textContent = CSS;
    document.head.appendChild(sheet);
  }

  /** What a design writes with: the site's name and motto, its logo, and today's date. */
  function context(opts) {
    var today = new Date();
    var lines = String(opts.lines || "")
      .split("\n")
      .map(function (line) {
        return line.trim().slice(0, 60);
      })
      .filter(Boolean);
    return {
      name: String(opts.name || "").trim() || "Fares Karm",
      motto: String(opts.motto || "").trim(),
      logo: opts.logo || "",
      lines: lines.length ? lines : LINES,
      year: today.getFullYear(),
      date: today.toISOString().slice(0, 10),
    };
  }

  /**
   * Puts a design in `host` and starts it. It plays until `finish` is called and its story
   * has been told, then leaves; `gone` resolves when nothing of it is left.
   */
  function mount(host, id, opts) {
    opts = opts || {};
    style();
    var design = DESIGNS[id] || DESIGNS.mark;
    // With reduced motion set on the device the mark stands still, and leaves when the page is ready.
    var still = !opts.force && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var c = context(opts);
    var root = document.createElement("div");
    root.className = "fkp fkp-d-" + (DESIGNS[id] ? id : "mark") + (opts.box ? " fkp-box" : "") + (design.clear && !still ? " fkp-clear" : "");
    // The hero opens on the dark ground in either look, so every design is drawn on it.
    root.setAttribute("data-theme", "dark");
    root.setAttribute("role", "status");
    root.setAttribute("aria-label", "Loading");
    for (var name in opts.vars || {}) root.style.setProperty(name, opts.vars[name]);
    root.innerHTML = still ? '<div class="fkp-c"><div class="st-l">' + logo(c) + "</div></div>" : design.html(c);
    host.appendChild(root);

    var min = still ? 0 : design.min;
    var tick = !still && design.run ? design.run(root, c) : null;
    var started = performance.now();
    var asked = false;
    // 0: playing. 1: the wait is over and the count runs out. 2: leaving. 3: gone.
    var state = 0;
    var turned = 0;
    var frame = 0;
    var timer = 0;
    var gone;
    var left;
    var whenGone = new Promise(function (resolve) {
      gone = resolve;
    });
    var whenLeaving = new Promise(function (resolve) {
      left = resolve;
    });

    function end() {
      if (state === 3) return;
      state = 3;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      root.remove();
      left();
      gone();
    }
    function leave() {
      if (state >= 2) return;
      state = 2;
      cancelAnimationFrame(frame);
      root.classList.add("fkp-out");
      left();
      timer = setTimeout(end, still ? 500 : design.out);
    }
    function step(now) {
      if (state >= 2) return;
      var passed = now - started;
      var p = 0;
      if (state === 0) {
        // Quick at first, slower towards nine tenths: the last tenth waits for the page.
        p = 0.9 * (1 - Math.pow(1 - Math.min(passed / (min || 1), 1), 2.2));
        if (asked && passed >= min) {
          state = 1;
          turned = now;
        }
      }
      if (state === 1) {
        var k = Math.min((now - turned) / 320, 1);
        p = 0.9 + 0.1 * k;
        if (k >= 1 && !timer) timer = setTimeout(leave, still ? 0 : design.hold || 0);
      }
      root.style.setProperty("--p", p.toFixed(4));
      if (tick) tick(p, passed);
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);

    return {
      el: root,
      finish: function () {
        asked = true;
        return whenGone;
      },
      remove: end,
      leaving: whenLeaving,
      gone: whenGone,
    };
  }

  // --- The live page -----------------------------------------------------------------

  var live = null;
  var drawn = false;
  var api = (window.__fkp = {
    order: ORDER,
    mount: mount,
    /** How long a design plays before it can leave, in milliseconds. */
    time: function (id) {
      var design = DESIGNS[id] || DESIGNS.mark;
      return design.min + (design.hold || 0);
    },
    /** True while the live page is covered. */
    active: false,
    /** Called by the site once the page is drawn (main.tsx). */
    ready: function () {
      drawn = true;
      if (live) settle();
    },
    /** Resolves when the live page is uncovered: at once when no preloader played. */
    gone: function () {
      return live ? live.leaving : Promise.resolve();
    },
  });

  /** The page is drawn: leave once the hero's first photograph is in too. */
  function settle() {
    var first = document.querySelector('link[rel="preload"][as="image"]');
    new Promise(function (resolve) {
      setTimeout(resolve, 2500);
      if (!first) return resolve();
      var picture = new Image();
      picture.onload = picture.onerror = resolve;
      picture.src = first.href;
    }).then(function () {
      live.finish();
    });
  }

  function read(key) {
    try {
      return key ? JSON.parse(localStorage.getItem(key) || "null") : null;
    } catch {
      return null;
    }
  }

  /** The site's colours and fonts as they were last published, for the designs to wear. */
  function wear(theme) {
    var vars = {};
    if (!theme) return vars;
    var dark = theme.dark || {};
    ["bg", "surface", "fg", "muted", "line", "accent"].forEach(function (name) {
      if (typeof dark[name] === "string") vars["--" + name] = dark[name];
    });
    for (var colour in theme.brand || {}) if (typeof theme.brand[colour] === "string") vars["--brand-" + colour] = theme.brand[colour];
    var fonts = theme.fonts || {};
    if (fonts.display) vars["--display-font"] = fonts.display;
    if (fonts.body) vars["--body-font"] = fonts.body;
    if (fonts.mono) vars["--mono-font"] = fonts.mono;
    return vars;
  }

  /** Asks for a built-in font's file now, so the first letters are already in it. */
  function fetchFont(family) {
    var file = FONTS[String(family || "").replace(/"/g, "")];
    if (!file) return;
    var link = document.createElement("link");
    link.rel = "preload";
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "anonymous";
    link.href = file;
    document.head.appendChild(link);
  }

  var preview = /[?&]preview(=|&|$)/.test(location.search);

  function kept(store, key) {
    try {
      var picks = JSON.parse(store.getItem(key) || "{}");
      return picks && typeof picks === "object" ? picks : {};
    } catch {
      return {};
    }
  }

  function keep(store, key, picks) {
    try {
      store.setItem(key, JSON.stringify(picks));
    } catch {}
  }

  /**
   * "Random" (src/content/draw.ts, which this follows key for key): the design drawn for
   * this visitor. It holds while the tab is open; the next visit draws another, and not the
   * one before it. A preview draws afresh on every load. Null: it is not set to random.
   */
  function pickFor(page) {
    var set = page.random && page.random.preloader;
    if (!set || set.on !== true) return null;
    var out = Array.isArray(set.out) ? set.out : [];
    var pool = Object.keys(DESIGNS).filter(function (id) {
      return out.indexOf(id) < 0;
    });
    if (!pool.length) return null;
    try {
      var picks = kept(sessionStorage, "fk:picks");
      if (!preview && pool.indexOf(picks.preloader) >= 0) return picks.preloader;
      var lasting = preview ? sessionStorage : localStorage;
      var last = kept(lasting, "fk:last-picks");
      var from = pool.length > 1 ? pool.filter(function (id) { return id !== last.preloader; }) : pool;
      var pick = from[Math.floor(Math.random() * from.length)];
      if (!preview) {
        picks.preloader = pick;
        keep(sessionStorage, "fk:picks", picks);
      }
      last.preloader = pick;
      keep(lasting, "fk:last-picks", last);
      return pick;
    } catch {
      // No storage at all: this page draws for itself.
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  function start(page) {
    var set = (page && page.preloader) || {};
    if (live || set.on !== true) return;
    if (set.often === "once" && !preview) {
      try {
        if (sessionStorage.getItem("fk:preloaded")) return;
        sessionStorage.setItem("fk:preloaded", "1");
      } catch {}
    }
    var id = pickFor(page) || set.design;
    var design = DESIGNS[id] || DESIGNS.mark;
    var fonts = (page.theme && page.theme.fonts) || {};
    fetchFont(fonts.display || "Rubik Variable");
    if (design.mono) fetchFont(fonts.mono || "Geist Mono Variable");

    live = mount(document.body, id, {
      name: page.name,
      motto: page.footer && page.footer.motto,
      logo: page.logo && page.logo.src,
      lines: set.lines,
      vars: wear(page.theme),
    });
    api.active = true;
    document.documentElement.classList.add("fkp-lock");
    live.leaving.then(function () {
      api.active = false;
      document.documentElement.classList.remove("fkp-lock");
    });
    // Whatever happens to the site's script, the page is never left covered.
    setTimeout(live.finish, 9000);
    if (drawn) settle();
  }

  // The published content is asked for now, before the site's script has come, and
  // lib/live.ts takes this answer instead of asking again.
  if (DOC) {
    try {
      window.__fkAsk = fetch(DOC).then(function (response) {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("unreachable");
        return response.json().then(function (data) {
          return (data.fields && data.fields.json && data.fields.json.stringValue) || null;
        });
      });
      window.__fkAsk.catch(function () {});
    } catch {}
  }

  // Only the site's own page has a preloader: not the dashboard, and not the page shown at
  // an address the site does not have.
  if (!/^\/(index\.html)?$/.test(location.pathname)) return;
  // Nor a page the dashboard shows in a box beside a setting.
  if (/[?&]frame(=|&|$)/.test(location.search)) return;
  // A preview page shows the draft, so its preloader is the draft's.
  var saved = (preview && read("fk:draft")) || read("fk:published");
  if (saved && saved.page) return start(saved.page);
  // A first visit: nothing is kept, so the answer just asked for decides, if it comes in time.
  if (!window.__fkAsk) return;
  var patient = true;
  setTimeout(function () {
    patient = false;
  }, 1500);
  window.__fkAsk.then(
    function (json) {
      if (!patient || !json) return;
      try {
        start(JSON.parse(json).page);
      } catch {}
    },
    function () {},
  );
})();

# Builds traveler/index.html (PT) and traveler/en/index.html (EN). Run: python3 tools/build-traveler-landing.py
# The copy is in tools/traveler_landing_text.py; the layout reuses leader/index.html (CSS and animations) with a teal theme.
import re, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..") + "/"
leader = open(R + "leader/index.html").read()
style = re.search(r"<style>.*?</style>", leader, re.S).group(0)
anim = re.search(r'<div class="sticky">.*?</div>\n(<script>\n\(function \(\) \{.*?</script>)', leader, re.S).group(1)
anim = anim.replace('var targets = document.querySelectorAll(".pcard, .step, .week, .feat, .sshot, .vmock, .founder, .bacard, .price, .table, .turn, .who .col");',
                    'var targets = document.querySelectorAll(".pcard, .step, .week, .feat, .trip, .stamp, .bacard, .price, .table, .turn, .who .col, .cross");')

THEME = """
<style>
/* Speak Like a Traveler: teal and sunset on Leader's layout */
:root { --blue: #0D9488; --violet: #0EA5E9; --blue2: #5EEAD4; --night: #06231F; --night2: #0B3A33; --sun: #FFB547; --teal2: #5EEAD4; }
.top { background: rgba(6, 35, 31, .78); }
.hero { background: radial-gradient(900px 520px at 85% -10%, rgba(255, 181, 71, .32), transparent 60%), radial-gradient(1000px 640px at -10% 40%, rgba(20, 184, 166, .42), transparent 60%), var(--night); }
.hero h1 em { color: var(--sun); }
mark.mk { background-image: linear-gradient(90deg, rgba(20, 184, 166, .24), rgba(255, 181, 71, .3)); }
mark.mk.dark { background-image: linear-gradient(90deg, rgba(94, 234, 212, .4), rgba(255, 181, 71, .45)); }
.offer { background: radial-gradient(800px 400px at 50% 0%, rgba(20, 184, 166, .16), transparent 70%), var(--soft); }
.final { background: radial-gradient(900px 500px at 50% 120%, rgba(20, 184, 166, .45), transparent 60%), var(--night); }
.hero .eyebrow { color: var(--teal2); }
.hero .eyebrow b { background: var(--sun); box-shadow: 0 0 0 4px rgba(255, 181, 71, .25); }
.turn { background: linear-gradient(135deg, #E6FBF7, #FFF4E0); }
.float .ico { background: #E6FBF7; color: #0F766E; }
.step .shot { background: linear-gradient(180deg, #fff, #E6FBF7); }
.trips { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 36px; }
.trip { position: relative; border-radius: 22px; overflow: hidden; aspect-ratio: 3 / 4.4; color: #fff; box-shadow: 0 18px 40px -24px rgba(15,18,34,.5); }
.trip img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.trip::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 20%, rgba(4, 22, 20, .55) 50%, rgba(4, 22, 20, .92)); }
.trip div { position: absolute; left: 16px; right: 16px; bottom: 14px; z-index: 1; }
.trip b { display: block; font-family: var(--head); font-size: 18px; letter-spacing: -.02em; }
.trip span { display: block; font-size: 13px; opacity: .8; margin-top: 2px; }
.trip q { display: block; margin-top: 8px; font-size: 13px; font-weight: 600; color: var(--sun); quotes: "\\201C" "\\201D"; line-height: 1.35; }
.stamps { display: grid; gap: 12px; margin-top: 36px; }
.stamp { display: flex; gap: 16px; align-items: center; padding: 18px 20px; border-radius: 20px; background: #fff; box-shadow: 0 1px 2px rgba(15,18,34,.04), 0 14px 34px -22px rgba(15,18,34,.35); }
.stamp .seal { flex: none; width: 64px; height: 64px; border-radius: 50%; border: 2.5px dashed #0F766E; color: #0F766E; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-family: var(--head); font-weight: 800; font-size: 22px; line-height: 1; transform: rotate(-8deg); }
.stamp .seal small { font-size: 8.5px; letter-spacing: .08em; margin-bottom: 2px; }
.stamp.last .seal { border-color: #C77700; color: #C77700; }
.stamp b { display: block; font-family: var(--head); font-size: 17px; letter-spacing: -.01em; }
.stamp span { display: block; color: var(--muted); font-size: 14px; line-height: 1.45; margin-top: 3px; }
.stampsec { background: var(--soft); }
.stampsec h2 { font-size: clamp(30px, 6vw, 46px); line-height: 1.08; font-weight: 800; }
.trips-sec h2 { font-size: clamp(30px, 6vw, 46px); line-height: 1.08; font-weight: 800; }
.cross { margin-top: 0; border-radius: 22px; padding: 22px 24px; background: linear-gradient(135deg, #EEF2FF, #F3EEFF); display: flex; flex-wrap: wrap; gap: 14px 24px; align-items: center; justify-content: space-between; }
.cross b { font-family: var(--head); font-size: 18px; display: block; }
.cross span { color: var(--ink2); font-size: 14.5px; }
.cross a.btn { height: 48px; font-size: 15px; background: linear-gradient(135deg, #2F5BFF, #7A5CFF); color: #fff; box-shadow: 0 12px 30px -10px rgba(47, 91, 255, .6); }
@media (min-width: 720px) { .trips { grid-template-columns: repeat(4, 1fr); } .stamps { grid-template-columns: repeat(2, 1fr); } }
</style>"""

CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 12l5 5L20 7"/></svg>'
ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
PLANE = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>'
IC = {
 "ear": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8.5a6 6 0 1 1 12 0c0 3.5-3 4.5-3 7.5a3 3 0 0 1-6 0"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0"/></svg>',
 "point": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5a2 2 0 0 1 4 0v6M13 10V8a2 2 0 0 1 4 0v5a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 3 13.5V12a2 2 0 0 1 4 0v1"/></svg>',
 "desk": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
 "num": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/></svg>',
 "bag": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 20v1M15 20v1"/></svg>',
 "apps": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
 "trip": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.3-7-11a7 7 0 0 1 14 0c0 4.7-7 11-7 11z"/></svg>',
 "two": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
 "stamp": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/></svg>',
 "line": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h7"/></svg>',
 "lock": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
 "plane": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 22h20M6.4 17.5 3 12l2-1 4 2 4-6 2.5-1-2 7 5 .5c1 .1 1.5 1.5.5 2z"/></svg>',
 "mic": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0"/></svg>',
}

def page(t):
    E = t["lang"] == "en"
    P = "en-" if E else ""
    start = f'/?course=traveler&start&lang={t["lang"]}#/start'
    cards = "".join(f'<div class="pcard"><div class="q">{IC[i]}</div><div><b>{b}</b><p>{p}</p></div></div>' for i, b, p in t["pain"])
    steps = "".join(f'<div class="step"><div class="txt"><span class="n">{n}</span><b>{b}</b><p>{p}</p></div><div class="shot"><img src="/traveler/img/{P}{img}.jpg" alt="{alt}" loading="lazy"></div></div>' for n, (b, p, img, alt) in enumerate(t["steps"], 1))
    weeks = "".join(f'<div class="week"><span class="w">{w}</span><div><b>{b}</b><span>{s}</span></div></div>' for w, b, s in t["weeks"])
    feats = "".join(f'<div class="feat"><div class="ico">{IC[i]}</div><b>{b}</b><span>{s}</span></div>' for i, b, s in t["feats"])
    trips = "".join(f'<div class="trip"><img src="/img/home/tr-{k}.jpg" alt="" loading="lazy"><div><b>{b}</b><span>{s}</span><q>{q}</q></div></div>' for k, b, s, q in t["trips"])
    stamps = "".join(f'<div class="stamp{" last" if i == 3 else ""}"><div class="seal">{seal}</div><div><b>{b}</b><span>{s}</span></div></div>' for i, (seal, b, s) in enumerate(t["stamps"]))
    trows = "".join('<div class="trow">' + "".join(f'<div{c}>{x}</div>' for x, c in zip(r, ["", "", "", ' class="us"'])) + "</div>" for r in t["table"])
    incl = "".join(f"<li>{CHECK}{x}</li>" for x in t["incl"])
    yes = "".join(f"<li>{x}</li>" for x in t["yes"]); no = "".join(f"<li>{x}</li>" for x in t["no"])
    faq = "".join(f'<details{" open" if i == 0 else ""}><summary>{q}</summary><p>{a}</p></details>' for i, (q, a) in enumerate(t["faq"]))
    strip = "".join(f"<div><b>{b}</b><span>{s}</span></div>" for b, s in t["strip"])
    other = "/traveler/" if E else "/traveler/en/"
    sw = ('<a class="langsw" href="/traveler/" hreflang="pt" title="Português">PT<span class="sep">|</span><span class="cur">EN</span></a>' if E
          else '<a class="langsw" href="/traveler/en/" hreflang="en" title="English"><span class="cur">PT</span><span class="sep">|</span>EN</a>')
    return f"""<!doctype html>
<html lang="{"en" if E else "pt-BR"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t["title"]}</title>
<meta name="description" content="{t["desc"]}">
<meta name="theme-color" content="#06231F">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Speak Like a Traveler">
<meta property="og:title" content="{t["ogtitle"]}">
<meta property="og:description" content="{t["desc"]}">
<meta property="og:url" content="https://speak.sharp-answers.com/traveler/{"en/" if E else ""}">
<meta property="og:image" content="https://speak.sharp-answers.com/img/home/tr-vacation.jpg">
<meta property="og:locale" content="{"en_US" if E else "pt_BR"}">
<script>
// any button into the app counts as "has seen the landing page"; the app opens on this course
document.addEventListener("click", function (e) {{ var a = e.target.closest && e.target.closest('a[href^="/?"]'); if (a) try {{ localStorage.setItem("sll.landed", "1"); localStorage.setItem("sll.course", "traveler"); }} catch (x) {{}} }});
</script>
<link rel="canonical" href="https://speak.sharp-answers.com/traveler/{"en/" if E else ""}">
<link rel="alternate" hreflang="pt" href="https://speak.sharp-answers.com/traveler/">
<link rel="alternate" hreflang="en" href="https://speak.sharp-answers.com/traveler/en/">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
{style}{THEME}
</head>
<body>

<header class="top"><div class="wrap">
  <a class="logo" href="#"><i>{PLANE}</i>Speak Like a Traveler</a>
  {sw}
  <a class="btn primary" href="{start}">{t["topcta"]}</a>
</div></header>

<!-- 1. HERO -->
<section class="hero"><div class="wrap grid">
  <div>
    <span class="eyebrow"><b></b>{t["eyebrow"]}</span>
    <h1 data-words>{t["h1"]}</h1>
    <p class="lead">{t["lead"]}</p>
    <a class="btn primary" href="{start}">{t["cta"]}
      {ARROW}</a>
    <div class="micro">{"".join(f"<span>{CHECK}{m}</span>" for m in t["micro"])}</div>
  </div>
  <div class="stage">
    <div class="phone back"><img src="/traveler/img/{P}app-roleplay.jpg" alt="{t["alt_back"]}"></div>
    <div class="phone front"><img src="/traveler/img/{P}app-today.jpg" alt="{t["alt_front"]}"></div>
    <div class="float f1"><div class="ico">{IC["two"]}</div><div><b>{t["f1"][0]}</b><br><span class="chip">{t["f1"][1]}</span></div></div>
    <div class="float f2"><div class="ico">{IC["stamp"]}</div><div><b>{t["f2"][0]}</b><br><span style="color:var(--muted)">{t["f2"][1]}</span></div></div>
  </div>
</div></section>

<div class="strip"><div class="wrap">{strip}</div></div>

<!-- 2. PAIN -->
<section class="pain"><div class="wrap">
  <span class="eyebrow">{t["pain_eb"]}</span>
  <h2 style="margin-top:12px">{t["pain_h2"]}</h2>
  <div class="cards">{cards}</div>
  <div class="turn"><h3>{t["turn"]}</h3></div>
</div></section>

<!-- 3. HOW -->
<section class="how"><div class="wrap">
  <div class="center"><span class="eyebrow">{t["how_eb"]}</span>
    <h2 style="margin-top:12px">{t["how_h2"]}</h2>
    <p class="lead" style="max-width:36em;margin:16px auto 0">{t["how_lead"]}</p></div>
  <div class="steps">{steps}</div>
  <div class="ba">
    <div class="bacard before"><span class="lab">{t["ba"][0]}</span><q>{t["ba"][1]}</q></div>
    <div class="bacard after"><span class="lab">{t["ba"][2]}</span><q>{t["ba"][3]}</q></div>
  </div>
</div></section>

<!-- 4. WHAT -->
<section class="what"><div class="wrap">
  <span class="eyebrow">{t["what_eb"]}</span>
  <h2 style="margin-top:12px">{t["what_h2"]}</h2>
  <div class="weeks">{weeks}</div>
  <div class="feats">{feats}</div>
</div></section>

<!-- 5. TRIP TYPES -->
<section class="trips-sec" style="padding-top:0"><div class="wrap">
  <span class="eyebrow">{t["trips_eb"]}</span>
  <h2 style="margin-top:12px">{t["trips_h2"]}</h2>
  <p class="lead" style="max-width:36em;margin:14px 0 0">{t["trips_lead"]}</p>
  <div class="trips">{trips}</div>
</div></section>

<!-- 6. CHECKPOINTS -->
<section class="stampsec"><div class="wrap">
  <span class="eyebrow">{t["stamps_eb"]}</span>
  <h2 style="margin-top:12px">{t["stamps_h2"]}</h2>
  <p class="lead" style="max-width:36em;margin:14px 0 0">{t["stamps_lead"]}</p>
  <div class="stamps">{stamps}</div>
</div></section>

<!-- 7. COMPARE -->
<section class="compare"><div class="wrap">
  <span class="eyebrow">{t["cmp_eb"]}</span>
  <h2 style="margin-top:12px">{t["cmp_h2"]}</h2>
  <div class="table">
    <div class="trow head"><div></div>{"".join(f'<div{c}>{x}</div>' for x, c in zip(t["cmp_head"], ["", "", ' class="us"']))}</div>
    {trows}
  </div>
</div></section>

<!-- 8. OFFER -->
<section class="offer" id="{t["offer_id"]}"><div class="wrap">
  <div class="center"><span class="eyebrow">{t["offer_eb"]}</span>
    <h2 style="margin-top:12px">{t["offer_h2"]}</h2>
    <p class="lead" style="max-width:34em;margin:16px auto 0">{t["offer_lead"]}</p></div>
  <div class="price">
    <span class="badge"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>{t["badge"]}</span>
    <div class="amount"><b>{t["amount"]}</b><span>{t["amount_sub"]}</span></div>
    <ul class="incl">{incl}</ul>
    <a class="btn primary" href="{start}">{t["offer_cta"]}</a>
    <div class="guar"><div class="seal">15<small>{t["days_word"]}</small></div><p>{t["guar"]}</p></div>
  </div>
</div></section>

<!-- 9. WHO -->
<section class="who"><div class="wrap">
  <h2>{t["who_h2"]}</h2>
  <div class="cols">
    <div class="col yes"><b>{t["yes_h"]}</b><ul>{yes}</ul></div>
    <div class="col no"><b>{t["no_h"]}</b><ul>{no}</ul></div>
  </div>
</div></section>

<!-- 10. FAQ -->
<section class="faq" style="padding-top:20px"><div class="wrap">
  <h2 class="center">{t["faq_h2"]}</h2>
  <div class="qa">{faq}</div>
</div></section>

<section style="padding:0 0 64px"><div class="wrap">
  <div class="cross"><div><b>{t["cross"][0]}</b><span>{t["cross"][1]}</span></div><a class="btn" href="/leader/{"en/" if E else ""}">{t["cross"][2]}</a></div>
</div></section>

<!-- 11. FINAL CTA -->
<section class="final"><div class="wrap">
  <h2>{t["final_h2"]}</h2>
  <p class="lead">{t["final_lead"]}</p>
  <a class="btn primary" href="{start}">{t["cta"]}</a>
  <div class="micro">{"".join(f"<span>{CHECK}{m}</span>" for m in t["final_micro"])}</div>
</div></section>

<footer><div class="wrap">
  <span>© Sharp Answers · Europe</span>
  <span><a href="/?info#/terms">{t["terms"]}</a> · <a href="/?info#/privacy">{t["privacy"]}</a> · <a href="mailto:support@sharp-answers.com">support@sharp-answers.com</a></span>
</div></footer>

<div class="sticky"><span><b>{t["sticky"][0]}</b>{t["sticky"][1]}</span><a class="btn primary" href="{start}">{t["sticky"][2]}</a></div>
{anim}
</body>
</html>
"""

import json, sys
sys.path.insert(0, os.path.dirname(__file__))
from traveler_landing_text import PT, EN
os.makedirs(R + "traveler/en", exist_ok=True)
for t, path in [(PT, "traveler/index.html"), (EN, "traveler/en/index.html")]:
    html = page(t)
    assert "—" not in html, "long dash in " + path
    open(R + path, "w").write(html)
    print(path, len(html))

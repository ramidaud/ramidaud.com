"""Share pages: small static pages that give a story or section its own link preview, then forward to it.
Link previews can't read the #hash on the home page, so every shareable place gets one of these.
Run from the repo root after editing PAGES: python3 tools/og/make_share_pages.py
Framing the Cosmos parts 1 to 7 and work/5-ways have hand-made pages and are not touched here.
writing/ is the All writing page, made by tools/build-feeds.py. Run that script after this one: it adds the readable story text to these pages."""
import html, os
SITE='https://ramidaud.com/'
VER={'eclipse':'?v=2','cedarblock':'?v=2'}  # bump when a card image changes, so LinkedIn and iMessage refetch
PAGES=[ # path, target hash, title, description, preview card (assets/img/og/<slug>.jpg), alt text
 ('framing-the-cosmos/','#story-cosmos','Framing the Cosmos','Essays on how iconic space photographs shape what we believe, from someone who spent four years making them at NASA.','cosmos','The Heart Nebula, a ring of glowing red hydrogen gas among a field of stars.'),
 ('work/proof/','#story-proof','Case file: Proof','I tested AI on my own photo workflow, watched where it went wrong, and turned each mistake into a rule. Proof is the tool that came out of it, and the rules are the part I’d bring to any team.','proof','Proof drafting a caption for an observatory photo, with the draft marked for a person to review.'),
 ('work/ace/','#story-ace','Case file: ACE','ACE is a class prototype that turns a student’s scattered systems into one morning brief inside FlashLine, Kent State’s student portal.','ace','The ACE morning brief inside a student dashboard.'),
 ('work/cedarblock/','#story-cedarblock','Case file: CedarBlock','What if you could walk through a photograph? A 2022 photo shoot, turned into a walkable house with Codex.','cedarblock','The CedarBlock house pulled apart floor by floor in an exploded 3D model.'),
 ('work/eclipse-2017/','#story-eclipse','Eclipse Across America','Framing the Cosmos, Deep Field 01. Six cameras, one photographer, two and a half minutes of totality and no second take, retold through 6,545 frames.','eclipse','The diamond ring at the end of totality, Jefferson City, Missouri, Aug. 21, 2017. NASA Image of the Day.'),
 ('work/green-bank-2016/','#story-greenbank','Two Kinds of Dark','Framing the Cosmos, Deep Field 02. A road trip to photograph the closest full moon since 1948 beside the Green Bank Telescope, in the quietest valley in America.','green-bank','The full moon setting beside the Green Bank Telescope and a white barn at blue hour, West Virginia, Nov. 14, 2016.'),
 ('work/splat/','#story-splat','Gaussian splatting','A Gaussian splat: a 3D scene rebuilt from photographs, live in your browser.','splat','A ring of camera positions around a scene rebuilt in 3D from photographs.'),
 ('guides/prompt-to-publish/','#story-prompt-to-publish','Prompt to Publish','A field guide to AI for university communicators. What these tools are, how to direct them, how to verify them, and how to know when to put them down.','prompt-to-publish','Prompt to Publish, a field guide.'),
 ('guides/checking-ai-quotes/','#story-quote-kit','Checking AI-generated quotes','A 90-minute session for communications teams. Pairs generate a mock expert interview, hold it to the same standard as any quoted material, and leave with a written plan for verifying every claim.','quote-kit','Checking AI-generated quotes, a workshop kit.'),
 ('cv/','#story-record','The full record','Rami Daud’s full record, from NASA Glenn to Kent State.','record','A NASA Glenn photograph of an electric propulsion test.'),
 ('ai-in-practice/','#practice','AI in practice','I test AI tools on real work first, then set the checks that keep a person in charge and help colleagues adopt what holds up.','practice','A researcher wearing a VR headset in Kent State’s Immersive Touch Lab.'),
 ('work/','#work-projects','Work','Projects, photography, motion & XR and writing by Rami Daud.','work','A researcher using haptic gloves at a computer in a Kent State lab.'),
 ('work/photography/','#work-photography','Photography','Photo stories from NASA Glenn, Kent State, Kent State Works and the night sky.','photography','Students stand at the bottom of a huge white wind tunnel at NASA Glenn, looking toward the fan blades.'),
 ('work/motion/','#work-motion','Motion & XR','Films I shot and edited at NASA Glenn, 360 tours and a Gaussian splat.','motion','Inside the world’s largest vacuum chamber at NASA Glenn.'),
 ('about/','#about','About Rami Daud','I help communications teams adopt AI in ways that make their work stronger and keep people in charge of it.','about','From the rear seat of a NASA T-34C in flight.'),
 ('contact/','#contact','Contact','Write to me about AI adoption and training for communications teams, photography or science communication.','contact','The tool suggests. A person decides.'),
]
T='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="only light">
<title>{title} · Rami Daud</title>
<!-- Share page, made by tools/og/make_share_pages.py: gives {hash} its own link preview, then forwards there. -->
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Rami Daud">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE}assets/img/og/{img}.jpg{v}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{alt}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}assets/img/og/{img}.jpg{v}">
<meta http-equiv="refresh" content="0; url={up}{hash}">
<script>location.replace("{up}" + "{hash}");</script>
<link rel="icon" href="{up}favicon.ico" sizes="any">
</head>
<body>
<p><a href="{up}{hash}">{title} · Rami Daud</a></p>
</body>
</html>
'''
for path,hash_,title,desc,img,alt in PAGES:
    up='../'*path.count('/'); e=lambda s: html.escape(s,quote=True)
    os.makedirs(path,exist_ok=True)
    open(path+'index.html','w').write(T.format(title=e(title),desc=e(desc),alt=e(alt),img=img,v=VER.get(img,""),hash=hash_,up=up,url=SITE+path,SITE=SITE))
print('wrote',len(PAGES))

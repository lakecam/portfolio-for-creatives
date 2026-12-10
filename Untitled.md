
Look at the figma. (Portfolio Current). Look at the mobile view for Poba. I fixed these problems in figma:

- texture and pattern tiles were not showing their full height on mobile, cutting off content (compared to desktop)
- NEUTRAL mini heading on the 131920 tile had wrong type compared to its neighbors


Monty (in figma)

- Reflection: used the Canadian spelling 'organization' instead of 'organisation'
- same in Status Quo section


Spriig (in figma)

- Context h1: Boards commission it ... - i tweaked wording


Update these chages on the website

Agreed. These edits pass that test easily: a few words, one image swap and one size number. Anyone keeping their site in line with their own Figma file makes exactly these edits.

I’ve added that standard to my notes for this project. A pattern your site already uses passes if a person could plausibly have added it by hand, even if the original template doesn’t have it.

Nothing is left to do from this session. Everything is live on `main`.

is every synced between website and figma now?

Text compare done: Monty, Spriig and About match fully. Checking the few misses on Home, Lumat and Poba now.

Not quite. All the words match on Home, About, Monty, Poba and Spriig. Lumat has 6 wording differences, which I haven’t touched because Lumat is on hold.

I compared every visible text box in Figma (desktop and phone frames) against each site page:

| **Page** | **Text in sync?** |
| --- | --- |
| Home | Yes |
| About | Yes |
| Monty | Yes, 60 of 60 |
| Spriig | Yes, 74 of 74 |
| Poba | Yes. The 8 type-scale labels (“Bold 64” and so on) are drawn into a picture on the site, so I could only confirm them through its description text, which matches. |
| Lumat | No, 6 differences |

**Lumat: Figma says → site says**

1. “Experts in their craft, not in **charts**” → “not in **charting**”
2. “Three features **and their cost**” → “Three features **and what they cost**”
3. The note “Flourish was tested on a 10,000-row file and next month’s file, not the food bank report.” is missing from the site.
4. The “Messy file to finished chart” screens: the captions “I designed a table that highlights cells…” and “Each chart has its own canvas…” aren’t on the site.
5. The heading “Designing for different kinds of data” isn’t on the site.
6. The “Interface foundations” label isn’t on the site.

Some of Lumat’s other text (like “Unfit charts, no warning” and “Multi-year impact tracking needed”) is drawn into chart pictures on the site, so I counted it as present.

This check covered words only. It didn’t compare layout, spacing or images, apart from the Poba palette fixed earlier.

Should I sync Lumat’s wording to Figma? I’d leave its banner, design system grid and chart gallery untouched.

Yes, sync everything too. The live site is not like this; make it like this for Lumat.

Reflection specs read from Figma: white cards with a coloured shape on desktop, plain grey cards on phones. Next: the exact card text, then the shapes as SVGs.

A full Lumat sync covers more than the 6 word changes, since Figma also differs in two final-screen captions and a new Design system heading. I’m checking where the Flourish note and “Interface foundations” sit in Figma next.

Figma’s Lumat layout differs from the site in its final screens, and its design system has a single “Interface foundations” card. I’m now comparing the site’s current screenshots against Figma.

The Flourish note is already on the site, drawn into the table picture, so that one isn’t a real difference. Now comparing every remaining section visually, Figma against the site.

figma is authoritative btw

Understood: Figma wins wherever the two differ. Rendering the full Lumat site page at 1728px to set it beside each Figma section.

Section heights differ noticeably (for example final screens: 4339px on the site, 2872px in Figma). Building side-by-side comparisons of each section.

The headless capture caught the reveal animations mid-fade and skipped lazy images, so the site half isn’t reliable. Switching to the live preview pane section by section.

The preview pane renders too small to compare at 1728px. Loading a full-page screenshot tool instead.
---
name: Research Atlas
description: A printed atlas of a research field. The home page is the index of reviews; each review is a plate with a ranked list, notes quoted from the papers, and a map of the field.
colors:
  paper: "#f3f1ea"
  plate: "#fbfaf6"
  ink: "#1b2129"
  ink-soft: "#4f5864"
  rule: "rgb(27 33 41 / 0.16)"
  survey-red: "#a8361f"
  route-blue: "#234a8c"
  map-tints: ["#dfe7d5", "#f0e3c4", "#d8e4ed", "#e7dfeb", "#f1dbd1"]
typography:
  print: "Archivo, Helvetica Neue, Arial, sans-serif"
  label: "Archivo Narrow 600, uppercase, 0.12em tracking"
  serif: "Source Serif 4, Georgia, serif"
spacing:
  page: "1200px"
  pad: "48px"
  margin-column: "96px"
  gutter: "32px"
---

# Design System: Research Atlas

## North star: "The Field Atlas"

Research Atlas is a printed atlas of a research field. The home page is the
atlas's front matter: a request form for a new survey and an index of the
reviews already made. Each review is a plate. Its route line shows how far the
survey has gone (Discover, Rerank, Extract, Map), and its sections are the
ranked reading list, the notes quoted from each paper, the map itself inside a
neatline, and the sheet that measures ranking quality.

It is a working tool for reading and comparing papers, so it is dense and calm:
rows separated by rules, figures in tabular numerals, one primary action per
view. It rejects the default look of an AI tool: no dark gradient, no glow, no
mint accent, no rounded cards or pills, no glass navigation, no small uppercase
kicker stacked over every headline.

## Colors

One paper, one ink, two marking colours, and map tints that live only on the map.

- **Paper** (#f3f1ea) is the page. **Plate** (#fbfaf6) is the map's drawing
  surface and the text on the ink button. The page is light only.
- **Ink** (#1b2129) carries all headings and body text, the heavy rules, the
  route line and the ink button. **Ink soft** (#4f5864) carries labels,
  metadata, abstracts and notes.
- **Survey red** (#a8361f) marks rank and selection: rank numbers, review
  numbers, the open tab's rule and count, the selected paper on the map, open
  question numbers, the active or stopped stage, and errors.
- **Route blue** (#234a8c) marks what can be followed: links, fold labels,
  focus outlines and the ink button's hover.
- **Map tints** (moss, ochre, lake, heather, clay) fill theme regions on the
  map and their legend swatches. Each has an edge colour and a darker ink for
  its region label.

### Named rules

**The Two Marks Rule.** Red is rank and selection; blue is something to follow.
Do not swap them, and do not add a third marking colour.

**The Tints Only on the Map Rule.** The five map tints belong to the map plate,
its legend and the theme list's swatches. They are not badges, backgrounds or
status colours.

## Typography

- **Archivo** (print) for the interface: headings at 750 to 800 weight with
  tight tracking, body at 16px/1.6.
- **Archivo Narrow** 600, uppercase, 0.12em tracking, for printed labels: form
  labels under their fields, column heads, figure labels under their values,
  the legend, map labels.
- **Source Serif 4** for the literature: paper titles, abstracts and quoted
  evidence. Quotes are set in the italic.
- Numbers use tabular figures wherever they line up: ranks, counts, scores,
  dates, metrics.

### Named rules

**The Literature Rule.** Anything taken from a paper (its title, abstract or a
quoted line) is set in the serif. Everything Research Atlas writes or computes
is set in Archivo. A summary the model wrote is not the literature.

**The Form Label Rule.** An uppercase Narrow label sits under or beside the
thing it names, like a label printed on a form. It is never a kicker stacked
above a headline.

## Layout

A 1200px page with 48px side padding, between a running head (wordmark and two
links over a 1.5px ink rule) and a running foot. Lists use a 96px margin column
for the rank, then the main column, with a 32px gutter. Sections are separated
by a 1.5px ink rule; rows by 1px rules. Nothing is boxed except the map plate.

- **Library:** the request form (a long topic line, then a row of fields with
  their labels under them and the ink button), then the index of reviews as a
  table: number, topic, date saved, papers, ranker and status, with a legend.
- **Review plate:** back link, the topic as the page's one h1, the route line,
  then sticky section tabs. Each tab opens with an h2 and a figures row
  (Retrieved, Deduplicated and so on, value over label).
- **Map:** the plate (a neatline of a 1.5px outer rule and a hairline inner
  rule, graticule ticks on the inner edge) with the paper inspector beside it,
  then themes, relationships, open questions and tensions.

Below 1024px the topic label moves under its line, the map stacks above the
inspector and the index drops the papers and ranker columns. Below 680px the
margin column narrows to 32px, the route breaks into two rows, the index shows
number, topic and status, and the map drops its region labels (the legend under
it names every theme).

## Components

- **Ink button:** ink fill, plate text, 2px corners, 44px tall. One per view:
  Find papers or Build atlas, Extract evidence, Build landscape, Save
  evaluation. Hover turns it route blue.
- **Text button:** route blue, underlined, no padding.
- **Fields:** no boxes. A line to write on (1.5px ink-soft rule, ink rule for
  the topic) with the label under it. Selects carry a drawn chevron. Focus
  turns the line route blue.
- **Notices:** a printed note with a 3px rule down its left edge; red for
  errors. Never a filled box.
- **Status marks:** an open ring (papers only), a half-filled ring (notes
  taken), a solid dot (mapped), explained by the legend beside the index.
- **Route line:** four stations. Done stations are solid dots joined by a solid
  line; stations ahead are open rings on a dashed line; the active station is a
  red ring, a stopped one a red ring with a cross.
- **Relevance scale bar:** five segments, like a map's scale bar, filled in
  proportion to the paper's score against the top score, with the score beside
  it.
- **Notes fold:** each paper is a `details` row; its blue Evidence label has a
  drawn plus whose upright lifts away when the row opens.
- **Map:** each theme is a region drawn round its papers (the convex hull with
  a round 27px edge), tinted and multiplied into the plate so overlaps darken
  like printed ink. Papers are ink dots with their rank; similar work is joined
  by dashed hairlines. The selected paper's dot is red with a red ring. Region
  labels sit outside their region: above it, else below, else beside it.

## Depth and motion

Nothing on the page casts a shadow; the atlas is flat print. Motion is limited
to state changes: the fold mark (200ms), hover colours (150ms). Under
`prefers-reduced-motion` every transition is instant.

## Do and don't

- **Do** separate rows and sections with rules and spacing, not cards.
- **Do** set paper titles, abstracts and quotes in the serif, and nothing else.
- **Do** keep red for rank and selection and blue for links and focus.
- **Do** keep one ink button per view.
- **Don't** add a dark theme, gradients, glows or shadows.
- **Don't** use pills, badges or tinted boxes for status; use the status marks.
- **Don't** use the map tints outside the map, its legend and the theme list.
- **Don't** put an uppercase label above a headline.

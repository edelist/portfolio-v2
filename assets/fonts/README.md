# assets/fonts

Every font the page uses, served from here rather than a third party.

| files | font | licence |
| ----- | ---- | ------- |
| `space-grotesk-*.woff2` (latin, latin-ext, vietnamese) | Space Grotesk — body and headings | SIL Open Font License 1.1, `OFL-SpaceGrotesk.txt` |
| `jetbrains-mono-*.woff2` (latin, latin-ext, cyrillic, cyrillic-ext, greek, vietnamese) | JetBrains Mono — the mono chrome | SIL Open Font License 1.1, `OFL-JetBrainsMono.txt` |

**The two text faces are Google Fonts' own files**, with Google's own
`@font-face` rules copied into the `<style>` in `index.html`: one rule per
weight (Space Grotesk 400/500/700, JetBrains Mono 400/500) and per subset,
each with its `unicode-range`. Keep it that way. The files are variable fonts,
but a single rule spanning `400 700` would render the card titles
(`font-weight:600`) at 600 instead of the 700 face they resolve to today.

Self-hosting them removed two third-party connections and the stylesheet that
held up the page while it loaded from fonts.googleapis.com — and visitors'
addresses no longer go to Google, which German courts have held to need
consent under the GDPR (LG München I, 3 O 17493/20, 2022).

**Icons are not a font any more.** The eight icons (download, GitHub,
Instagram, LinkedIn, sun, moon, the two scroll hints) are Font Awesome 4.2's
outlines (SIL OFL 1.1) as inline SVG symbols at the top of `<body>` in
`index.html`, each used as `<svg class="fa fa-NAME"><use href="#fa-NAME"/></svg>`
and sized to the box the font gave its glyph. Adding one means adding its
`<symbol>` (the glyph's path from Font Awesome's SVG font, flipped with
`matrix(1 0 0 -1 0 1536)`, in a `0 0 ADVANCE 1792` viewBox) and a width rule.

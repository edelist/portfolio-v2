# assets/fonts

Every font the page uses, served from here rather than a third party.

| files | font | licence |
| ----- | ---- | ------- |
| `space-grotesk-*.woff2` (latin, latin-ext, vietnamese) | Space Grotesk — body and headings | SIL Open Font License 1.1, `OFL-SpaceGrotesk.txt` |
| `jetbrains-mono-*.woff2` (latin, latin-ext, cyrillic, cyrillic-ext, greek, vietnamese) | JetBrains Mono — the mono chrome | SIL Open Font License 1.1, `OFL-JetBrainsMono.txt` |
| `fontawesome-webfont.woff` | Font Awesome 4.2 — the eight icons | SIL Open Font License 1.1 (font) |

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

**Font Awesome**: only the font file is kept, in the format every current
browser uses (WOFF), and only the rules for the eight icons in use are in
`index.html` (`.fa` plus `.fa-download`, `-github`, `-instagram`,
`-linkedin`, `-sun-o`, `-moon-o`, `-arrows-h`, `-angle-double-down`).
Adding an icon means adding its `.fa-NAME:before{content:"\fXXX"}` rule from
Font Awesome 4.2's stylesheet.

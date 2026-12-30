# Design

The website uses the Cobalt theme from the Hallmark design skill, adapted to a catalog.

- Take every color, font, size and duration from `web/src/lib/styles/tokens.css`. Add a token there instead of writing a literal value elsewhere.
- Define colors for both modes with `light-dark()`. The site follows the system until the reader picks a mode.
- Code panels are dark in both modes. Style what is on them with the `graphite` tokens, because setting `color-scheme` on a panel does not change tokens defined with `light-dark()` after the build.
- Keep the Hallmark comments at the top of `web/src/lib/styles/app.css`. The design linter reads them.
- Pages must fit a phone and pass the accessibility checks in light and dark mode. `make web-e2e` tests both.
- The logo is an original "S" mark. Do not replace it with an altered Python logo, which the Python Software Foundation's trademark rules do not allow.

# Senior paper source

`paper.html` is the source for `downloads/Rami-Daud_Framing-the-Cosmos-Senior-Paper.pdf` (US Letter, 9 pages). It uses the same print design as the résumé and takes its fonts from `tools/resume/fonts/`.

The text is in the `B` array near the top of the script in `paper.html`. The script lays it out into pages, floats each figure to the next page when it does not fit, and numbers the pages.

Rebuild after editing, with the same Python setup as the résumé:

```
~/.venvs/resume/bin/python tools/resume/build-pdf.py "$PWD/tools/paper/paper.html" "$PWD/downloads/Rami-Daud_Framing-the-Cosmos-Senior-Paper.pdf"
```

The same text is on the site as the `tpl-paper` story in `index.html`. Change both together. Wording changes need Rami's approval.

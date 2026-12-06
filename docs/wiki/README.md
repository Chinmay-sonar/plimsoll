# Wiki source

These are the GitHub wiki pages, kept in the repository so they are versioned,
reviewable in a pull request, and diffable — which a wiki edited in the browser is
not.

**Structure.** One spine, several leaves. There is a single source of truth (the
paper) and the other artefacts are separate pages with different lifetimes and
different standards of evidence, rather than one document that rots as a whole. Each
leaf page closes by naming the **load-bearing assumptions** it rests on, extracted
from what the project already asserts rather than invented to look thorough.

That shape is deliberate: a document that names its assumptions can be argued with;
one that hides them cannot be checked.

## Publishing

GitHub wikis are a separate git repository and have no API, so the first page must be
created once in the web UI before it exists:

1. Open <https://github.com/brettleehari/tokencalci/wiki> → **Create the first page**
   → save anything.
2. Then push these:

```bash
git clone https://github.com/brettleehari/tokencalci.wiki.git /tmp/tcwiki
cp docs/wiki/*.md /tmp/tcwiki/
rm -f /tmp/tcwiki/README.md          # this file is not a wiki page
cd /tmp/tcwiki && git add -A && git commit -m "Wiki from docs/wiki" && git push
```

Edit here, not in the browser — otherwise the two copies diverge and the wiki wins
silently.

## Pages

| File | Wiki page |
|---|---|
| `Home.md` | landing page, and the map |
| `The-Assumption-Register.md` | **the one to read first** |
| `The-Argument.md` | the paper, and how it is allowed to change |
| `The-Dataset.md` | price history and the observation log |
| `The-Measurement-Programme.md` | what the GPU runs cost and found |
| `The-Pipeline.md` | what runs when, and why paid work never does |

Still to write: `The-Calculator.md` and `Governance.md`. Both are good contributions —
follow the shape of the existing pages, and extract the assumptions rather than
inventing them.

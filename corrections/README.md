# Corrections

`corrections.json` is the public list of what was wrong on a species page and what was done about it, shown at
/about/corrections. The editor adds an entry by hand once a problem a reader reported (the desk's Problems) or one found
otherwise has been checked against its source, newest first:

```json
{ "day": "2026-12-02", "page": "copiapoa-cinerea", "what": "The range included Peru.", "whose": "source", "source": "GBIF", "done": "reported" }
{ "day": "2026-12-03", "page": null, "what": "Rain in inches was rounded twice.", "whose": "site", "done": "fixed", "round": 146 }
{ "day": "2026-12-04", "page": "welwitschia-mirabilis", "what": "A photograph's subject was disputed.", "whose": "source", "source": "iNaturalist", "done": "left", "reason": "The observation's identification is research grade." }
```

`whose` is `source` (with `source` naming it) or `site`; `done` is `reported` (to the source), `fixed` (with the `round`)
or `left` (with the `reason`). The unit tests refuse an entry that does not hold.

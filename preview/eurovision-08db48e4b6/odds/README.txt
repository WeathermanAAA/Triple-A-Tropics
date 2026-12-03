Eurovisionworld archived winner odds, retrieved 2026-12-03.
Sources are linked per year in SOURCES.json and in the contest editor.

The simulator uses the median of the decimal prices displayed for each
finalist in the closed winner market, rounded to two decimals. It excludes empty cells, prices of 1
(which cannot be valid decimal offers), and rounded winning percentages.
The individual listed prices are retained in SOURCES.json for audit.
These are the archived tables as displayed, not a claim of a common
pre-show timestamp. The site verifies different bookmakers at different
times, sometimes on the following calendar day.

A country absent from that year's finalist table receives the median
finalist price, explicitly labelled neutral/unlisted. No historic quote is
invented for it. The simulator does not copy the final results, contestants'
songs, or historical jury/public votes when these presets are selected.

Archived final markets:2015–2019 and2021–2025. No2020 final took place.
Themes and odds are independent. These prices are simulation inputs, not
calibrated win probabilities or betting recommendations.

Separate stage markets: jury and televote winner tables are included for
2019 and 2021–2025, with independent source URLs and raw quotes. The archive
index does not list these Eurovision markets for2015–2018. An absent stage
quote stays absent; the UI labels its effective fallback “From overall”.

The simulator blends each specified stage's log-price signal95/5 with its
overall signal. Seeded song shocks, ballot variation and jury/public taste
remain active. This is a simulation model, not a claim that repeated wins
exactly reproduce market probabilities. Changing one stage's odds cannot
alter the other stage's ballots at a fixed seed. Overall inputs affect both.
Source table order is never used as the opening running order: year lineups
are shuffled from canonical country IDs on a separate deterministic stream.

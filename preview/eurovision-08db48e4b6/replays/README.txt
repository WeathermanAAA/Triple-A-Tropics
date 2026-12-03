OFFICIAL RESULT REPLAY / ALTERNATE FINALISTS

Factual results: EurovisionAPI/dataset, pinned revision
  e56411125d4b91dc61f08dfb8d3c8a9fc91a6ad5
  https://github.com/EurovisionAPI/dataset/tree/e56411125d4b91dc61f08dfb8d3c8a9fc91a6ad5
Imports only contest metadata, contestant metadata and final voting records;
no lyrics or source application code. Individual year URLs are retained in
replay-archive.js. Each finalist total and every 58-point ballot is checked.
2016 ballots additionally match the simulator's pre-existing original data.

Jury presentation order: the Spokespersons section of each year's English
Wikipedia Eurovision Song Contest article, retrieved 2026-12-03. Retained
as a source URL per year; country names resolve against the existing catalog.
Starting finalist order is the actual performance order, not final ranking.

Supported years: 2015-2019 and 2021-2025. There was no 2020 contest.
2015 uses combined national awards and has no separate public stage.
2016-2018 present public points from lowest public score to highest.
2019 onward present public points from lowest jury standing to highest.
The 2023-2025 Rest of the World public ballot is included; it is never a jury.

2019 CAVEAT: this archive uses the corrected EBU result of 22 May 2019,
not the erroneous live tally. The public presentation consequently uses
corrected jury standings. The setup labels this explicitly.
https://www.ebu.ch/news/2019/05/ebu-issues-statement-on-eurovision-song-contest-grand-final-jury-result

OMISSIONS
The omitted finalist's delegation still casts its recorded ballot. Other
finalists retain every original award. A freed award is assigned whole to
an eligible finalist with no award from that voter, excluding self-voting.
The weighted draw uses that year's existing archived odds: 95% matching
stage and 5% overall log weight; combined 2015 uses overall. Missing separate
stage prices inherit overall prices and the setup says so. Minimum 11
remaining finalists preserves ten unique recipients for every delegation.
All ballot budgets, including the Rest of the World, are conserved.

The seed, year, voter, omitted country and recipient determine each draw.
Reroll changes only redistributed awards. Updated public reveal order follows
the selected year's rule. Alternate winners are explicitly labelled.
These are weighted what-if draws, not estimates of how the real juries would
have voted without the omitted entries; exact win probabilities are not claimed.

ODDS PROVENANCE
See ../odds/README.txt and ../odds/SOURCES.json for the independently sourced
Eurovisionworld quotes, stage availability and archive timestamp limitations.

REPRODUCING THE IMPORT
From the source repository, with Python 3, Node 22+ and curl available:
  python3 tools/download-replay-sources.py /tmp/esc-replay-sources
  python3 tools/build-replay-archive.py /tmp/esc-replay-sources
  npm test
The import validates every ballot, self-vote exclusion and published total.
Wikipedia page markup/order is not pinned; inspect changes before regenerating.

Graphics themes are independent of the selected results. The simulator is
unofficial; broadcast artwork credits remain in ../backgrounds/CREDITS.txt.

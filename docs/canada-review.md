# Canadian Observatory design and data review

16 December 2026 · Review of the public site and its scheduled releases

## What readers needed to do

| Earlier experience | Change | How to check it |
| --- | --- | --- |
| The first view explained the site twice before showing evidence. | Lead with a question, a reporting period, a short finding and a chart. Keep the existing four-step tour and direct links. | Change from grocery prices to drought. The unit, source, geography and dates should all change. |
| The indicators mixed long explanations with measurements and judgements. | Search by topic or keyword, then open one dated chart. Expand the research interpretation when needed. | Search for diesel and inspect the cities behind the average. The review filter can refer to an individual series. |
| A release time and successful fetch could suggest all figures covered the same period. | Show collection dates alongside observation dates. Assess the seven tables in CA-08 separately. Keep older data visible with warnings. | Check the annual survey and the monthly CPI in the source register. |
| A national figure could hide local differences. | Add side-by-side local observations, a national reference when available, historical comparisons and downloadable records. | Change place, copy the URL, reload the selection and compare it with the CSV. |
| Scenario language could imply that a disruption had been confirmed. | Label a match as conditional and describe the missing evidence. Retain the original simulations and their regression tests. | Compare the dated readings with the judgement behind the rule before trying a what-if test. |

## How to interpret the comparisons

The [registry](../pipeline/sources.yml) contains 21 feeds. This count includes several tables from the same publisher. The four comparison feeds provide 71 selectable series at launch. The 22 existing monitoring groups retain their original scope. An extra series receives no automatic screening weight.

- **Retail prices** use Statistics Canada table 18-10-0245. The monthly product and unit must agree. The composition of sales, brands and outlets can vary. Use the grocery CPI to discuss inflation. Province and city coverage differs by product and month. Whitehorse and Yellowknife are city observations. Missing places have no published value for that selection.
- **Farm prices** use table 32-10-0098. Each region has its own 2007 base and commodity mix. The index measures change relative to that base. It cannot establish absolute prices, costs or profits.
- **Field crops** use table 32-10-0359. Production, harvested area and reported average yield are distinct measures. The connector keeps metric units, applies the publisher’s scale factor and excludes future reference years. The current year can contain preliminary estimates. For age checks the end of a crop year is capped at the day of collection.
- **Grain destinations** use the Canadian Grain Commission’s monthly export file on Canada.ca. Group by calendar month, grain and destination across grades and reporting facilities. Retain adjustments and unnamed destinations, then convert thousands of tonnes to tonnes. A destination share divides its signed net weight by the sum of that grain’s reported net weight for the month. Wheat and amber durum remain separate. The reporting coverage differs from customs totals and from the weekly terminal series.

## Reproducibility and limits

The pipeline runs on a four-times-daily UTC schedule. Each comparison feed becomes eligible again 24 hours after a successful fetch. Publication dates remain under the publisher’s control. The release manifest records checksums, file sizes and the build revision. Each comparison CSV records the release ID, reference period, collection time, original units after conversion and source link. The data branch retains release history.

The acquisition checks reject missing required fields and unrecognized units, duplicate observations, invalid values and regressions in the latest period. Failed downloads retain the previous extract when available. A retained observation is flagged. Review windows are editorial thresholds, measured in days. They are not statistical confidence intervals.

The history in an individual chart uses the newest downloaded vintage of a table, which may incorporate revisions. Archived briefs record what the site showed at the time. Neither view demonstrates that a screening rule predicted an event. Historical evaluation would require independent outcomes, a decision horizon and only the records available by each decision date.

## Repeating the checks

The pull request workflow builds a temporary copy from the public data branch, refreshes the four comparisons and runs the release contract and model tests. It serves the built site at its GitHub Pages base path. The browser checks exercise selection, history, keyboard access, table downloads, links and layout at 320, 390, 768 and 1366 pixels. Automated accessibility checks cover the overview and retail comparison. Manual testing with assistive technologies is still valuable.

The application is a research prototype. It provides no official warnings or automated decisions.

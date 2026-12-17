# Decisions, historical warnings and evidence on earlier assistance

## Reading the three exercises

The [decision exercise](https://bdzion.github.io/canada-food-system-observatory/#/timelines/game) asks when to commit resources. Each threat has a separate timeline. The model assumes the selected threats occur. The reader may act at the watch, readiness or action stage, select a day or withhold a response. The what-if pages carry their slider values to the exercise. The annual calculator passes the list of threats, the extra delay, the loss adjustment and the joint-plan setting. Decisions stay in the browser and reset when the page reloads or the scenario changes.

For each threat, the model computes losses and response spending for the chosen day plus any shared delay. An additional threat adds the selected percentage to losses and the selected number of days to response time. A joint plan removes the additional delay. Standing costs of preparing such a plan are unknown. The totals may count some losses twice. The curves vary one planned date while keeping the rest of the scenario fixed. The last half-benefit date compares net costs with no response, relative to the largest saving in the range tested. This date depends on the scenario's assumed development.

The [worked phosphate example](https://bdzion.github.io/canada-food-system-observatory/#/timelines/game?case=phosphate&test=1&short=50&eff=70&a=20) follows the [original guide](https://bdzion.github.io/canada-food-stress-test/guide.html). The [rail exercise](https://bdzion.github.io/canada-food-system-observatory/#/timelines/game?case=rail-detail) uses the separate freight and storage model. It records stocks after intake and before dispatch. Priority deliveries are included in shipments. The three resolution paths are alternatives with no probabilities assigned. Both models come from the [pinned Stress Test](https://github.com/bdzion/canada-food-stress-test/tree/fc61dae607cccc09ddf8e95eca68fd4dc080951c). The scenario equations are unchanged.

## Testing past warnings

The release pipeline regenerates `validation.json` from the same source extracts as the dashboard. Read the [interactive results](https://bdzion.github.io/canada-food-system-observatory/#/timelines/validation) alongside that release's source status. The CSV includes the release identifier, series, matched dates, comparator, magnitude and direction, chosen rule and outcome. Checking one direction of one series is narrower than checking every series in an indicator or the full multi-stage chain.

| Warning line | Later Canadian outcome | Outcome cutoff choices |
| --- | --- | --- |
| World Bank Pink Sheet food index, high | Three months later, grocery CPI relative to the same month one year earlier, Statistics Canada 18-10-0004-01 | At least 3%, 5% or 7% higher |
| World Bank Pink Sheet fertilizer index, high, first month of each quarter | Following quarter, fertilizer component of the Farm Input Price Index relative to the same quarter one year earlier, Statistics Canada 18-10-0258-01 | At least 5%, 10% or 20% higher |
| Tonnes of wheat, other grains and canola loaded by rail, low, Statistics Canada 23-10-0216-01 | Four months later, Canadian Grain Commission monthly net shipments of wheat, amber durum, canola and barley relative to the prior five same-month median | At least 10%, 20% or 30% lower |

The reference periods allow time for a price change to pass through or rail data to arrive. The horizons and cutoffs are research choices. They have no official status. Rail and export series cover overlapping markets and may move together for reasons such as harvest size. The comparisons do not identify a strike, a specific cause or a financial loss.

1. Rebuild each signal using only its own observations through the date being tested. Use the shared screening code. Require five same-month readings for level and sufficient growth history to calculate pace.
2. Compare the adverse direction with the earlier range and the weighted seasonal growth score. The default requires both checks. Alternative scores change only the browser replay. The high band in the live dashboard stays unchanged.
3. Join the later observation and its reference. Leave unmatched and unfinished periods out of both positive and negative counts. All four grain series must be present. The later outcome never enters the warning calculation.
4. Sensitivity divides hits by all periods reaching the outcome. Precision divides hits by warnings. The false positive rate divides false alarms by periods without the outcome. Zero denominators display a dash. The prior-year benchmark uses the same subset with a known earlier outcome. Episode starts require the immediately preceding calendar period to be observed below the cutoff.
5. Use the full window or inspect dates on either side of January 2023. Changing settings after seeing the results is exploratory. A repeated run is not a new independent sample. Multi-period episodes and small denominators limit generalization.

This is a retrospective comparison with revised series. Real publication and revision dates differ from reference dates. To assess operational lead time, archive release vintages, freeze a rule before the next evaluation period and record the time from first available warning to the last feasible action. Assess the full sequence separately against independently documented disruptions. The live escalation rules and the seven simulation triggers remain assumptions.

## Empirical evidence

The [evidence page](https://bdzion.github.io/canada-food-system-observatory/#/timelines/evidence) separates delivery, reported recovery and estimated differences under random assignment. Study estimates are curated and require a source review to update.

- [AAFC, Evaluation of AgriRecovery](https://agriculture.canada.ca/en/department/transparency/audits-evaluations/evaluation-agrirecovery), sections on timeliness and recovery. Use separate denominators for active and completed initiatives. There is no equivalent untreated or later-treated group for a causal comparison.
- [Christian et al. (2025), Table A11](https://bfi.uchicago.edu/wp-content/uploads/2025/11/BFI_WP_2025-140.pdf), columns 1, 4 and 7. Multiply the coefficients and standard errors for acceptable food consumption by 100. Retain each country's estimates and the published inverse-variance combination.
- [Pople et al. (2025), Table 2](https://hdl.handle.net/10986/43301), columns 1 through 4. Compare early short transfers with the traditional schedule in Food Consumption Score points.

The figures use approximate pointwise 95% intervals from the published coefficients and rounded standard errors. None of the estimates is a Canadian benefit-cost ratio. The studies do not set the amount saved by a simulated decision.

## Regression checks

The Python suite checks chronological isolation, future outcomes, missing comparators, directional thresholds and grain coverage. The TypeScript suite compares each scenario with the annual calculator under both plan settings, checks the original phosphate example and exercises classification denominators and episode starts. The evidence workflow builds against a copy of the public release and tests the pages, keyboard access and CSV downloads on a range of screen widths.

## Further checks on timing

The first-crossing table lists only transitions from an observed non-event to an event in the next month or quarter. Open a date to inspect its earlier reading. A row without a known previous period cannot confirm a new episode. Separate notes on all seven scenarios identify proxies, missing records and the scope of the tests.

The conditional cost example treats each period as a separate decision. One period reaching the cutoff has 100 units of preventable loss. At action cost C the warning strategy costs C times all warnings plus 100 times all missed periods. Acting every period costs C times the number of matched periods. Never acting costs 100 times the number reaching the cutoff. Against never acting the break-even cost is 100 times precision, undefined without warnings. The selected costs are hypotheses, with no discounting, persistence or carry-over. This exercise estimates no actual dollar return.

[Manitoba Agriculture](https://www.gov.mb.ca/agriculture/markets-and-statistics/economic-analysis/pubs/effects-of-the-2021-drought-on-livestock-production-in-manitoba.pdf) provides the 2016–2022 inventory in Table 1, 2020–2021 hay production change and AgriRecovery application count. The drought predates this site's regional series. These outcomes cannot identify losses avoided.

[Gros et al. (2022), Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC9290448/) (doi:10.1111/disa.12467) compares earlier and later help among assisted herders. The three matching specifications use self-reported dates, and the earlier group in the mortality comparison has 42 households. The site converts coefficients and standard errors to percentage points. Horse mortality and offspring survival have opposite desirable directions. The intervals are approximate and the study does not identify a Canadian treatment effect.

## Reading the decision results

The decision results assume each selected threat arrives. The break-even note on page 4.3 asks what happens when a warning comes to nothing. It treats all response spending committed before the "Act now" date as lost in that case, and waiting as costless because "Act now" is never reached. Acting early is then cheaper on average only when the chance that the threat arrives, once warned, exceeds committed spending divided by committed spending plus the saving. This share is the counterpart of precision on page 4.4. Recoverable spending lowers the break-even.

Model costs are rounded on these pages ($4.2M, $728M, $1.6B) because the inputs are assumptions.

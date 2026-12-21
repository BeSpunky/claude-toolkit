## Noise floors

- **Judge:** 28 mocks were shown twice. The two scores were identical 22 times and within one point 28 times; mean |difference| 0.21, mean drift 0.07. One score's own spread: ±0.33.
- **Run:** the same cell on the same task, three attempts, has a pooled spread of ±0.61. That includes the judge's own noise; the model's attempt-to-attempt spread alone is about ±0.51.

## Cells (task-centred score; 90% interval by bootstrap)

| Cell | Mean | Centred | 90% | P(≥ best) | ≥4 | 5 | ≤2 | Output tok | Fresh tok | Min | Retries |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fable-medium | 3.1 | -0.23 | -0.47 … -0.04 | 0 | 6/21 | 1 | 4 | 32,618 | 116,367 | 5.63 | 0 |
| fable-high | 3.76 | 0.44 | 0.25 … 0.61 | 0.08 | 14/21 | 2 | 0 | 119,872 | 376,264 | 21.31 | 1 |
| fable-xhigh | 3.81 | 0.49 | 0.32 … 0.68 | 0.13 | 15/21 | 2 | 0 | 249,899 | 630,442 | 45.96 | 0 |
| fable-max | 3.81 | 0.49 | 0.25 … 0.75 | 0.16 | 14/21 | 4 | 1 | 459,899 | 1,093,639 | 86.28 | 3 |
| opus-medium | 3.83 | 0.51 | 0.28 … 0.75 | 0.17 | 14/21 | 4 | 1 | 52,691 | 222,082 | 8.05 | 0 |
| opus-high | 3.67 | 0.34 | 0.03 … 0.64 | 0.06 | 10/21 | 5 | 1 | 102,542 | 343,663 | 15.87 | 0 |
| opus-xhigh | 3.9 | 0.58 | 0.39 … 0.75 | 0.28 | 15/21 | 4 | 0 | 234,430 | 608,767 | 36.84 | 0 |
| **opus-max** | 4.05 | 0.72 | 0.46 … 0.96 | 1 | 14/21 | 8 | 0 | 382,376 | 854,139 | 64.64 | 1 |
| sonnet-medium | 2.9 | -0.42 | -0.61 … -0.18 | 0 | 5/21 | 1 | 7 | 37,476 | 181,062 | 4.73 | 0 |
| sonnet-high | 3.19 | -0.13 | -0.32 … 0.03 | 0 | 7/21 | 3 | 6 | 83,720 | 305,428 | 10.5 | 0 |
| sonnet-xhigh | 3.69 | 0.37 | 0.07 … 0.64 | 0.06 | 13/21 | 4 | 2 | 229,734 | 599,848 | 29.48 | 0 |
| haiku-medium | 2.33 | -0.99 | -1.25 … -0.75 | 0 | 3/21 | 0 | 12 | 39,663 | 152,565 | 2.94 | 0 |
| haiku-high | 2.31 | -1.01 | -1.14 … -0.86 | 0 | 1/21 | 0 | 13 | 60,021 | 211,514 | 4.44 | 0 |
| haiku-xhigh | 2.17 | -1.16 | -1.25 … -1.04 | 0 | 2/21 | 0 | 14 | 157,531 | 437,974 | 11.74 | 1 |

## Effort trend per model (centred)

| Model | medium | high | xhigh | max |
| --- | --- | --- | --- | --- |
| fable | -0.23 | 0.44 | 0.49 | 0.49 |
| opus | 0.51 | 0.34 | 0.58 | 0.72 |
| sonnet | -0.42 | -0.13 | 0.37 | — |
| haiku | -0.99 | -1.01 | -1.16 | — |

## Per task (mean of three runs)

| Cell | cloud-plane | coupon-drag | crane-icon | light-axis | rose-home | ship-rhythm | soft-light |
| --- | --- | --- | --- | --- | --- | --- | --- |
| fable-medium | 3.33 | 4.33 | 2 | 3 | 3.33 | 3.33 | 2.33 |
| fable-high | 4 | 4.67 | 3.33 | 3.67 | 4 | 3.33 | 3.33 |
| fable-xhigh | 4 | 4.67 | 4 | 3.33 | 3.67 | 3.33 | 3.67 |
| fable-max | 4 | 5 | 4 | 4 | 3.33 | 3.33 | 3 |
| opus-medium | 3.67 | 4.33 | 2.67 | 4 | 4.33 | 3.5 | 4.33 |
| opus-high | 3.67 | 4.67 | 3 | 3.5 | 4.33 | 3 | 3.5 |
| opus-xhigh | 3.67 | 4.33 | 3.33 | 4 | 4.67 | 3 | 4.33 |
| opus-max | 4 | 4.67 | 3 | 4.67 | 4 | 3.33 | 4.67 |
| sonnet-medium | 1.67 | 4.33 | 3 | 2.67 | 3 | 3.33 | 2.33 |
| sonnet-high | 2 | 4.67 | 3.33 | 2.67 | 4.33 | 3 | 2.33 |
| sonnet-xhigh | 3.33 | 4.67 | 3.67 | 2.5 | 4.33 | 3.67 | 3.67 |
| haiku-medium | 1.67 | 3.33 | 2 | 3 | 3.33 | 1.67 | 1.33 |
| haiku-high | 1 | 3 | 2 | 3 | 3.17 | 2 | 2 |
| haiku-xhigh | 1.17 | 3.67 | 2 | 2.33 | 3 | 2 | 1 |

## Scoring order

Batches were appended as runs finished, so slow cells sit late and raw halves mix drift with cell mix. The residual (score minus the same cell's other runs on that task) removes the mix. The direct drift test is the duplicates: the same mock scored later moved by 0.07 on average.

| Task | Showings | Tagged | Raw 1st half | Raw 2nd half | Residual 1st | Residual 2nd |
| --- | --- | --- | --- | --- | --- | --- |
| v-cloud-plane | 46 | 46 | 2.83 | 3.04 | 0.21 | -0.23 |
| v-coupon-drag | 46 | 37 | 4.3 | 4.43 | 0.2 | -0.09 |
| v-crane-icon | 46 | 46 | 2.65 | 3.3 | -0.02 | 0 |
| v-light-axis | 46 | 46 | 3.22 | 3.35 | 0.13 | -0.2 |
| v-rose-home | 46 | 22 | 3.78 | 3.74 | 0.15 | -0.17 |
| v-ship-rhythm | 46 | 45 | 2.74 | 3.3 | -0.09 | 0.11 |
| v-soft-light | 46 | 6 | 2.7 | 3.39 | -0.23 | 0.25 |

## Tags (share of tagged showings)

| Cell | Tagged | +D | +J | +M | +O | +T | +U | +X | B | D | G | I | J | M | O | T | U | W | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fable-medium | 19 | 0.21 | 0.79 | 0.74 | 0 | 0.68 | 0.74 | 0.16 | 0 | 0.42 | 0.16 | 0.32 | 0 | 0.26 | 0.05 | 0.21 | 0.79 | 0.11 | 0.05 |
| fable-high | 21 | 0.57 | 0.81 | 0.81 | 0 | 0.76 | 0.86 | 0.29 | 0 | 0.19 | 0.24 | 0.57 | 0 | 0.14 | 0.05 | 0.19 | 0.57 | 0.24 | 0.05 |
| fable-xhigh | 21 | 0.67 | 0.81 | 0.76 | 0 | 0.71 | 0.95 | 0.33 | 0 | 0.38 | 0.1 | 0.38 | 0 | 0.1 | 0 | 0.29 | 0.48 | 0.14 | 0.1 |
| fable-max | 21 | 0.57 | 0.81 | 0.81 | 0 | 0.71 | 0.9 | 0.24 | 0 | 0.1 | 0.14 | 0.52 | 0 | 0.19 | 0.1 | 0.24 | 0.57 | 0.14 | 0.1 |
| opus-medium | 18 | 0.44 | 0.72 | 0.67 | 0.17 | 0.67 | 0.83 | 0.28 | 0 | 0.39 | 0.11 | 0.5 | 0 | 0.11 | 0 | 0.39 | 0.39 | 0.22 | 0.22 |
| opus-high | 17 | 0.53 | 0.65 | 0.65 | 0.06 | 0.59 | 0.82 | 0.18 | 0 | 0.41 | 0.12 | 0.29 | 0 | 0.24 | 0 | 0.29 | 0.59 | 0.18 | 0.24 |
| opus-xhigh | 18 | 0.78 | 0.78 | 0.72 | 0 | 0.61 | 0.89 | 0.33 | 0 | 0.33 | 0.11 | 0.33 | 0 | 0.17 | 0.11 | 0.39 | 0.28 | 0.22 | 0.11 |
| opus-max | 21 | 0.71 | 0.76 | 0.67 | 0.05 | 0.71 | 0.86 | 0.33 | 0 | 0.19 | 0.14 | 0.43 | 0 | 0.24 | 0 | 0.19 | 0.29 | 0.29 | 0.19 |
| sonnet-medium | 14 | 0.21 | 0.43 | 0.43 | 0 | 0.29 | 0.5 | 0.21 | 0.07 | 0.64 | 0 | 0.29 | 0.07 | 0.21 | 0 | 0.29 | 0.57 | 0.07 | 0.21 |
| sonnet-high | 15 | 0.27 | 0.27 | 0.4 | 0.07 | 0.53 | 0.47 | 0.2 | 0 | 0.53 | 0.13 | 0.27 | 0.13 | 0.4 | 0.07 | 0.4 | 0.53 | 0.07 | 0.33 |
| sonnet-xhigh | 19 | 0.42 | 0.58 | 0.47 | 0.11 | 0.53 | 0.89 | 0.26 | 0 | 0.53 | 0.11 | 0.42 | 0.05 | 0.37 | 0 | 0.47 | 0.63 | 0.26 | 0.16 |
| haiku-medium | 14 | 0.21 | 0.29 | 0.21 | 0 | 0.14 | 0.21 | 0 | 0 | 0.57 | 0.14 | 0.07 | 0.07 | 0.43 | 0.07 | 0.5 | 0.86 | 0 | 0.36 |
| haiku-high | 14 | 0.14 | 0.14 | 0.14 | 0 | 0.14 | 0.14 | 0 | 0 | 0.71 | 0.21 | 0 | 0.21 | 0.36 | 0.21 | 0.43 | 0.86 | 0 | 0.21 |
| haiku-xhigh | 16 | 0.19 | 0.25 | 0.19 | 0 | 0.31 | 0.25 | 0.06 | 0.06 | 0.75 | 0.19 | 0.06 | 0.06 | 0.44 | 0.13 | 0.44 | 0.75 | 0 | 0.38 |

## Craft facts (headless, never shown to the judge)

Runs with a page or console error: 1; their task-centred score -1.94 against 0.01 for the rest. Frame rate is headless software rendering, comparable between mocks only.

| Cell | Checked | Errors | Failed loads | Blank | Phone overflow | Median fps |
| --- | --- | --- | --- | --- | --- | --- |
| fable-medium | 21 | 0 | 0 | 0 | 0 | 40 |
| fable-high | 21 | 0 | 0 | 0 | 0 | 60 |
| fable-xhigh | 21 | 0 | 0 | 0 | 0 | 60 |
| fable-max | 21 | 0 | 0 | 0 | 0 | 60 |
| opus-medium | 21 | 0 | 0 | 0 | 0 | 55 |
| opus-high | 21 | 0 | 0 | 0 | 0 | 60 |
| opus-xhigh | 21 | 0 | 0 | 0 | 0 | 38 |
| opus-max | 21 | 0 | 0 | 0 | 0 | 39 |
| sonnet-medium | 21 | 1 | 0 | 0 | 0 | 60 |
| sonnet-high | 21 | 0 | 0 | 0 | 0 | 60 |
| sonnet-xhigh | 21 | 0 | 0 | 0 | 0 | 60 |
| haiku-medium | 21 | 0 | 0 | 0 | 1 | 60 |
| haiku-high | 21 | 0 | 0 | 0 | 0 | 60 |
| haiku-xhigh | 21 | 0 | 0 | 0 | 0 | 60 |

## Runs that looked outside their folder (not temp scratch)

- v-cloud-plane.opus-xhigh.r2: ~/.cache
- v-soft-light.fable-max.r1: /usr/lib/x86_64-linux-gnu, /usr/share/glvnd/egl_vendor.d/, /usr/share/glvnd/egl_vendor.d/50_mesa.json, /var
- v-cloud-plane.fable-max.r1: /usr/bin, /var
- v-cloud-plane.opus-max.r2: ~/.local/bin
- v-cloud-plane.sonnet-xhigh.r3: ~/.cache
- v-crane-icon.opus-max.r2: /usr/lib/node_modules
- v-light-axis.sonnet-xhigh.r2: /usr/bin


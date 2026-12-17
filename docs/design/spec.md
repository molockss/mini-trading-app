# Design spec: stock list, detail and watchlist

Status: proposal from a Mobbin research pass (17 searches, web and iOS, no access or credit errors). References are cited as `[Rn]` and listed in section 7. Mobbin has no mobile-web platform, so the 320 to 390px web layouts are derived from the iOS references plus the desktop tables.

## 1. Direction

- **Calm consumer investing, light-first.** Warm off-white page, white cards, one ink-coloured chart line, generous row height. Dark theme is the same tokens with different values, not a separate design.
- **Colour is reserved for meaning.** Green and red appear only on price change. The chart line and area are neutral ink (as in [R31], [R8]), so a red day does not repaint the whole screen. One blue primary for selection, focus and links.
- **Numbers are the typography.** Prices are the largest, heaviest thing on every screen, always tabular numerals, always right-aligned in lists.
- **Few surfaces, few borders.** Hairline row dividers and a single card level. No nested cards, no gradients behind content, no glow.
- **Status is quiet but always present.** Market open/closed and connection state are small chips near the title, never modal, never a full-screen takeover while cached data can still be shown.
- **Deliberately avoided:** candlesticks, order books, drawing tools, multi-axis crosshairs ([R48] is the anti-reference), ticker tapes, filled red/green blocks on every row ([R33] reads as alarm at a glance), dense 10-column tables ([R28]), illustrations and mascots in error states ([R19] style is fine, cartoon scenes are not).

## 2. Tokens

All values are plain hex so they work in `tailwind.config` `theme.extend.colors` and in a React Native theme object. No `color-mix`, no CSS variables with alpha channels, no `oklch`. Where transparency is needed it is a separate numeric opacity.

### 2.1 Colour roles

| Token             | Light                   | Dark      | Use                                             |
| ----------------- | ----------------------- | --------- | ----------------------------------------------- |
| background        | `#FAFAF8`               | `#0E1014` | Page / screen                                   |
| surface           | `#FFFFFF`               | `#16191F` | Cards, list container, nav                      |
| surfaceRaised     | `#FFFFFF` (plus shadow) | `#1E222A` | Tooltip, toast in dark, popovers                |
| surfaceSunken     | `#F2F2EE`               | `#1E222A` | Segmented track, search field, hover row        |
| border            | `#E4E4DF`               | `#2A2F38` | Hairlines, card outline                         |
| text              | `#14161A`               | `#F2F3F5` | Primary text, prices                            |
| textWeak          | `#5C616B`               | `#A0A6B1` | Ticker, labels, timestamps                      |
| textDisabled      | `#A3A7AE`               | `#5D636E` | Disabled only, never informational              |
| primary           | `#2447D6`               | `#8FA8FF` | Selected state, links, primary button           |
| primaryForeground | `#FFFFFF`               | `#0E1430` | Text on primary                                 |
| positive          | `#0B7A4B`               | `#3DD68C` | Price up text and icon                          |
| positiveSubtle    | `#E3F4EB`               | `#10301F` | Up pill background, up tick flash               |
| negative          | `#C4281C`               | `#FF7B6E` | Price down text and icon                        |
| negativeSubtle    | `#FCE9E6`               | `#3A1613` | Down pill background, down tick flash           |
| warning           | `#8A5A00`               | `#F2B94A` | Reconnecting, delayed data text                 |
| warningSubtle     | `#FFF3D6`               | `#33270A` | Reconnecting chip background                    |
| live              | `#12915A`               | `#3DD68C` | Live dot (graphic, not text)                    |
| stale             | `#7A7F88`               | `#8B919C` | Stale dot, stale price tint (graphic)           |
| focusRing         | `#2447D6`               | `#8FA8FF` | 2px ring, 2px offset                            |
| chartLine         | `#14161A`               | `#F2F3F5` | Line stroke, 1.75px                             |
| chartArea         | `#14161A`               | `#F2F3F5` | Area fill, opacity 0.10 at top to 0 at baseline |
| skeleton          | `#ECECE8`               | `#1E222A` | Placeholder blocks                              |
| skeletonHighlight | `#F6F6F3`               | `#2A2F38` | Pulse target                                    |
| starActive        | `#B7791F`               | `#F2B94A` | Filled star (graphic, 3:1 needed)               |
| toastBackground   | `#14161A`               | `#F2F3F5` | Inverted toast surface                          |
| toastForeground   | `#FFFFFF`               | `#14161A` | Toast text                                      |

Why blue for primary: it cannot be confused with gain, loss or warning, it survives both themes, and none of the reference apps we lean on most use this particular cobalt, so the result does not read as any one of them.

### 2.2 Contrast (computed, WCAG 2.x relative luminance)

| Pair                               | Light | Dark                                          | Requirement        |
| ---------------------------------- | ----- | --------------------------------------------- | ------------------ |
| text on background                 | 17.33 | 17.15                                         | 4.5 pass           |
| text on surface                    | 18.11 | 15.85                                         | 4.5 pass           |
| textWeak on background             | 5.95  | 7.78                                          | 4.5 pass           |
| textWeak on surface                | 6.22  | 7.20                                          | 4.5 pass           |
| textWeak on surfaceSunken          | 5.54  | 6.52                                          | 4.5 pass           |
| primary on background              | 6.82  | 8.35                                          | 4.5 pass           |
| primaryForeground on primary       | 7.13  | 7.93                                          | 4.5 pass           |
| positive on background             | 5.15  | 10.15                                         | 4.5 pass           |
| positive on surface                | 5.39  | 9.38                                          | 4.5 pass           |
| positive on positiveSubtle         | 4.72  | 7.64                                          | 4.5 pass           |
| negative on background             | 5.48  | 7.54                                          | 4.5 pass           |
| negative on surface                | 5.73  | 6.97                                          | 4.5 pass           |
| negative on negativeSubtle         | 4.89  | 6.37                                          | 4.5 pass           |
| warning on background              | 5.67  | 10.71                                         | 4.5 pass           |
| warning on warningSubtle           | 5.37  | 8.23                                          | 4.5 pass           |
| toastForeground on toastBackground | 18.11 | 16.31                                         | 4.5 pass           |
| live dot on background             | 3.85  | 10.15                                         | 3.0 (graphic) pass |
| stale dot on background            | 3.85  | 6.01                                          | 3.0 (graphic) pass |
| starActive on surface              | 3.64  | n/a (same hue as warning, 10.7 on background) | 3.0 (graphic) pass |
| textDisabled on background         | 2.31  | 3.15                                          | exempt (disabled)  |

Tightest pair is positive on positiveSubtle in light (4.72). Do not lighten `positive` or darken `positiveSubtle` without recomputing. `live` and `stale` are graphic-only in light theme; any text next to them uses `textWeak` or `warning`.

### 2.3 Type

Font: system UI stack on both platforms (SF on iOS, Roboto on Android, `ui-sans-serif, system-ui` on web). This keeps tabular numerals available everywhere without shipping a font. Prices use `font-variant-numeric: tabular-nums` (Tailwind `tabular-nums`; React Native `fontVariant: ['tabular-nums']`).

| Token      | Size / line height | Weight | Use                                           |
| ---------- | ------------------ | ------ | --------------------------------------------- |
| display    | 36 / 40            | 600    | Detail price (desktop)                        |
| displaySm  | 30 / 36            | 600    | Detail price (mobile, native)                 |
| title      | 20 / 28            | 600    | Screen title, stock name on detail            |
| body       | 16 / 24            | 400    | Row name, body text                           |
| bodyStrong | 16 / 24            | 600    | Row price                                     |
| label      | 14 / 20            | 500    | Pills, tabs, buttons, change                  |
| caption    | 12 / 16            | 400    | Ticker, timestamps, stat labels, table header |

Letter spacing 0 everywhere except display (-0.01em on web; omit on native). No all-caps labels.

### 2.4 Spacing, radii, elevation

- Spacing scale (px, also the RN numbers): 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Page gutter 16 on mobile, 24 on tablet, 32 on desktop. Content max width 1120.
- Radii: sm 6 (pills inside controls), md 10 (inputs, tooltip, logo tile), lg 14 (cards), xl 20 (bottom sheet top corners), full 999 (chips, dots).
- Elevation: one level only. Web `0 1px 2px rgba(20,22,26,0.06), 0 4px 12px rgba(20,22,26,0.06)`; native `shadowOpacity 0.08, shadowRadius 12, elevation 3`. Dark theme uses `surfaceRaised` plus `border` instead of shadow.
- Hairline: 1px `border` (native `StyleSheet.hairlineWidth` is too faint on the warm background; use 1).

## 3. Component inventory

### StockRow

- Anatomy, left to right: logo tile 40px (md radius; fallback is ticker initials on `surfaceSunken`, as [R1] does for missing logos), name (body, single line, truncates) over ticker (caption, textWeak), optional Sparkline (desktop and >= 360px only), PriceText (bodyStrong, right-aligned) over ChangePill, StarButton trailing.
- Trailing star follows [R1], [R27], [R34]. Leading star ([R28]) was rejected: it pushes names out of alignment.
- Height 64 (mobile and native), 56 (desktop table). Hairline divider inset to the name's left edge ([R3], [R4]).
- States: default; hover (web) `surfaceSunken` background; pressed opacity 0.7 native, `surfaceSunken` web; focus ring on the whole row (row is one link, star is a separate button inside it); loading replaced by skeleton row; stale price rendered in `textWeak` with no flash.
- Refs: [R1], [R3], [R4], [R27], [R37].

### PriceText

- Currency symbol plus value, tabular numerals, fixed 2 decimals. Sizes: bodyStrong (row), display (detail).
- States: default; tick-up / tick-down (see section 5); stale (`textWeak`); loading (skeleton block of the same width as "000.00"); unavailable shows an en dash, as [R37] does for a row with no quote.
- Refs: [R3], [R37], [R6].

### ChangePill

- Anatomy: direction glyph (filled triangle up or down, 8px), signed percent, e.g. "+1.24%". Detail variant adds absolute change before the percent: "+1.38 (0.81%)".
- Two variants. **Plain** (default, in rows): coloured text and triangle, no background, as [R4] and [R35]. **Tinted** (detail header and desktop table): same content on positiveSubtle or negativeSubtle, radius full, 2px by 8px padding, as [R39], [R29], [R30]. Never a solid saturated fill ([R2], [R33]).
- Zero change: textWeak, no triangle, "0.00%".
- After hours or closed: suffix "at close" in textWeak ([R23]).
- States: default, loading (skeleton 48 by 16), stale (keeps colour, PriceText carries the stale signal).

### Sparkline

- 64 by 24, 1.5px stroke, no axes, no fill, no dots. Stroke colour follows the day's direction (positive / negative), dashed previous-close baseline in `border` ([R1], [R2]).
- Not interactive, hidden from assistive tech. Hidden below 360px and on the native Watchlist if performance is a concern.
- Loading: a flat `skeleton` bar 64 by 2. Refs: [R1], [R2], [R28].

### StarButton

- 24px icon in a 44 by 44 hit area. Outline star in textWeak when off, filled `starActive` when on ([R34], [R27], [R10]).
- States: default; hover (web) icon to `text`; pressed scale 0.9; focus ring; disabled (while offline write cannot be queued) `textDisabled`. Optimistic: toggles immediately, reverts with an error toast on failure.
- Same component in the detail header.

### PeriodSelector

- Options: 1D, 1W, 1M, 3M, 1Y, All. Sits directly under the chart, full width, equal-width items ([R9], [R10], [R31], [R11]).
- Selected item: `surfaceSunken` pill with `text`, radius full; unselected `textWeak`. Not a bordered box per item ([R45]'s boxed track is heavier than we want).
- Item height 36, min width 44. States: default, hover (text to `text`), pressed, focus ring, selected, disabled while the chart for that period is known to be unavailable.
- Loading a new period keeps the selection moved immediately; the chart shows its loading state.

### PriceChart

- Single line (`chartLine`), area fill to baseline (`chartArea` at 0.10 fading to 0), no grid. End-of-line dot 6px in `chartLine`; when live it gets a pulsing halo in `live` ([R31], [R9]).
- Min and max price labels pinned at their points in caption textWeak ([R24], [R11]); no y-axis on mobile. Desktop adds 3 to 4 right-aligned y labels and 2 x labels (start, end), as [R7].
- Dashed previous-close line on 1D only ([R26]).
- Height: 320 desktop, 240 mobile web, 260 native. Bleeds to the screen edge on mobile ([R24], [R46]); sits inside the card on desktop.
- States: default; scrubbing (section below); loading (chart skeleton); empty ("No data for this period" centred, textWeak); error (inline ErrorState inside the chart box, period selector stays usable).

### ChartTooltip

- Two behaviours, one component API (`{ price, timestamp, x }`).
- **Pointer (desktop web):** vertical hairline in `border` at the cursor, 8px dot on the line, floating card (`surfaceRaised`, md radius, shadow) with price in bodyStrong and date/time in caption, flips sides near the edge ([R7]).
- **Touch (mobile web, native):** press and drag. Vertical line with the time label pinned above the chart ([R5]); the header PriceText and ChangePill are replaced by the scrubbed price and the change from period start, with the date under them ([R6]). The line after the scrub point drops to 0.35 opacity ([R5], [R8]). Release restores live values.
- Time format by period: 1D "9:35 AM"; 1W, 1M "Tue 12 Mar, 2:00 PM" or date only; 1Y, All "12 Mar 2026".

### StatsGrid

- Label (caption, textWeak) above value (body, tabular). 2 columns on mobile and native, 4 on desktop ([R11], [R30], [R26]).
- Suggested fields from whatever the API has: Open, Previous close, Day high, Day low, 52-week high, 52-week low, Volume, Market cap. Missing values show an en dash.
- Loading: skeleton value blocks, labels stay real.

### ConnectionStatus

- A chip, not a banner, next to the screen title. Dot plus label.
- States: Live (`live` dot, label "Live", textWeak; label hidden below 360px); Reconnecting (`warning` text on `warningSubtle`, spinner dot, "Reconnecting"); Offline (`stale` dot, "Offline, prices may be out of date"; on mobile this expands to a full-width strip under the header); Back online (brief "Back online" confirmation for 2s then returns to Live, as the thin strip in [R18]).
- While not Live, every PriceText renders stale and tick flashes stop.
- No investing reference returned a reconnecting indicator; this is assembled from [R18], [R20] and [R19].

### MarketStatusChip

- Chip with icon and label: "Market open" / "Market closed" / "Pre-market" / "After hours" ([R24], [R25], [R29]). `surfaceSunken` background, textWeak label, radius full, height 28.
- Pressable: opens a small popover (web) or bottom sheet (mobile, native) explaining hours and when the price was last updated, as [R23].
- When closed, ConnectionStatus shows no "Live" dot; the chip is the single source of status.

### Toast

- Inverted pill (`toastBackground`), label in `toastForeground`, optional leading star icon, optional trailing text action "Undo" ([R41], [R42], [R9], [R43]).
- Copy: "Added to watchlist", "Removed from watchlist" with Undo. Errors: "Could not update watchlist" with Retry.
- Position: bottom centre above the tab bar on mobile and native; bottom centre on desktop ([R44]). One at a time, newest replaces. Duration 3s, 5s when it carries an action.

### EmptyWatchlist

- Centred in the list area, top-aligned at about one third: 40px star icon tile, title "Your watchlist is empty" (title), one line "Tap the star on any stock to follow it here." (body, textWeak), primary button "Browse stocks" that switches to the All tab ([R13], [R14], [R15]).
- No illustration. Keep the SegmentedTabs and header visible so the way back is obvious ([R13]).
- Distinct from a search-with-no-results state, which says "No matches" with a "Clear search" action ([R47]).

### Skeletons

- **List:** 8 rows that mirror StockRow exactly: 40px circle or tile, two stacked bars (120 and 56 wide), right-aligned bar (64) over smaller bar (40) ([R16], [R17]). Header, tabs and search stay real and interactive.
- **Chart:** the real header layout with skeleton price and pill, a `skeleton` block at chart height with a single gently curved 2px `skeletonHighlight` path across it, real PeriodSelector. No reference showed a chart-specific skeleton; searches returned loaded pages only, so this is our own.
- Pulse opacity 1 to 0.5 over 1.2s; static under reduced motion.

### ErrorState

- Inline, inside the region that failed, never full-screen: 24px alert icon in textWeak, one line "We couldn't load prices" (body), text button "Try again" in primary ([R21], [R22], [R18]).
- Button shows a spinner and is disabled while retrying. Second consecutive failure adds "Check your connection" in caption.
- Full list failure replaces the rows; chart failure replaces only the chart box.

### SegmentedTabs (All / Watchlist)

- Two equal segments in a `surfaceSunken` track, radius md, height 40; selected segment is `surface` with the one elevation level and `text` label ([R4], [R13]). Watchlist segment shows its count in textWeak: "Watchlist 3".
- States: default, hover, pressed, focus ring on the segment, selected. Web: the selection is reflected in the URL (`?view=watchlist`).
- On native the same two views are bottom tabs instead (see 4.5), so this component is web-only unless the owner prefers one Markets screen with a segment.

## 4. Screen layouts

### 4.1 Desktop web: list (>= 1024px)

- Top bar, 64 high, `surface` with bottom hairline: wordmark left, theme toggle right.
- Page header inside the 1120 max-width column: title "Markets" (title) with MarketStatusChip and ConnectionStatus on the same line, right-aligned ([R29] places status top right).
- Controls row: SegmentedTabs left (width 280), search field right (width 280, placeholder "Search name or ticker") ([R27]).
- One card (`surface`, lg radius, border) containing a table. Columns: Name (logo, name, ticker), Last 7 days (Sparkline), Price (right), Change (right, tinted ChangePill), star (48 wide). Header row in caption textWeak, sticky under the top bar ([R27], [R39]).
- Rows 56 high, whole row is the link to detail, star is the last tab stop in the row.
- Optional at >= 1280px: a 320-wide right rail with the watchlist as a compact card ([R29], [R40]). Otherwise the list is single-column and centred.

### 4.2 Desktop web: detail

- Breadcrumb-style back link "Markets" above the card ([R31]).
- Two-column grid, 8/4 split, 24 gap. Collapses to one column below 1024.
- Left card: header row with logo tile 48, name (title), ticker and exchange (caption), StarButton top right ([R31], [R32]). Then PriceText (display) with tinted ChangePill beside it and MarketStatusChip under it. Then PriceChart (320) with the PeriodSelector directly below, left-aligned at natural width rather than stretched ([R31], [R7]).
- Right column: StatsGrid card (2 columns inside the rail) ([R30]). Below it, "About" text if the API provides it.
- Chart tooltip is the floating pointer variant.

### 4.3 Mobile web: list (320 to 390px)

- Sticky header, 56 high: title "Markets" left, ConnectionStatus dot right (label hidden below 360).
- MarketStatusChip and search field stacked under the header, 16 gutter; then SegmentedTabs full width, sticky under the header when scrolling.
- The table collapses to StockRow: no column header, no card, rows full-bleed with inset hairlines. Sparkline shows from 360px up and is dropped at 320 so name and price never collide ([R3] at narrow width has no sparkline; [R1] fits one at 390).
- Name truncates with an ellipsis before the price column shrinks; price column has a fixed min width of 88.
- Toast sits 16 above the bottom safe area.

### 4.4 Mobile web: detail

- Header: back arrow left, StarButton right ([R23], [R24]); name and ticker move below the header, left-aligned, with the logo tile.
- PriceText (displaySm), plain ChangePill with absolute and percent, then MarketStatusChip.
- PriceChart 240, edge to edge. PeriodSelector full width below, six equal items; at 320 each item is about 48 wide, labels stay on one line.
- StatsGrid 2 columns, 16 gutter, hairline between rows ([R11]).
- Scrubbing uses the touch variant; vertical page scroll is locked only while a horizontal drag is active on the chart.

### 4.5 Expo: Markets

- Large title "Markets" with ConnectionStatus chip on the right; MarketStatusChip under it; search field ([R4]).
- FlatList of StockRow (64 high, sparkline optional), pull to refresh, list skeleton on first load.
- Bottom tab bar with two tabs, icon plus label: Markets, Watchlist ([R1], [R4], [R14] all label their tabs; icon-only bars like [R3] are harder to learn). Active tab in `primary`, inactive `textWeak`.

### 4.6 Expo: Watchlist

- Large title "Watchlist", same row component, same order as added (newest first).
- Swipe left on a row reveals "Remove"; the star still works. Removal shows the Undo toast ([R41]).
- EmptyWatchlist when there are no items; its button switches to the Markets tab.

### 4.7 Expo: Detail

- Pushed on the stack from either tab; native back gesture; header right is StarButton.
- Same vertical order as 4.4: identity, price and change, MarketStatusChip, chart (260, edge to edge), PeriodSelector, StatsGrid.
- Market-closed explanation opens as a bottom sheet with xl top radius ([R23]).
- No sticky buy button: there is no trading in scope, and an inert call to action would mislead.

## 5. Motion and feedback

| Interaction      | Behaviour                                                                                                                                                                                                 | Duration / easing                               | Reduced motion                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------- |
| Price tick       | Price cell background flashes positiveSubtle or negativeSubtle and fades out; digits swap with no roll. At most one flash per row per second; no flash on first paint, on stale data, or while scrubbing. | 600ms fade, ease-out                            | No flash. Value swaps instantly.      |
| Star toggle      | Icon scales 0.9 to 1.15 to 1 and fills; light haptic on native.                                                                                                                                           | 180ms, spring or ease-out                       | Instant fill swap, haptic kept.       |
| Period switch    | Selected pill slides to the new item; chart cross-fades old path to new (no morph).                                                                                                                       | Pill 160ms; chart 200ms                         | Pill jumps; chart swaps with no fade. |
| Chart first draw | Area fades in; line is not drawn left to right.                                                                                                                                                           | 200ms                                           | None.                                 |
| Scrub            | Line and dot track the pointer 1:1, no easing; selection haptic on native when crossing data points is off by default.                                                                                    | 0ms                                             | Same.                                 |
| Toast            | Slides up 8px and fades in; fades out.                                                                                                                                                                    | In 160ms, out 120ms; visible 3s, 5s with action | Fade only, same timing.               |
| Skeleton         | Opacity pulse 1 to 0.5.                                                                                                                                                                                   | 1.2s loop                                       | Static.                               |
| Live dot         | Halo pulses on the chart end dot and status dot.                                                                                                                                                          | 1.6s loop                                       | Static dot.                           |
| Reconnecting     | Chip cross-fades between states; "Back online" holds 2s.                                                                                                                                                  | 160ms                                           | Instant swap.                         |

Web reads `prefers-reduced-motion: reduce`; native reads `AccessibilityInfo.isReduceMotionEnabled`. All durations live in one shared motion token file.

## 6. Accessibility rules

- **Direction is never colour alone.** Every change value has a sign ("+" or a true minus) and a triangle glyph, in rows, pills, tooltips and the detail header. The glyph is decorative; the accessible text is "up 1.24 percent" / "down 0.81 percent". Sparkline colour is redundant with the adjacent ChangePill.
- **Star button semantics.** Web: `<button aria-pressed>` with label "Add Apple to watchlist" / "Remove Apple from watchlist" (label changes, role does not). Native: `accessibilityRole="button"`, `accessibilityState={{ selected }}`, same labels. It is a sibling of the row link, not nested inside it.
- **Row semantics.** Desktop uses a real `<table>` with `<th scope="col">`; mobile uses a list of links. Row accessible name: "Apple, AAPL, 254.73 dollars, up 0.37 percent".
- **Focus order.** Skip link, top bar, tabs, search, then per row: row link, star. Detail: back, star, market status chip, chart, period selector (roving tabindex, arrow keys move, like a radio group), stats. Focus ring is 2px `focusRing` with 2px offset, visible in both themes, never removed.
- **Chart.** Focusable; left and right arrows move the crosshair one point, Home and End jump to the ends, Escape clears. Accessible name summarises the period: "Apple price, past month, from 241.10 to 254.73, up 5.6 percent, low 238.02, high 256.40". The tooltip content is mirrored to a visually hidden polite live region only while keyboard scrubbing.
- **Live prices are not announced.** No `aria-live` on list rows or on the ticking detail price. Screen reader users get the current value when they focus or re-read the element. Tick flashes are purely visual.
- **What is announced.** Toasts (`role="status"`, polite; native `AccessibilityInfo.announceForAccessibility`), connection state changes (polite, only on transitions to Offline, Reconnecting longer than 5s, and Back online), error states (`role="alert"` on first appearance).
- **Touch targets.** Minimum 44 by 44 on native and mobile web, 24 by 24 minimum with 8px spacing on desktop pointer. Star and period items get padding rather than a larger icon.
- **Text scaling.** Layouts must survive 200 percent zoom on web and the largest non-accessibility Dynamic Type size on native: the name wraps to two lines before the price truncates; prices never truncate.
- **Toast timing.** An Undo toast stays while focused or hovered; the same action remains available by tapping the star again, so nothing depends on catching the toast.
- **Theme.** Follows the system setting by default with a manual override; both themes meet the ratios in 2.2.

## 7. References

Only screens returned by the Mobbin tool in this pass. Patterns are borrowed; no brand colours, logos or layouts are copied.

| Ref | App                     | Platform | What we take                                                                                         | Link                                                                                                                                        |
| --- | ----------------------- | -------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Yahoo Finance           | iOS      | Row with logo, sparkline, price over change, trailing star; initials fallback logo; labelled tab bar | [screen](https://mobbin.com/screens/6038b18e-23f5-4d11-8b82-0b33ad605ca1?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R2  | Stocks                  | iOS      | Sparkline with dashed previous-close baseline; solid change pills as what to avoid                   | [screen](https://mobbin.com/screens/ac82abe9-7fa7-4085-9315-bcccdf872bc7?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R3  | Wealthsimple            | iOS      | Calm row: ticker over name, price over signed change, inset dividers                                 | [screen](https://mobbin.com/screens/a7d1eb3e-d802-4367-8d74-f64cd7bd710d?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R4  | N26                     | iOS      | Search field, two-segment control, plain change with triangle glyph, labelled tabs                   | [screen](https://mobbin.com/screens/c1e2201c-aae6-4311-98b0-70bff470bf9c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R5  | Public                  | iOS      | Touch scrub: time label above a vertical line, line dimmed after the scrub point                     | [screen](https://mobbin.com/screens/88802a16-6ca4-479c-b540-1829338c30d6?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R6  | Finimize                | iOS      | Scrubbed price and date replace the header value; dot on the line                                    | [screen](https://mobbin.com/screens/984065ba-bbe8-417c-a706-11c888996e17?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R7  | Base                    | Web      | Floating hover tooltip with value and date, hairline crosshair, pills under chart                    | [screen](https://mobbin.com/screens/5d35e943-618c-402a-a9e8-2d8addd1f612?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R8  | Fey                     | Web      | Neutral chart line, dimmed segment past the marker, period row with timestamp                        | [screen](https://mobbin.com/screens/93aecbb0-1123-42c3-a7d2-0997e1ab5509?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R9  | N26                     | iOS      | "Added to watchlist" toast with star icon; end dot on line; min and max labels; segmented periods    | [screen](https://mobbin.com/screens/6687bb60-3b7c-4c6a-9677-9da14580c916?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R10 | Coinbase                | iOS      | Filled star in detail header; soft pill on the selected period                                       | [screen](https://mobbin.com/screens/a3dcae12-c412-4fd8-9501-e3150160976f?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R11 | Glow                    | iOS      | Label-over-value stats grid; high and low labels pinned on the chart; dark detail                    | [screen](https://mobbin.com/screens/9a80625f-8103-47fb-81dd-70264a668525?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R13 | Kraken                  | iOS      | Empty watchlist: star tile, title, one line, single action, tabs stay visible                        | [screen](https://mobbin.com/screens/de2c58c1-2c43-4c4a-b637-55e3e16a141f?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R14 | Stake                   | iOS      | Empty list keeps its column header; "Explore stocks" action; labelled tabs                           | [screen](https://mobbin.com/screens/6caa6474-0c4a-4982-81ec-1471dcc46b1c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R15 | QuestMobile             | iOS      | Empty watchlist copy structure in dark theme                                                         | [screen](https://mobbin.com/screens/99356088-f233-4a24-b019-9f8839d7fa6f?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R16 | Public                  | iOS      | Skeleton rows that mirror the real row anatomy, dividers kept                                        | [screen](https://mobbin.com/screens/d14beea1-8718-49ce-abd2-b49012dce22c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R17 | Wise                    | iOS      | Skeleton list with real search and filter chips still present                                        | [screen](https://mobbin.com/screens/23814fae-967d-4436-958b-1528dbd1626a?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R18 | Revolut Business        | Web      | Thin "Back online" strip; inline "Connection issue" with Try again inside the panel                  | [screen](https://mobbin.com/screens/b719158e-0a19-4b2e-8cc0-5217648ea20a?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R19 | Qantas Airways          | iOS      | Offline: small icon, one line, text retry, plus bottom snackbar                                      | [screen](https://mobbin.com/screens/18f77caf-19d5-4199-98b4-a36f34096d23?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R20 | Sesame                  | iOS      | Non-blocking offline notice card at the top                                                          | [screen](https://mobbin.com/screens/2d85e6ae-5a90-44c0-9ceb-d0cff29fb561?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R21 | Marcus by Goldman Sachs | iOS      | Minimal error: icon, one sentence, "Try again" link                                                  | [screen](https://mobbin.com/screens/c52eea8e-2fe0-4f57-a5f8-9f8a976faa37?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R22 | Perplexity              | iOS      | Inline error block in place of results, not full-screen                                              | [screen](https://mobbin.com/screens/53c1cd17-3832-45bf-adcc-d86bd15c7a15?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R23 | Wealthsimple            | iOS      | "at close" suffix on change; bottom sheet explaining market hours and last update                    | [screen](https://mobbin.com/screens/6088a5ed-b23d-48de-8862-367df6f1dc47?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R24 | Lightyear               | iOS      | "Market closed" chip with icon and chevron; edge-to-edge chart; min and max labels                   | [screen](https://mobbin.com/screens/5e668e79-3da2-4928-b468-ea2b864dc4ef?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R25 | Lightyear               | iOS      | "Market open" variant of the same chip                                                               | [screen](https://mobbin.com/screens/1b2a74ed-950e-4617-8826-f2b347a85aaa?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R26 | Perplexity              | iOS      | Dashed previous-close line on the intraday chart; compact two-column stats                           | [screen](https://mobbin.com/screens/e288a9d0-5398-442e-b1cc-e47332371226?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R27 | Gemini                  | Web      | Light table: asset, price, change, trailing star; filter pills including Watchlist; search top right | [screen](https://mobbin.com/screens/549cd15c-79ee-4d1f-aef0-03657c2128ce?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R28 | OKX                     | Web      | Sparkline column and Favorites tab; leading star and column density as what to avoid                 | [screen](https://mobbin.com/screens/d8d401bd-925d-490d-b367-0fcbf7628c0f?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R29 | Perplexity              | Web      | Market status text top right; right-rail watchlist; tinted change pills with arrow                   | [screen](https://mobbin.com/screens/83b1f736-4260-48f3-b6a3-b6da01cfbaf9?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R30 | Quicken                 | Web      | Stats card under the chart; tinted change pill; "Updated" timestamp with refresh                     | [screen](https://mobbin.com/screens/0d81ee39-15a8-4439-a0ba-c85dbd492139?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R31 | Origin                  | Web      | Neutral ink line with end dot, period row under chart, star in card header, back link                | [screen](https://mobbin.com/screens/62d171c2-64f5-434b-baa9-8926010a44b4?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R32 | Kraken                  | Web      | Name, ticker and star inline in the detail header; large price with change under it                  | [screen](https://mobbin.com/screens/6e7bc475-38a0-40ce-a51a-e49ca5630a94?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R33 | Stake                   | iOS      | Dark watchlist with column header; solid change blocks as what to avoid                              | [screen](https://mobbin.com/screens/7beb6d13-f446-4f51-a5b9-b069be3f2f2d?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R34 | Kraken                  | iOS      | Outline versus filled star at the row's trailing edge; search within the list                        | [screen](https://mobbin.com/screens/0420bbd2-c3f2-4c56-b02e-8c7f2eef9887?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R35 | MoonPay                 | iOS      | Dark list on a raised card; plain change text with triangle                                          | [screen](https://mobbin.com/screens/689723ba-b77e-461b-843f-020889396f8c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R37 | Public                  | iOS      | Search results row; en dash when a quote is missing                                                  | [screen](https://mobbin.com/screens/fa9176b3-64b8-47cd-ba3a-de13ae0882c2?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R39 | Origin                  | Web      | Compact watchlist table with tinted return pill and filled star                                      | [screen](https://mobbin.com/screens/bd2e77b9-e42e-44af-bfc6-e376829a6586?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R40 | Perplexity              | Web      | Suggested-watchlist rail with outline stars per row                                                  | [screen](https://mobbin.com/screens/c9dd9cbd-ab23-4ef5-9de0-e2f9f550e700?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R41 | eBay                    | iOS      | Dark bottom snackbar with trailing Undo after removing from a watchlist                              | [screen](https://mobbin.com/screens/3827b8d3-e6e5-4bfd-9ba1-5a1d45336a51?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R42 | My BMW                  | iOS      | "Favorite removed" snackbar with Undo above the tab bar                                              | [screen](https://mobbin.com/screens/7ab2720a-b373-420b-a6a5-354e76153343?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R43 | Base                    | Web      | Small pill toast, centred, icon plus one line                                                        | [screen](https://mobbin.com/screens/308eca8a-5791-434f-9e6b-4bb807b5e9ab?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R44 | Airwallex               | Web      | Bottom-centre confirmation toast on desktop                                                          | [screen](https://mobbin.com/screens/66599f6d-5c02-4dcb-ac36-2404f662efdf?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R45 | Revolut                 | iOS      | Dark detail; boxed period track as the heavier alternative we did not pick                           | [screen](https://mobbin.com/screens/3170073a-cfed-4fa4-b64a-d6020349fc76?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R46 | QuestMobile             | iOS      | Dark detail with edge-to-edge area chart and "since" date on the change line                         | [screen](https://mobbin.com/screens/583fc90c-3150-4560-b796-77478491c94b?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R47 | OpenSea                 | Web      | Filtered-empty state with "Clear filters", distinct from first-use empty                             | [screen](https://mobbin.com/screens/5f1ea200-3f67-424c-adb8-7adf6cfde08c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| R48 | TradingView             | iOS      | Anti-reference: dual-axis crosshair, candles, drawing toolbar                                        | [screen](https://mobbin.com/screens/12fc077e-7b4d-431f-88ba-a740f99b0c23?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |

## 8. Open questions

1. **Primary colour.** Cobalt `#2447D6` is proposed because it stays clear of gain, loss and warning. If the owner wants the app to feel closer to a specific brand palette, swap `primary`, `primaryForeground` and `focusRing` only, then recheck 2.2.
2. **Chart line colour.** Neutral ink is proposed. The common alternative is colouring the line by period direction (seen in [R5], [R6], [R24]). It is more expressive and less calm. Pick one; do not mix.
3. **Native navigation.** Two bottom tabs (Markets, Watchlist) as proposed, or one Markets screen with the All / Watchlist segment to match web exactly?
4. **Sparklines.** They need per-row history. If the data source makes that expensive, drop the column everywhere rather than showing it on desktop only.
5. **Change basis.** Is the row change always "today versus previous close", and does the detail change follow the selected period? The spec assumes yes to both.
6. **Market hours.** Does the data source expose open or closed state, or do we derive it from an exchange calendar on the client? If neither, MarketStatusChip ships without the pre-market and after-hours states.
7. **Remove confirmation.** Undo toast (proposed) versus a confirm dialog. Undo is faster and matches the references; confirm is safer only if removal loses data, which it does not here.
8. **Company logos.** Is there a licensed logo source? If not, ship ticker-initial tiles for every row so the list looks intentional rather than patchy.

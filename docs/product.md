# Product brief

The brief asked for three features. Before building them I wrote down who would use them and what they would be trying to do, because that decided most of what is on the screen. This page is that thinking.

## Who it is for

Someone living in the Gulf who buys US stocks from their phone. Often it is the first time they have invested.

Three facts about that person shaped the app:

- **The market is closed for most of their day.** The US market opens at 6:30 in the evening in Dubai in winter and closes at 1:00 in the morning. For the other seventeen and a half hours, nothing is moving.
- **They earn and think in dirhams but hold dollars.** A balance of $28,000 means less to them than what it is worth at home.
- **Many of them read Arabic first.**

## What they open the app to do

| The question in their head                      | How often                            | Where it is answered                       |
| ----------------------------------------------- | ------------------------------------ | ------------------------------------------ |
| "How am I doing?"                               | Several times a day, for ten seconds | Home: balance, today's change, what I hold |
| "What is happening to the things I care about?" | Daily                                | Watchlist, and each stock's page           |
| "What else is out there?"                       | Now and then                         | Markets, with search                       |

The brief's three features map to the second and third rows. I added the first row because it is the reason people open an investing app at all, and without it the other two felt like a price board with nobody standing in front of it.

## Four principles, and where you can see each one

1. **Never show a number the user cannot trust.** If the connection drops, prices go grey and a strip says when they stopped. They do not keep sitting there looking live. If the market is closed, the app says so and says when it opens, in their time. Prices hold at the close, and the change is the last session's, labelled "at close". It does not reset to zero and pretend nothing happened.
2. **Their money first, the market second.** Home opens on their balance and their holdings. On a stock they own, their position sits above the statistics.
3. **Local by default.** Arabic with a mirrored layout. Market hours shown in their own time. A dirham equivalent under the dollar balance.
4. **Explain, do not assume.** A first-time investor should not have to look up "previous close". The terms on the stock page can be tapped for a one-sentence explanation.

## What I left out, and why

- **Buying and selling.** This is where a mistake costs someone money. A pretend version would show nothing about how I would handle confirmation, failure or a duplicate tap, so I designed it and stopped there. The design is below.
- **News, alerts and sign-in.** Each is a product of its own. None of them makes the three requested features better.
- **A "halal" label on stocks.** It is an obvious idea for this market. But a label like that is a compliance claim, and I have no screening data to stand behind it. Inventing one would be worse than leaving it out.
- **A "popular" list.** I have no data on what other people hold. The stocks suggested beside an empty watchlist are the most traded by volume.

## How the Markets screen got its shape

The first Markets screen was the list: twenty stocks, top to bottom. Then I ran the mock at 5,000 stocks, and a list of 5,000 is a database, not a screen. Nobody scrolls it.

Shipped investing apps do not open on a list either. They open on search and a few short ranked sections. So Markets is now search, the watchlist, top movers and sectors. The full list is still there, as the fallback behind a sector or a sort, and every one of those entries opens the same list screen.

## The buy flow, designed and not built

![A buy screen: amount, fee, and what happens when the market is closed](design/buy-flow.png)

Four decisions in that one screen:

- **Buy by amount, not only by shares.** A beginner knows they want to put in $200. They do not know that is 0.78 of a share. The share count is shown as a result.
- **The fee before the button.** Shown in full, in dollars, every time. Nobody should learn what it cost from a receipt.
- **Say what happens when the market is closed.** An order placed at noon in Dubai does not run until the evening. The screen says when.
- **One tap cannot buy twice.** The button on this screen only opens a review, and the screen says nothing is bought until then. In the design, the confirm button on the review locks on the first tap, and the order carries an ID so that a retry on a bad connection is treated as the same order.

## How I would know it is working

| What I would watch                                        | What it tells me                                                |
| --------------------------------------------------------- | --------------------------------------------------------------- |
| People who star a stock in their first visit              | Whether the list and the star are obvious                       |
| People who come back within a week                        | Whether Home answers "how am I doing?" well enough to return to |
| How often a session sees "Reconnecting", and for how long | Whether real networks are worse than I assumed                  |
| Searches that return nothing                              | What people expect to find that is not there                    |
| Taps on a term's explanation                              | Which words need rewriting on the page itself                   |

## What I would do next, in this order

1. **Put it in front of five people who have never invested.** Before writing anything else. Watch where they hesitate.
2. **Build the buy flow** above, starting with the failure cases.
3. **Price alerts** for watched stocks. The market moves while this user is asleep, and an alert is how the watchlist becomes useful at 1:00 in the morning.
4. **"Since you last looked."** Show what changed on the watchlist since the last visit, for the user who opens the app after the close.

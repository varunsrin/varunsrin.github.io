---
title: A Better Model for Valuing Startup Equity
description: Calculating the value of startup equity using an expected value model
date: 2022-05-23
tags: [startups, equity]
image: /assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/equity_calc_1.png
image_widths:
  valuation_table.png: 600
  probability_table.png: 600
  equity_calc_1.png: 600
  equity_calc_2.png: 300
  tax_table.png: 400
  equity_calc_3.png: 300
---

If you’re joining a startup and want a good financial outcome, there are two critical things to get right. Ensure that there is *some* probability of an IPO and that your stock won’t expire before it happens. Unfortunately, most equity advice is bad and distracts people from these two important points.

The most insidious advice is *"don't join a startup for the money."* It discourages people from joining startups or encourages them to treat their equity like a lottery ticket. Startups might pay lower salaries, but they're one of the best ways to [create wealth](http://www.paulgraham.com/wealth.html). You just need to be diligent about choosing a good one. 

Why is most advice about equity incorrect?  One reason is that feedback loops are long and often single-threaded. If someone tells you that a company will never be big, it may take years to prove them wrong. Another is that valuing startups is counter-intuitive, and people's first instincts tend to be incorrect.  

Here’s an example — let’s say you have options to buy 0.01% of a company’s stock. It costs $100,000 to exercise, and the last round from two years ago valued your company at $15B. How much are your options worth?  The most common answer — $1.4M minus taxes — is wrong.  

When investors buy shares at $15B, they do it because they believe the company's expected value is higher. Private valuations[^1] also don't update between rounds, and the market or business fundamentals may have changed significantly. Finally, good deals for investors aren’t always good for employees. Investors write many checks, but an employee can only work at one company at a time. An investor might equally prefer a 1% chance of $10B or a 10% chance of $1B, but an employee should pick the latter [^2].

## A first principles approach to valuing equity

A better way to value equity is to construct an expected value (EV) model.  Startups have a few common end states — going public, getting acquired for talent or product, or going out of business.  The EV is the sum of the **valuation x probability x ownership** for each outcome. Build your model by outlining the scenarios with approximate valuations for each: 

![Table of end states and valuations. Out of business: nothing. Acquisition (acquihire): 50% under last valuation. Acquisition (product): 100% over last valuation. IPO: median value of comparable public companies. IPO (strong): median value of top 5 comparable public companies.](/assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/valuation_table.png)

The acquisition outcomes in the table might seem pessimistic but remember that [overhang](https://avc.com/2010/10/employee-equity-the-liquidation-overhang/)  clauses require investors to get paid out first. Only a tiny handful of product acquisitions meaningfully increase the value of the stock for employees.

Probabilities are more nuanced and depend on the company. If you know angel investors or VCs in your market, you could ask them for advice. Asking the founders might also work if you have a direct line to them. All else failing, you can come up with your own estimates with these rough guidelines: 

![Table of end states and probabilities. Out of business: about 60% of funded startups fail without returning any money. Acquisition (acquihire): most likely if the team is under 25 people and primarily engineers. Acquisition (product): most likely if you have strong cash flow or increasing market share. IPO: uncommon, needs cashflow and formidable founders in a growing market. IPO (strong): very rare, requires exceptional circumstances.](/assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/probability_table.png)

IPO probabilities are tricky to estimate, but you can look to historical data as a starting point. Approximately [2.5%](https://www.angellist.com/blog/angellist-unicorn-rate) of seed-stage startups reach a $1B valuation, and many of them will go on to IPO. If the company is later-stage, has very unusually strong fundamentals or exceptional founders, the odds will be even better. 

Plug these numbers into [this spreadsheet](https://docs.google.com/spreadsheets/d/1tWmJ1Ut1gJuXbmsGQlivJ-sBTVHNONuZGFYa7sY4s3s/edit?usp=sharing) to get the expected value. Don’t forget to account for dilution, which happens at every round. The typical range is 10-30% dilution per round, depending on the public markets and how well the company is doing.  

![Spreadsheet of an example calculation. Outcomes: out of business $0 at 60% probability; acquihire $50M at 25%; acquisition $200M at 12%; IPO $5B at 2.9% with 3 raises remaining and 49% expected dilution; strong IPO $50B at 0.1% with 4 raises remaining and 59% expected dilution. Equity value in each outcome: $0, $250K, $1.0M, $12.8M and $102.4M. Inputs: 20% dilution per round, 0.50% ownership, $100M previous valuation. Expected value: $656,100.](/assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/equity_calc_1.png)

What surprises people is how much the expected value depends on the outliers. Everyone knows this conceptually, but it isn’t intuitive. A slight increase of 0.1% in the strong IPO column adds $130,000, while the same increase in the acquisition column adds less than $1,000.

People with offers from different industries will also be surprised by how much IPO valuations change by market. The five largest biotech companies have a median valuation of $300B. The five largest consumer tech companies are closer to $1.5T. If you work at a biotech, you’ll need 5x the amount of equity or be 5x more likely to IPO to match your consumer tech peers[^3]. 

If you’ve been following along, it should be clear that the only thing that matters is picking a company in a good market with a reasonable chance of going public.

## Don’t ignore the fine print

Startups are taking a long time to exit as private markets are more willing to fund them. The IPO timeline is close to 10 years and increasing steadily. This creates problems for employees whose equity might expire worthless before then. 

The most common equity structures are [restricted stock awards, stock options and restricted stock units (RSU’s)](https://github.com/jlevy/og-equity-compensation#how-equity-is-granted).  Both RSU’s and options come with an expiry clause, after which they are worth nothing. If you can’t early exercise, and you don’t believe that the company can IPO in that timeframe, you shouldn’t take the offer. 

Stock options usually have a 90-day exercise window. If you leave the company, you must exercise them and pay taxes. The more successful the startup, the more expensive this becomes. Employees who leave early or get fired lose most of their *vested stock options* because they cannot afford the cost of exercise.

Employees undervalue exercise windows and expiries during negotiation, encouraging companies to keep them short. [Some companies](https://github.com/holman/extended-exercise-windows) offer long windows because they believe it’s right that you share in the upside. These are the companies you should work for because they’ll treat you well when the hard times come. 

How should you model this? Calculate the date you will be forced to exercise which is your estimated departure date plus the exercise window. Then estimate the probability that the IPO doesn't happen before this date. Finally, multiply it by 80%[^4] and discount it from the value of your equity.

![Spreadsheet: expected value $656,100, expiry discount 8%, tax discount 0%, expected income $603,612.](/assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/equity_calc_2.png)

## Comparing different offers

Tax treatment has a big impact on the income you get to keep. Some options are more efficient and can save as much as 20%. Make sure you account for them when comparing offers. The table below provides approximations [^6] for tax rates which can be helpful in a pinch. It’s important to be clear that this isn’t financial advice; it’s a very rough heuristic. If you are going to take an offer at a startup, consider finding a good CPA. 

![Table of tax treatment by equity type. Restricted stock awards: long term capital gains, 35%. Exercised stock options: long term capital gains, 35%. Unexercised stock options: regular income tax, 50%*. RSUs: regular income tax, 55 to 65%*.](/assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/tax_table.png)

Restricted stock awards are usually cheap to buy and incur long-term capital gains. Stock options are efficient if early exercised; otherwise they are taxed as regular income. Both restricted stock and options may also benefit from QSBS[^5]. RSU’s are the least efficient because they are taxed before issuance. They may also have an AVG clause which means the number of shares vested reduces if the valuation increases. 

Finally, this percentage is applied as a discount on the expected value to get the expected income:

![Spreadsheet: expected value $656,100, expiry discount 8%, tax discount 50%, expected income $301,806.](/assets/posts/2022-05-23-a-better-model-for-valuing-startup-equity/equity_calc_3.png)

## Conclusion

Startups are a great way to build wealth *if* you’re willing to sweat the details and choose well.  It’s important to choose one that you’re genuinely excited about. But if you find yourself having many to choose from, this framework can help you find the one that may have the best economic outcome.

*Thanks to [Dan Romero](https://twitter.com/dwr), [Moh Almalkawi](https://twitter.com/moh), [Harj Taggar](https://twitter.com/harjtaggar), [Jesse Pollak](https://twitter.com/jessepollak/), [Charlie Harrington](https://twitter.com/whatrocks/), [Ryan Hoover](https://twitter.com/rrhoover/) and Nate Abbott for help with drafts.*

-----

[^1]: This is not the 409A valuation, which updates often but does a bad job of capturing a startup's potential. See [Squaring venture capital valuations with reality](https://www.sciencedirect.com/science/article/abs/pii/S0304405X19301692?via%3Dihub)

[^2]: See the [Kelly criterion](https://en.wikipedia.org/wiki/Kelly_criterion) for a formal statement of this argument.

[^3]:  As of may '22, the top 5 biotech are *J&J, Pfizer, Eli Lilly, Roche* and *AbbVie* and the top 5 consumer tech are *Apple, Microsoft, Google, Amazon* and *Tesla*. 

[^4]: The assumption is that you will only be able to exercise a small portion of your equity.

[^5]: [QSBS](https://carta.com/blog/qsbs/) is a moving target but might save you several million in taxes.

[^6]: Assuming that you were a California resident with $2.5M income, the effective long-term cap gains rate becomes 35% and the effective income rate is 50%.

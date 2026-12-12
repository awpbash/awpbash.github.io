---
title: "OpenDS"
description: "I started OpenDS to get better at data science by teaching it. I thought I’d start with something easy. Averages."
pubDate: "2026-07-12"
heroImage: "/projects/opends/flats.svg"
badge: "Open source · In progress"
stack: ["data"]
context: "experiment"
repo: "https://github.com/awpbash/OpenDS"
demo: "https://awpbash-open-ds.vercel.app/concepts/mean-median-mode"
---

Ask me how to calculate the mean and I’ll happily give you the formula. Ask me what to budget for an average three-room flat in Geylang and suddenly I have a lot of follow-up questions.

## Why I started OpenDS

I can nod along to a whole data science lecture and feel pretty good about myself. Then someone asks “Why?” twice and I’m back on page one.

I wanted a place where we could do that for each other. On [OpenDS](https://awpbash-open-ds.vercel.app/), you pick a concept, explain it in your own words and give someone else a chance to poke holes in it. My favourite kind of feedback is “Okay, but what happens if I change *this*?”

## The $10,000 question

I pulled six months of [HDB resale transactions](https://data.gov.sg/datasets/d_8b84c4ee58e3cfc0ece0d773c8ca6abc/view) and zoomed in on one town, one flat type and one month. In April 2026, 29 three-room flats changed hands in Geylang. The mean price was $447,433. **Twenty-two of the 29 flats sold for less than that.**

The odd bit is the gap. One flat sold for $445,000. The next one up went for $617,000. The mean sits in between, where nobody bought a flat at all.

Try moving the most expensive sale in the chart from $850,000 to **$1,140,000**. Before you do, which average do you reckon will go up by exactly $10,000?

The extra $290,000 gets split across 29 sales when you calculate the mean. The median is still the 15th flat in the queue, at $358,788. It has absolutely no idea what happened to flat number 29.

## Your turn

[Try the full lesson on averages](https://awpbash-open-ds.vercel.app/concepts/mean-median-mode). It’s still a draft, so if an explanation loses you, I’d love to know where. Or [explore the knowledge map](https://awpbash-open-ds.vercel.app/map) and pick something you think you could teach. That’s how I got myself into this mess.

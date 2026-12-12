---
title: "TinyWorld"
description: "Give TinyWorld two names and it draws the shortest connection it can find through shared schools, employers or events. We built it at a hackathon in Singapore."
pubDate: "2026-05-10"
heroImage: "/projects/tinyworld/people_graph.png"
badge: "TinyFish Hackathon"
stack: ["agents", "llm", "data"]
context: "hackathon"
repo: "https://github.com/awpbash/tinyworld"
tools: ["TinyFish", "NetworkX", "Wikidata"]
---

Our first two hackathon ideas died for the same reason. We’d start the demo, the browser agent would start clicking, and then we’d all stand there watching it think.

This was my first time building with autonomous browser agents. We tried a news scraper and a supply chain disruption map. By the time the agent got a few steps into a search, we’d spent minutes learning very little.

## The pitch that got a laugh

“Find out if you’re dating your cousin.”

That was how we pitched TinyWorld. What we could actually show was a path between two people through public information. Maybe they went to the same school. Maybe an adviser at one company had worked at the other.

![Two searches running side by side during our demo](/projects/tinyworld/search_both.png)

The interesting question for me was how often we could get away with **skipping the browser entirely**.

## Three ways to find a connection

For each person, we pulled together information from Wikipedia, Wikidata and public web results. A language model extracted schools, organisations, people and events. We turned those into a NetworkX graph and kept a copy in SQLite so we could reuse earlier searches.

Then we tried three things, in order.

1. Look for a shortest path in the graph we already had. A shared school or employer could give us an answer in milliseconds.
2. Expand each person’s neighbourhood with up to ten related people from Wikidata and try again.
3. If we were still stuck, ask the browser agent to look for shared events or mentions. Add any candidate connections to the graph and rerun the path search.

![The graph and the steps taken to find a connection](/projects/tinyworld/knowledge_graph.png)

The model extracts the relationships and summarises the result. NetworkX picks the path. That distinction matters because a perfectly good shortest-path algorithm can still give you a very silly answer if the model has mixed up two people with the same name.

## What the demo could establish

People started asking about using the graph for customer due diligence. The best question we got was how much of the relevant information was even public.

Two people turning up at the same event tells you almost nothing about how well they know each other. Plenty of real relationships leave no public trace at all. I’d treat a path as a lead for a person to check.

My favourite part of the whole thing was that the more people we looked up, the less often we needed the very browser agent we’d come to the hackathon to try.

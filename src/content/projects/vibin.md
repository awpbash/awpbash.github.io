---
title: "Vibin"
description: "I wanted to paste a video into a search box and find a café in Singapore that felt like it. I built the prototype solo for AI Engineering Singapore."
pubDate: "2026-05-09"
heroImage: "/projects/vibin/gingham.webp"
badge: "AI Engineering Singapore 2026"
stack: ["multimodal", "llm"]
context: "hackathon"
repo: "https://github.com/awpbash/Vibin"
demo: "https://vibin-one.vercel.app/"
---

“Somewhere with coffee” is easy. “Somewhere that feels like this video, preferably within walking distance” is a much more annoying thing to type into Google Maps.

So I tried using the video itself as the search.

## What does a place sound like?

I split the clip into frames and audio. For the frames, I ask for things you can point at first. A yellow umbrella. Hard shadows. Blue chairs. The audio gives me another set of clues, like the tempo of the music and what’s going on in the background.

I turn those observations into a description, then compare it with descriptions of nearby places built from photos and reviews. That gives me a shortlist. Whether you’d actually want to spend your Saturday there is a separate question.

## Same drink, different breakfast

The other thing I could do with that description was feed it back into a video model. The three silent cuts above are saved generations from the project. Keep an eye on the green drink. Now look at what happens to the tablecloth, the pastry and the toast.

That’s the bit I like about this demo. You can tell which details the model held onto and which ones it happily made up. I’d love to run a blind test where people pick the café first, then see whether the ranking agrees.

The [hackathon site](https://vibin-one.vercel.app/) still goes by **Viber**.

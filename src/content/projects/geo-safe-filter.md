---
title: "Geo-Safe-Filter"
description: "GeoGuessr taught me how much a bus stop can give away. At TikTok TechJam we built a mobile app to spot and blur location clues before you share a photo."
pubDate: "2025-07-12"
heroImage: "/projects/geo-safe-filter/image.png"
badge: "TikTok TechJam 2025"
stack: ["vision", "multimodal"]
context: "hackathon"
featured: true
repo: "https://github.com/awpbash/Geo-Safe-Filter"
tools: ["gemini"]
---

I play GeoGuessr for fun. A half-visible street sign, an HDB block number or even a flag in the corner can be enough to narrow down where someone took a photo.

The awkward part of building a filter for that is deciding how much to hide. Miss one useful clue and you’ve left the location in plain sight. Blur everything and you’ve ruined the photo.

![Examples of clues in GeoGuessr](/projects/geo-safe-filter/geoguessr.png)

## How it works

The React Native app sends the image to a Python and FastAPI backend. Gemini 2.5 Flash suggests which objects might give the location away. Grounding DINO finds their positions. OpenCV applies blur, mosaic or noise masking to those regions.

We also used GeoCLIP to show what a model could infer from the original image. The user can compare both versions and decide whether they’re happy to share the result.

#### Before & After

<div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
  <figure style="text-align: center;">
    <img src="/projects/geo-safe-filter/unblurred.jpg" alt="Original image with location clues" width="300" />
    <figcaption style="font-size: 0.85rem; color: gray;">Before: Location indicators visible</figcaption>
  </figure>
  <figure style="text-align: center;">
    <img src="/projects/geo-safe-filter/blurred.jpg" alt="Filtered image with clues redacted" width="300" />
    <figcaption style="font-size: 0.85rem; color: gray;">After: Sensitive elements redacted</figcaption>
  </figure>
</div>

## Project links

- **[GitHub Repository](https://github.com/awpbash/Geo-Safe-Filter)**

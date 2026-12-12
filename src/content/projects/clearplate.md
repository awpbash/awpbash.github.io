---
title: "ClearPlate"
description: "How much rice, veg and chicken curry did we throw away at lunch? We built ClearPlate to estimate the leftovers from a single tray photo."
pubDate: "2025-08-08"
heroImage: "/projects/clearplate/header.png"
badge: "EIC 2025 Merit"
stack: ["vision"]
context: "hackathon"
featured: true
repo: "https://github.com/awpbash/ClearPlate"
---

## Why we built it

We were RC4 students. At the dining hall tray return, you could watch lunch disappearing into the bin and still have no idea which part of the menu people were leaving behind.

A scale would give us the total weight. We wanted to know whether it was the rice, the vegetables or the chicken curry. That’s what we tried to get from a phone camera.

## How it works

Single image in, food-by-food waste estimate out. Four pieces:

- **SAMv2** for segmentation. We bootstrap the food regions with minimal manual labelling, because every menu change means new food types and we wanted the labelling step to take minutes, not hours.
- **YOLO11** detects the plate and a reference object in the frame (we use a coin) so we can scale pixel distances to real distances.
- **XGBoost on hand-crafted features** for monocular depth, which is what gives us a weight estimate. We tried full depth-estimation models early and the lift wasn't worth the latency or the deployment headache.
- **OpenCV + Gradio** for the post-processing and the demo frontend.

The end-to-end loop, from "scan a few plates of a new menu" to "model is ready to estimate waste on that menu," runs in under 30 minutes. That was the actual design constraint; if menu adaptation took a day, the dining hall would never use it.

## What we cut

The temptation in a hackathon is to overbuild every layer. We didn't. The classification model is intentionally simple, the depth model is XGBoost not a neural net, and the deployment is a single Docker container. None of those are the most accurate option on paper; all of them were the right call for a system that actually had to run on a dining-hall laptop with a webcam.

## Demo

![Demo](/projects/clearplate/demo.gif)

## Deployment

Containerised with Docker. Runs on-prem or in the cloud. Has a basic API hook for integrating with existing POS or inventory systems, though we never deployed it that far in practice.

---

## The Team

![Team Photo of the ClearPlate team](/projects/clearplate/team.png)

- [Don Han](https://www.linkedin.com/in/donhanyc/) – NUS Year 1 Business & Communications & New Media (DDP)
- [Ng Jun Wei (me!)](https://www.linkedin.com/in/jun-wei-ng-2b06b6251/) – NUS Year 3 Civil Engineering
- [Ryan Tan](https://www.linkedin.com/in/ryan-tan-yan-tong/) – NUS Year 3 Business & Business Analytics (DDP)
- [Teo Jia Xin](https://www.linkedin.com/in/teojiaxin/) – NUS Year 3 Environmental Engineering & Economics (DDP)

Thanks to our mentor [Dr Jovan Tan](https://www.linkedin.com/in/jovantan/) for the guidance, and to the RC4 staff and students who let us collect data off their dinner plates.

## Project Links

- **[GitHub Repository](https://github.com/awpbash/ClearPlate)**

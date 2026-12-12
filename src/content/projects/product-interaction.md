---
title: "Product Interaction"
description: "Did the shopper pick something up, put it back or just reach across the shelf? At Tictag I worked on telling those three things apart from a single CCTV feed."
pubDate: "2025-08-01"
heroImage: "/projects/product-interaction/header.png"
badge: "Tictag Internship"
stack: ["vision"]
context: "internship"
featured: true
---

### The bit that fooled us

A wrist can look like it’s inside a shelf when it’s actually hovering in front of it. Add another shopper walking past and the pose estimator can give you the wrong person’s wrist altogether.

During my internship I worked with Tictag’s engineering and product teams to turn that angled video into a record of who touched which part of a shelf and whether an item went in or out.

### How we checked a pickup

1. Detect each shopper. ViTPose gives us 17 keypoints per person, including their wrists, elbows and shoulders.
2. Measure how far each keypoint is from the centre of each shelf region. An XGBoost classifier uses those relative distances to predict which region the shopper might be reaching into.
3. Mask out the shopper’s body and compare the shelf before and after. This is where we check whether anything on the shelf actually changed.
4. Estimate depth with DPT. If a patch of background has become visible, that suggests someone took an item. A new object in front of it suggests the opposite.

### What broke

One minute of video could take **over six minutes on an NVIDIA A100**. We ran detection, pose estimation, segmentation and depth inference frame by frame. Real-time deployment was out of reach with that setup.

The trickier problem was how noise compounded. A jittery wrist went into the XGBoost classifier, a borderline call went to the depth estimator, and by the end we could be very sure about a pickup that never happened. We added rule-based checks between stages. Occlusion and crowding still tripped us up.

The cleanest fix was often a better-labelled corner case. That part of human-in-the-loop annotation made a lot more sense to me after this internship.

### Representative demo

The full system is internal to Tictag. This clip illustrates how we marked an interaction.

<img src="/projects/product-interaction/pid.gif" width="600" alt="Detection boxes and interaction labels over retail footage" />

### Models Used

- **Person Detection:** `PekingU/rtdetr_r50vd_coco_o365`
- **Pose Estimation:** `usyd-community/vitpose-plus-huge`
- **Segmentation:** `yolov11m-seg`
- **Depth Estimation:** `Intel/dpt-large`

---

### Built With

- Python, OpenCV
- ONNX Runtime
- XGBoost
- Hugging Face Transformers
- Tictag’s custom annotation and video processing platform

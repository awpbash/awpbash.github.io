---
title: "Qwen Squat Coach"
description: "I fine-tuned a vision-language model to read squat videos. Then I gave it joint angles and watched it get worse. This is an unfinished research experiment."
pubDate: "2026-03-19"
heroImage: "/projects/qwen-squat-coach/pose.svg"
badge: "MSc research · Prototype"
stack: ["vision", "multimodal", "fine-tuning"]
context: "research"
repo: "https://github.com/awpbash/Qwen-squat-SFT"
tools: ["Qwen2.5-VL", "LoRA", "MediaPipe"]
---

I thought the easy part would be telling how deep someone squatted. You can see their knees. You can measure an angle. Surely giving the model that number would help.

## I kept both answers

I fine-tuned Qwen2.5-VL-7B with LoRA to classify things like stance and depth. On 413 controlled test clips, macro F1 went from 0.130 with the base model to 0.327 after fine-tuning. That score gives each of the 12 labels equal weight.

Then I let the fine-tuned model answer twice. First it saw the video. On the second pass it also got measurements from MediaPipe. I saved the first answer, which turned out to be quite useful.

**On 53 clips the second answer scored better. On 144 it got worse. On 216 it made no difference.** Those counts compare F1 for each clip individually.

The biggest surprise was the 90-degree label. Its F1 fell from 0.575 to 0.077. For detecting a hold, the score actually improved. The [per-label results](https://github.com/awpbash/Qwen-squat-SFT/blob/master/thesis_figures/table3_per_label.md) are a much more interesting read than the average.

## Where I stopped

I wouldn’t take coaching advice from this yet. My suspicion is that the angle thresholds and the way the dataset labels depth disagree. I’d start by reviewing clips where a correct answer flipped, checking the landmarks by hand, then testing the thresholds on a separate validation set.

I also tried 70 clips filmed outside the controlled setup. Only three labels had positive examples there, so I’m treating that comparison as exploratory. The [experiment report](https://github.com/awpbash/Qwen-squat-SFT/blob/master/RESULTS_REPORT.md) has all seven runs and their limitations.

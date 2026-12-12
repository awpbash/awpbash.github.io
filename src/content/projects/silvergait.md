---
title: "SilverGait"
description: "Six of us built a phone-based mobility check for seniors in nine weeks. SilverGait placed second at the AI Innovation Challenge 2026."
pubDate: "2026-04-09"
heroImage: "/projects/silvergait/hero.png"
badge: "AI Innovation Challenge 2026"
stack: ["agents", "multimodal", "vision", "llm"]
context: "hackathon"
featured: true
repo: "https://github.com/awpbash/SilverGait"
tools: ["gemini", "langgraph", "elevenlabs"]
---

Nine weeks in, we were sitting on chairs in a meeting room at NUS, talking to a phone in Singlish. We were testing SilverGait on ourselves. The joint tracking caught the chair-stand timing, the scoring spat out a number, and someone laughed and said, “Wait, this actually works.”

## How it started

One of my teammates, a pharmacist at Singapore General Hospital, had seen how much clinical time goes into frailty assessments. He brought the idea to our team. Six of us, all NUS MSBA. How much of the assessment could we capture with a phone camera at home?

Healthcare in Singapore is personal to us. Our parents and grandparents use it. It was pretty easy to picture who’d be on the other side of that phone.

## What it does

A senior opens the app and is guided through the Short Physical Performance Battery (SPPB), which covers balance, a 4-metre walk and chair stands. The phone camera records each component. MoveNet extracts 2D keypoints on-device, and Gemini Vision evaluates the keypoint trajectories against the SPPB rubric to produce sub-scores in the 0 to 12 range. The system combines the SPPB result with Katz ADL and Clinical Frailty Scale inputs to assign a frailty tier.

If the tier changes (better or worse), the system auto-generates an updated care plan: an exercise plan tuned to the frailty level, a CBT-I sleep plan from the Sleep Agent, and a caregiver alert if the change is concerning. All explanation, follow-up, and Q&A goes through a chat agent that speaks English, Mandarin, Malay, or Tamil. The TTS uses an ElevenLabs voice clone of someone the senior already trusts (a son, daughter, regular caregiver), so the assistant sounds familiar.

## How it works

Two pipelines, intentionally split.

**Assessment.** MoveNet extracts the joint positions. Gemini Vision evaluates how they change over time against the SPPB rubric. A rule-based classifier then combines the result with Katz ADL and CFS to assign the frailty tier. A change in tier triggers care plan updates and caregiver alerts.

![Computer vision pipeline: pose extraction and SPPB scoring](/projects/silvergait/cv.png)

**Chat graph (1 to 5 LLM calls).** A Gemini 2.5 Flash orchestrator handles user messages and dispatches to sub-agents (Exercise, Sleep, Education, Monitoring, Progress Summary, Alert Caregiver) via function calling. Education uses a small RAG over peer-reviewed sources. A safety gate sits before any persistence step.

**Voice and language.** MERaLiON AudioLLM handles Singlish-accented STT, with Gemini as fallback for the other languages. ElevenLabs handles TTS and the caregiver voice cloning, with Gemini TTS as a fallback. The frontend (React 18 + Vite + Zustand + TS) is tuned for elderly users: 18px+ fonts, 48px+ touch targets, high-contrast palette, voice on every screen. Backend is FastAPI with async SQLAlchemy. LangGraph orchestrates both pipelines.

The voice cloning is a small detail in the architecture diagram and the entire UX in practice. The first time we played a cloned voice back, that was the moment the team understood what we were building was actually for someone, not just for the demo.

![Caregiver voice cloning and multilingual flow](/projects/silvergait/voice.png)

## What was hard

The biggest cost was clinical grounding. Every design choice had to map to a peer-reviewed source: why these SPPB cutoffs, why Katz ADL alongside CFS, why specific exercise prescriptions per frailty tier. The papers existed but were spread across decades of geriatrics literature. We ended up with 35+ citations behind specific architectural decisions.

The second was being a non-CS team. We are NUS MSBA students. Most of the time spent on the project was on SWE plumbing, async/await debugging, deployment, and getting the multimodal pipeline to behave consistently. Claude Code did a lot of the heavy lifting.

The shortcut we kept coming back to was “send the video to a vision model and ask for a frailty score.” But how would we explain that score to a clinician? We decided the vision model could evaluate individual movements against the rubric. The final classification had to follow rules we could point to.

## What we cut, and what we'd change

At one point we were designing an agent to decide when to run check-ins and which tools to call. Then we wrote down what it actually had to do. Run the check-in. If there’s an alert, notify the caregiver. That was it. We’d almost built an agent for an if statement.

The bigger thing I'd change next time is real wearables integration. We scoped it in early and dropped it for difficulty. Frailty signals like heart rate variability and gait asymmetry over weeks live in wearables data. The phone-camera assessment is point-in-time, and wearables would close the loop. I'd also start with a smaller multilingual scope. We did English, Mandarin, Malay, and Tamil with MERaLiON for Singlish. It worked, but each language added testing surface area we didn't have time to be thorough on.

## Outcome

2nd place at the NUS x Synapxe x IMDA AI Innovation Challenge 2026.

![The team with the winner's cheque at the AI Innovation Challenge 2026 finals](/projects/silvergait/team.jpg)

The thing that surprised me most was how varied the team's strengths were. I did the entire stack: backend, frontend, the Railway deployment, the API integrations. My teammates ran pitching, the clinical research, and the user study with seniors. Without their parts, the technical demo lands flat. Without my parts, the pitching team has nothing to demo. That's obvious in retrospect, and not obvious at all when you're 6 MSBA students staring at a competition brief.

Also: Claude Code is genuinely the reason a non-CS team ships a multimodal multilingual system in 9 weeks. I would not have written the FastAPI async + SQLAlchemy + LangGraph orchestration that fast on my own.

For the full clinical evidence base (35+ peer-reviewed citations), interactive LangGraph diagrams, and node-level architecture specs, see the [SilverGait documentation site](https://awpbash.github.io/SilverGait/). Specific deep-dives:

- [LangGraph pipelines](https://awpbash.github.io/SilverGait/langgraph-diagrams.html)
- [System architecture](https://awpbash.github.io/SilverGait/architecture.html)
- [Kinematics and SPPB scoring](https://awpbash.github.io/SilverGait/kinematics.html)
- [Clinical evidence base](https://awpbash.github.io/SilverGait/research.html)

Built with five teammates from the NUS MSBA cohort.

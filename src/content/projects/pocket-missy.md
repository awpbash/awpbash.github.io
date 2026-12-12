---
title: "Pocket Missy"
description: "We built a multilingual chat app so seniors and caregivers could look up prescriptions, vitals and care history together. Pocket Missy won the InterSystems Challenge at HealthHack 2025."
pubDate: "2025-07-01"
heroImage: "/projects/pocket-missy/pocketmissy1.png"
badge: "HealthHack 2025"
stack: ["rag", "llm"]
context: "hackathon"
featured: true
repo: "https://github.com/awpbash/healthhack"
tools: ["azure-openai", "intersystems-iris"]
---

One of the judges worked in elderly care. They tried the chatbot and went straight into questions about deployment. That’s the bit of HealthHack I remember best.

## Why we built it

A senior might have their prescriptions in one app, appointments in another and hospital records in a portal they rarely open. We wanted a caregiver to be able to ask a simple question like “How was this person sleeping last week?” without having to piece the answer together by hand.

## What's in it

- **One dashboard.** Vitals, diet, activity, and medical history pulled into a single view for both the senior and their care provider.
- **Ask Missy, the chatbot.** Multilingual, RAG-grounded against the user's own data. The senior asks "what was my blood pressure trend this month" in their own language and the model answers from their actual records, not from generic web content.
- **Proactive monitoring.** Wearable signals (falls, irregular heart rate, etc.) get auto-logged and surfaced before they need to be asked about.
- **Modes for the chatbot.** Symptom checker, medical summary, treatment recommendations, general health Q&A. Each one tunes the retrieval and the prompt for the kind of answer the user is asking for.

## How it works

1. User logs health data via sensors or manual input.
2. Data is chunked, embedded, and stored in IRIS with vector search.
3. When the user asks a question, vector search retrieves the relevant slices of their own record.
4. Retrieved context plus the question goes to Azure OpenAI, which produces the answer.

### Stack

- **Frontend:** React Native (TypeScript)
- **Backend:** Flask (Python)
- **Database:** InterSystems IRIS with vector search
- **Embeddings:** SentenceTransformer (`pritamdeka/S-PubMedBert-MS-MARCO`)
- **LLM:** Azure OpenAI

### System diagram

<img src="/projects/pocket-missy/pocketmissy1.png" width="100%" alt="System Architecture of Pocket Missy" />

## Demo

<div style="position: relative; padding-bottom: 56.25%; height: 0;">
  <iframe
    src="https://www.youtube.com/embed/7Qxpbz3fE30"
    title="Pocket Missy Demo"
    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"
    frameborder="0"
    allowfullscreen>
  </iframe>
</div>

## What was hard

This was my first real run at LLMs and prompt engineering, and the lessons came fast.

- **Prompting for medical contexts is different.** You're not trying to make the model sound impressive. You're trying to make it refuse to guess when it doesn't know, surface uncertainty in plain language, and never confidently say the wrong thing about a drug interaction. We rewrote the system prompt more times than I want to count.
- **IRIS locally was a setup story of its own.** Running the database on our hackathon laptops took non-trivial effort, and the embedding pipeline plus the RAG plus the Azure OpenAI call needed custom glue we had to write under time pressure.
- **Multilingual broke our prompt structure.** Switching languages didn't just mean translating output, it meant rethinking which medical terms to keep in English (drug names) and which to localise (symptom descriptions). Each language we added doubled the testing surface.



## The Team

<img src="/projects/pocket-missy/pocketmissy2.png" alt="Pocket Missy Team" width="100%" class="my-4 rounded-lg shadow-md" />

- [Allexis Yu](https://www.linkedin.com/in/allexis-yu-3018a6244/) – NUS Year 2 Business Analytics
- [Gerard Goh](https://www.linkedin.com/in/gerard-goh-ba888521b/) – NUS Year 2 Business Analytics
- [Lee Xin Yi](https://www.linkedin.com/in/xin-yi-lee-b600552b0/) – NUS Year 3 Medicine
- [Ng Jun Wei (me!)](https://www.linkedin.com/in/jun-wei-ng-2b06b6251/) – NUS Year 3 Civil Engineering
- [Ryan Tan](https://www.linkedin.com/in/ryan-tan-yan-tong/) – NUS Year 3 Business & Business Analytics (DDP)

Thanks to the organisers at NUS Yong Loo Lin School of Medicine, the GovTech judges, and the InterSystems sponsors.

## Links

- GitHub: [github.com/awpbash/healthhack](https://github.com/awpbash/healthhack)

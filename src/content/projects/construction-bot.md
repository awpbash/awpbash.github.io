---
title: "Construction Bot"
description: "It took an experienced engineer about 15 minutes to find the right contact for a pipe query. We built a search pilot for KTC that linked each answer to its source."
pubDate: "2025-08-01"
heroImage: "/projects/construction-bot/header.png"
badge: "Side Project"
stack: ["rag", "llm"]
context: "experiment"
repo: "https://github.com/awpbash/Construction_Bot"
tools: ["langchain", "openai", "azure"]
---

KTC had over 2 TB of project data in Autodesk Construction Cloud. Imagine being on site and trying to find which request for information covers a change to the slab thickness on level seven.

The bit the engineers cared about was being able to check the answer. If the bot couldn’t show them the page, they’d still have to dig through the folders themselves.

## What we built

We kept the index in sync with Autodesk Construction Cloud, used ChromaDB for retrieval and connected the results to an OpenAI model through LangChain. Each answer came with the page and passage it used.

![How the pilot retrieved source passages](/projects/construction-bot/vector.png)

## How it ended

The technical pilot worked. We didn’t close the project commercially. The people we demoed it to wanted to use it, but getting through the sales and procurement process was a different job, and I didn’t have the bandwidth to drive it.

## Project Links

- **[GitHub Repository](https://github.com/awpbash/Construction_Bot)**

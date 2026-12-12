---
title: "RetailMind"
description: "I was the sole engineer on a six-person team. In four weeks we built a way for a shop owner to ask a question, upload a CSV and train a model on their own sales data."
pubDate: "2026-04-19"
heroImage: "/projects/cs5224/landing.png"
badge: "CS5224 Cloud Computing"
stack: ["cloud", "mlops", "data", "llm"]
context: "coursework"
featured: true
repo: "https://github.com/awpbash/cs5224"
demo: "https://dquehu2ohxwqm.cloudfront.net/"
tools: ["aws", "bedrock", "cdk"]
---

Before this course I’d have told you, with a straight face, that scaling meant buying a bigger computer.

Then I had to figure out what to do with a training job that takes five minutes, might run twice this afternoon and might never run again.

We built RetailMind for CS5224 at NUS. My five teammates handled the user study, competitor research, pitch and QA. I built the app and the infrastructure.

## What a shop owner sees

Say you want to know which customers are about to stop buying. You can upload a CSV or start with one of four sample datasets. A chat assistant suggests a target column and features. You can check the data, change those choices and start training.

![From uploading a CSV to making a prediction](/projects/cs5224/userjourney.png)

The results page shows how the models scored and which features mattered. Bedrock writes a summary using those numbers. You can then run a prediction on a new customer.

![A trained model’s results and feature importance](/projects/cs5224/results.png)

## Why the app and the training job run separately

The web app spends most of its time doing small things like listing projects. A training job needs a much bigger set of dependencies and enough time to cross-validate several models. I didn’t want to keep a machine running all week in case someone clicked Train.

![RetailMind’s API and training paths on AWS](/projects/cs5224/architecture.png)

CloudFront serves the frontend. API Gateway and Lambda handle the short requests. When someone clicks Train, Step Functions coordinates data preparation, model selection, training and evaluation. The training container runs on Fargate and writes the winning model and leaderboard to S3. The frontend reads progress from DynamoDB.

I kept the infrastructure in seven CDK stacks. The annoying bit was passing the API and login settings back into the frontend build. I was still doing that by hand at the end of week four.

## Nineteen models, sort of

The README says nineteen. That’s how many the container knows how to train. Each job tries **at most eight**. I dropped SVM and KNN above 10,000 rows, and skipped the hyperparameter search at 50,000 rows and up.

On our demo datasets, XGBoost and LightGBM won a lot. Occasionally a much simpler model won on a small or oddly shaped dataset. That’s why I kept the leaderboard.

![The model catalogue and automatic selection settings](/projects/cs5224/models.png)

A run took one to five minutes on one vCPU and 2 GB of RAM. I estimated about $0.05 per job and **$5 to $12 a month** for the whole demo at our usage. The trade-off was waiting three to five seconds for a cold prediction while Lambda fetched the model from S3.

## Where it broke

Half my four weeks was learning where AWS hides the actual error message. Step Functions would give me `States.TaskFailed`, which is the AWS equivalent of “something broke somewhere, good luck.” Replaying the failed step with its original input was usually the quickest way to find out what happened.

![Response latency under load for the frontend and two API routes](/projects/cs5224/load-test.png)

The static frontend passed every load test. Listing sample datasets stayed under 420 ms even at the highest load. Listing a user’s projects started throttling at around 50 concurrent requests. We traced it to the Lambda concurrency limit on our demo account. I left it in the report.

![Test results for authentication, isolation and input validation](/projects/cs5224/securitytests.png)

We passed all five authentication checks, five of six isolation checks and two of six input validation checks. One rejected request returned a server error before it reached the permission check. I’d fix the request schemas and error handling first, then rerun the failed cases before considering a wider rollout.

## What I took away

I’d start the next design conversation with two questions. How often is someone actually going to run this thing? How long are they willing to wait?

If we had a steady queue of training jobs, I’d measure the cost of running a pool of workers. For a class demo with long stretches of nothing happening, starting a container on demand made sense. Worth the four weeks of CloudWatch hell.

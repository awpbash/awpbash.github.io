import { giantRobotsLabs } from "../giant-robots-labs";

// Plain-text copy of the CV page, used as Jun Wei's side of Hire or Nah.
// Keep in sync with src/pages/cv.astro when the CV changes.
export const MY_RESUME = `Jun Wei Ng. Data Scientist at GovTech Singapore.

Summary: Works directly with government teams to turn existing workflows into software. Sole product owner and engineer of GovSuite. Builds collaborative AI editors and reusable mobile maps and runs services on Google Cloud. Interested in forward deployed engineering, AI engineering and data science.

Experience
- ${giantRobotsLabs.title}, ${giantRobotsLabs.employer}, ${giantRobotsLabs.team}, ${giantRobotsLabs.dates}. ${giantRobotsLabs.work.map(item => item.description).join(" ")}
- AI Engineer Intern, Keppel Ltd, May 2026 to Aug 2026. Built an enterprise RAG proof of concept that cut fact-verification time by about 80% by tracing facts across revisions to source pages, figures and tables. Built OCR and retrieval pipelines on Azure AI Foundry, App Service, Blob Storage and Cosmos DB with GitHub Enterprise CI/CD.
- Data Science Intern, GovTech Multimodal Hub, Jan 2026 to May 2026. Shipped AI systems for government agencies. Turned 1,000+ hours of wildlife footage into searchable event clips. A configurable school incident detection prototype with MOE won Judges’ Choice at GovTech BUILD. Rat detection MLOps flywheel with RF-DETR and human-in-the-loop labelling. Smoking detection on public CCTV with a cascade detector, ByteTrack and ReID. Wildlife detection and species ID with D-FINE, SAM3, BioCLIP and Gemini reasoning. Vessel mooring compliance from drone imagery for MPA. Generative documents workflow turning PDFs into slides and infographics, shipped as a whole-of-government POC. NParks claims auto-approval with document extraction and a rules engine. Built frontend, backend and serverless deployment for each POC. AWS Lambda, S3 Vectors, Bedrock, GCP Cloud Run, Firestore, RunPod, Docker, DGX Spark.
- Data Scientist Intern, Tictag, Jun 2025 to Aug 2025. Retail analytics from in-store CCTV: region definition, shopper interaction detection, insights reports. Benchmarked vision and multimodal models (GroundingDINO, D-FINE, RF-DETR and others). Built a Hugging Face demo scoring service staff from face and audio. Pose-based action classification data flywheel. Camera calibration to floorplan heatmaps with NVIDIA DeepStream and monocular depth. A100 GPUs, Gradio.
- Undergraduate Teaching Assistant, CS2040 Data Structures and Algorithms (Java), NUS, Aug 2024 to Dec 2025. Weekly tutorials for 30 students. Honour Roll award.
- Climate Models Analytics Intern, DSTA, May 2024 to Aug 2024. Automated weather data retrieval with Selenium and APIs. Rainfall super-resolution with SRGAN and RDN. Deployed an offline Llama chatbot for meteorology experts.

Selected projects
- DIVA, Aug 2026 to present. Open-source document intelligence with schema-driven extraction, revision-aware retrieval and visual source attribution.
- RetailMind, Jan 2026 to Mar 2026. Built a natural-language AutoML interface for training and inference on AWS Step Functions, Fargate and Bedrock.

Education
- M.Sc. Business Analytics, National University of Singapore, Aug 2025 to Aug 2026. GPA 4.88/5.00. NUS Engineering Scholarship, DSO-AISG Incentive Award. Researched fine-tuning Qwen2.5-VL for exercise assessment.
- B.Eng. Civil Engineering, Highest Distinction, NUS, Aug 2022 to May 2025. GPA 4.67/5.00. Minors in Computer Science and Data Analytics. Dissertation: reinforcement learning for taxi rebalancing.

Certifications: Google Cloud Certified, Associate Cloud Engineer (ACE). AI Singapore, Foundations in AI.

Awards and leadership: EIC 2023 and 2025 Merit Award. NUS Outstanding Undergraduate Researcher Prize (group). IAHR-Singapore Hydraulics Medal. Dean's List. President, NUS Civil Engineering Club. AUA Youth Forum 2024 Best Presenter.

Skills: Python, TypeScript, JavaScript, Java, SQL, R, MATLAB. Gemini, MCP, tool calling, RAG, model evaluation, LoRA, PyTorch, TensorFlow, scikit-learn, XGBoost, OpenCV, LangChain. FastAPI, React, PostgreSQL. Docker, CI/CD, Azure, AWS, Google Cloud, Cloud Run, Git.`;

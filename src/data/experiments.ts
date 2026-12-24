import { getEntry } from "astro:content";
import { SIMMER_URL, TRAVELS_URL } from "../config";

const openDS = await getEntry("projects", "opends");
if (!openDS?.data.demo) throw new Error("Missing OpenDS lesson URL");
export const entries = [
  {
    kind: "chencharu", category: "3D",
    href: "https://chencharu.junwei.ng/",
    title: "Chencharu Acres",
    desc: "Would a higher floor clear the car park roof? I mapped the sale stacks at Chencharu Acres in Yishun so you can check the estimated view from two floors side by side.",
    summary: "Look out from a flat in Yishun, compare two floors and save your favourite views.",
    action: "Explore views",
    image: "/fun/chencharu-acres.jpg",
  },
  {
    kind: "berlayar", category: "3D",
    href: "https://berlayer.junwei.ng/",
    title: "Berlayar Rise",
    desc: "What can you see from the 10th floor versus the 30th? I mapped the blocks at Berlayar Rise so you can compare estimated views and shortlist available 4-room flats.",
    summary: "Check which 4-room flats are left and compare the view from different floors in 3D.",
    action: "Explore flats",
    image: "/fun/berlayar-rise.jpg",
  },
  {
    kind: "simmer", category: "3D",
    href: SIMMER_URL,
    title: "Simmer",
    desc: "I wanted to see how a dish comes together without scrolling past a whole blog post. Pick a recipe or paste a link, then scrub through the steps in 3D.",
    summary: "Scroll through a recipe in 3D, from the first ingredient to the last layer.",
    action: "Start cooking",
    image: "/fun/simmer.jpg",
  },
  {
    kind: "opends", category: "Data",
    href: openDS.data.demo,
    title: openDS.data.title,
    desc: "I started OpenDS to learn data science by teaching it. My first lesson was on averages. Then I looked at what people actually paid for an HDB flat.",
    summary: "I’m learning data science by teaching it. First up, what does an “average” HDB flat cost?",
    action: "Try the lesson",
    image: openDS.data.heroImage,
  },
  {
    kind: "chart", category: "Data",
    href: "/fun/benchmarks#charts",
    title: "Model benchmarks",
    desc: "Compare AI models on quality, cost, speed and latency. Rotate the 3D chart to see which models offer the best trade-offs.",
    summary: "Plot model quality against cost and speed.",
    action: "Explore charts",
  },
  {
    kind: "travels", category: "Maps",
    href: TRAVELS_URL,
    title: "Joon’s Travels",
    desc: "I built a map for the photos I take on trips. Pick a pin to see what was worth stopping for, or flip through the whole trip.",
    summary: "My travel photos, pinned to the places I took them. First stop, Germany.",
    action: "View trips",
    image: "/fun/travels.svg",
  },
  {
    kind: "printer", category: "AI",
    href: "/fun/hire-or-nah",
    title: "Hire or Nah",
    desc: "Paste a job description and let Jev decide whether I deserve the role. You can also bring your own job description and resume, or try it against ten real postings.",
    summary: "A job description, a résumé, and Jev’s verdict.",
    action: "Try the printer",
  },
  {
    kind: "map", category: "Maps",
    href: "/fun/sg-map",
    title: "Where should I go?",
    desc: "Ask for hawker food, somewhere to cry or a date spot with Wi-Fi. Jev shades the map based on where it thinks you should go.",
    summary: "Ask Jev where to go for supper at 2am.",
    action: "Open the map",
  },
];

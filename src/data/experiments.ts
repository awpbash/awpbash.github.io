import { getEntry } from "astro:content";
import { SIMMER_URL, TRAVELS_URL } from "../config";

const openDS = await getEntry("projects", "opends");
if (!openDS?.data.demo) throw new Error("Missing OpenDS lesson URL");
export const entries = [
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
  {
    kind: "circuit", category: "3D",
    href: "/fun/marina-bay",
    title: "A lap of Marina Bay",
    desc: "A lap timer I built for the Singapore street circuit. Follow the car around the course and compare the three sector splits.",
    summary: "Follow a simulated lap of the Singapore street circuit.",
    action: "Try the lap timer",
  },
];

// Every project on the site lives here. Add one by adding an entry:
// it gets a card on the home page and a page at /projects/<slug>.

export type Category = "health" | "robotics" | "ai" | "tools";
export type Status = "Live" | "Built" | "In progress" | "Planned" | "Case study";

export interface Section {
  heading: string;
  body?: string[];
  bullets?: string[];
}

export interface Project {
  slug: string;
  title: string;
  category: Category;
  status: Status;
  blurb: string;
  stack: string[];
  featured?: boolean;
  /** Key of an interactive tool rendered on the project page (see ProjectPage). */
  tool?: "race-week" | "meals" | "run-lift" | "dashboard";
  links?: { label: string; href: string }[];
  sections: Section[];
}

export const categoryLabels: Record<Category, string> = {
  health: "Health",
  robotics: "Robotics",
  ai: "AI",
  tools: "Tools",
};

export const projects: Project[] = [
  {
    slug: "race-prep",
    title: "Running & Race Prep",
    category: "health",
    status: "In progress",
    featured: true,
    tool: "race-week",
    blurb:
      "My half-marathon training week, made interactive. Change what happens (work runs late, a session gets missed) and see how I adjust the rest of the week, using my sub-90 goal as the case study.",
    stack: ["React", "TypeScript"],
    sections: [
      {
        heading: "The goal",
        body: [
          "A half marathon under 90 minutes, which means holding about 4:16 per kilometre for 21.1 km. My week has three key runs (a Sunday long run, Wednesday intervals and a Friday threshold run) with a day between each, plus four lifts alternating upper and lower body around them.",
        ],
      },
      {
        heading: "How I adjust when the week goes sideways",
        bullets: [
          "Quality moves a day, but it never stacks. If intervals slide to Thursday, Friday's threshold becomes an easy run.",
          "Intervals on dead legs are junk. If a lower-body day leaves my legs wrecked, the next upper-body day moves up and the run waits a day.",
          "A missed long run doesn't get crammed back in at full length. A shorter, easy run keeps some of the work; otherwise I move on.",
          "When work runs late, rest beats a rushed hard session. Missing one key session costs almost nothing.",
        ],
      },
      {
        heading: "What's next",
        body: [
          "Pulling my real weeks from Garmin through the Health Coach stack, so the planner starts from what I actually did instead of a sample week.",
        ],
      },
    ],
  },
  {
    slug: "health-coach",
    title: "Health Coach (MCP)",
    category: "health",
    status: "Built",
    blurb:
      "Self-hosted servers that let Claude read my Garmin and intervals.icu data, so I can ask about training and recovery and get answers from my real numbers.",
    stack: ["Docker", "Python", "MCP", "Garmin Connect", "intervals.icu"],
    sections: [
      {
        heading: "What it does",
        body: [
          "I ask Claude things like \"am I ready for intervals today?\" or \"did heavy leg days hurt my next-day runs?\" and it answers from my own data: training load, HRV, sleep, Training Readiness and race predictions. There's no API key and no per-question cost; Claude does the reasoning and my servers only provide the data.",
        ],
      },
      {
        heading: "How it's built",
        bullets: [
          "Two Model Context Protocol (MCP) servers in Docker Compose: one for intervals.icu (training load, fitness and fatigue, wellness, activities) and one for Garmin Connect (readiness, Body Battery, HRV status, sleep stages, VO2 max).",
          "Garmin syncs to intervals.icu through its official integration, so most analysis doesn't depend on the unofficial Garmin API.",
          "Both servers are published on 127.0.0.1 only; the Garmin server also requires a bearer token. Secrets stay in a git-ignored .env and Garmin keeps only login tokens, in a Docker volume.",
          "Images are built from pinned commits with the projects' own lockfiles, and run as a non-root user.",
          "A Claude Project holds my goals and tells Claude which tool to use for what, so every chat starts with that context.",
        ],
      },
      {
        heading: "What's next",
        body: [
          "Exposing it behind a Cloudflare Tunnel with a login, so I can ask from my phone too.",
        ],
      },
    ],
  },
  {
    slug: "training-dashboard",
    title: "Training Dashboard",
    category: "health",
    status: "Live",
    tool: "dashboard",
    blurb:
      "Training load, running volume, resting heart rate, HRV and sleep on one page. Load your own Apple Health export: it's read in your browser and never uploaded.",
    stack: ["React", "TypeScript", "Web Workers", "SVG"],
    sections: [
      {
        heading: "How it works",
        bullets: [
          "The Apple Health export is a zip with an XML file that can run past a gigabyte. A Web Worker streams it, unzipping and scanning on the fly, so it never has to fit in memory, and keeps only resting heart rate, HRV, VO2 max, sleep stages and workouts.",
          "Nothing leaves the browser. A compact summary is saved locally so the page loads instantly next time, and \"Forget my data\" clears it.",
          "Training load is TRIMP: minutes weighted by how far heart rate sits between resting and max, so hard minutes count for more. Resting and max heart rate come from your own data.",
          "The load ratio compares the last 7 days with the average week of the last 4: a quick read on whether training is ramping up faster than usual.",
          "Days follow the time zone you pick, which matters if you travel: the export stamps everything in the phone's current time zone.",
        ],
      },
      {
        heading: "What's next",
        body: [
          "A Garmin reader. The data model is source-agnostic, so the Forerunner 570's data (through the Health Coach stack) can drop in without touching the charts. HRV will start a new baseline: Apple reports SDNN and Garmin RMSSD, which aren't comparable.",
        ],
      },
    ],
  },
  {
    slug: "run-lift-planner",
    title: "Run + Lift Planner",
    category: "health",
    status: "Live",
    tool: "run-lift",
    blurb:
      "Tell it your long-run day, your hard runs, how many lifts you want and which days are busy. It lays out a week where hard runs and leg days don't collide, and says why each day is where it is.",
    stack: ["React", "TypeScript"],
    sections: [
      {
        heading: "The rules it follows",
        bullets: [
          "The long run goes on your day, or the closest free day if that one's busy.",
          "Intervals and threshold go as far from the other hard runs as possible, with at least a day between them.",
          "Lower-body days are never back to back, and never the day right after the long run.",
          "Upper-body days fill the gaps, because they leave the legs alone.",
          "Easy runs take the free days that remain, and double up with an upper-body day when the week is full.",
          "If something doesn't fit, it says so instead of quietly breaking a rule.",
        ],
      },
      {
        heading: "Where the rules come from",
        body: [
          "They're the rules behind my own week: long run Sunday, intervals Wednesday, threshold Friday, upper body Monday and Thursday, lower body Tuesday and Saturday. With the default settings, the planner rebuilds exactly that week.",
        ],
      },
    ],
  },
  {
    slug: "training-meals",
    title: "Meals for Training Days",
    category: "health",
    status: "Live",
    tool: "meals",
    blurb:
      "What can I make tonight? Pick what you have, how much time you've got and whether it's before or after a run, and get a couple of meals I actually eat.",
    stack: ["React", "TypeScript"],
    sections: [
      {
        heading: "Why it's simple",
        body: [
          "What I eat is built from a short list of staples: Greek yogurt, chicken breast, ground beef and salmon for protein; oats, rice, pasta, potatoes, sweet potatoes and bread for carbs. Every meal here is one protein plus one carb plus basics I always have, so the question is never \"what's the recipe\" but \"what can I put together with what's left and the time I've got\".",
        ],
      },
      {
        heading: "How it picks",
        bullets: [
          "Only meals whose protein and carb you have, that fit your time.",
          "Before a run, it leans light (yogurt and oats); after a run, carb-heavy plates like rice and pasta bowls come first.",
          "Fastest options first, three at a time.",
        ],
      },
    ],
  },
  {
    slug: "drone-hotspot-detection",
    title: "Hotspot Detection for Drones",
    category: "robotics",
    status: "Case study",
    blurb:
      "Real-time heat-anomaly detection for wildfire monitoring, fusing thermal and RGB imagery with a YOLO11 pipeline.",
    stack: ["Python", "OpenCV", "YOLO11", "PyTorch"],
    sections: [
      {
        heading: "Overview",
        body: [
          "A real-time hotspot detection system for UAVs that combines thermal and RGB imagery with deep learning. It's designed for wildfire monitoring: robust preprocessing feeds a YOLO11-based vision pipeline that detects heat anomalies in flight.",
        ],
      },
      { heading: "Work involved", bullets: ["Image preprocessing for thermal and RGB inputs", "Dataset annotation", "Training and tuning the YOLO11 detector"] },
    ],
  },
  {
    slug: "multi-drone-feature-matching",
    title: "Multi-Drone Feature Matching",
    category: "robotics",
    status: "Case study",
    blurb: "SuperPoint and SuperGlue matching across drones and viewpoints for object re-identification.",
    stack: ["Python", "OpenCV", "SuperPoint", "SuperGlue"],
    sections: [
      {
        heading: "Overview",
        body: [
          "A scalable feature-matching pipeline that uses SuperPoint and SuperGlue for robust keypoint detection across multiple drones and viewpoints, enabling object re-identification in dynamic aerial scenes.",
        ],
      },
    ],
  },
  {
    slug: "lane-detection",
    title: "Real-Time Lane Detection",
    category: "robotics",
    status: "Case study",
    blurb: "Classical-vision lane detection with Canny edges and Hough transforms, tuned for low latency.",
    stack: ["C++", "OpenCV"],
    sections: [
      {
        heading: "Overview",
        body: [
          "A real-time lane detection system built with classical techniques (Canny edge detection and the Hough transform) for autonomous driving simulations, with a focus on performance and low-latency detection.",
        ],
      },
    ],
  },
  {
    slug: "alfworld-occupant-inference",
    title: "LLM Occupant Inference",
    category: "ai",
    status: "Case study",
    blurb: "A DSPy agent that explores ALFWorld homes and infers who lives there from the objects it finds.",
    stack: ["Python", "DSPy", "LLMs"],
    sections: [
      {
        heading: "Overview",
        body: [
          "An agent built with DSPy and large language models that explores virtual homes in ALFWorld and infers occupant roles from the objects present. Chain-of-thought reasoning and memory buffers help it generalize to new environments, zero-shot.",
        ],
      },
    ],
  },
  {
    slug: "ai-vs-real",
    title: "AI vs Real Imagery",
    category: "ai",
    status: "Case study",
    blurb: "Structural, frequency and contour analysis to tell generated images from real ones.",
    stack: ["Python", "OpenCV", "Fourier analysis"],
    sections: [
      {
        heading: "Overview",
        body: [
          "A comparative analysis of AI-generated and real images using structural, frequency-domain and contour-based techniques, with interpretable pipelines for spotting subtle generative artifacts.",
        ],
      },
    ],
  },
  {
    slug: "kiwi",
    title: "Kiwi",
    category: "tools",
    status: "Case study",
    blurb: "A Chrome extension that highlights allergens on grocery product pages, filtered to your own profile.",
    stack: ["JavaScript", "React", "Chrome APIs"],
    sections: [
      {
        heading: "Overview",
        body: [
          "A personalized Chrome extension that finds and highlights allergens on grocery product pages, using live page scraping and user-specific filters, to make shopping easier for people with dietary restrictions.",
        ],
      },
    ],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

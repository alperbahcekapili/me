import falLogo from '../assets/fal_logo.svg';
import aselsanLogo from '../assets/aselsan.svg';
import nokiaLogo from '../assets/nokia.svg';
import academicImg from '../assets/grid/academic.jpg';
import paperImg from '../assets/grid/paper.jpeg';
import rayTracerImg from '../assets/grid/ray_tracer.jpg';
import talksImg from '../assets/grid/talks.jpg';

/**
 * Compact closed-loop scenic circuit (radius ~22-25m) so multiple stations and paths
 * are clearly visible together at a single glance from the elevated overhead camera.
 */
export const CIRCUIT_POINTS = [
  [0, -21],
  [13, -19],
  [22, -10],
  [24, 3],
  [20, 15],
  [10, 22],
  [-4, 23],
  [-16, 18],
  [-23, 6],
  [-21, -10],
  [-12, -19],
];

/**
 * Compact central start spur connecting the inner courtyard to the north plaza (fal.ai).
 */
export const BOULEVARD_POINTS = [
  [0, 11],
  [0, 2],
  [0, -9],
  [0, -21],
];

/**
 * All 7 interactive experience stations arranged tightly around the architectural paper circuit.
 * `position` is the drive-in floorplan trigger pad [x, z].
 * `monumentPosition` is the architectural maquette sculpture [x, z] just outside the pad.
 */
export const WORLD_EXPERIENCES = [
  {
    id: 'fal',
    order: 1,
    shortLabel: 'fal.ai',
    category: 'Current Role',
    title: 'fal.ai',
    role: 'Applied Machine Learning Engineer',
    date: 'June 2026 – Present',
    location: 'Generative AI Infrastructure',
    accentColor: '#C4161C',
    logo: falLogo,
    position: [0, -21],
    monumentPosition: [0, -29],
    triggerRadius: 6.4,
    summary:
      'Developing ultra-fast Generative AI inference pipelines and production generative media systems at scale.',
    highlights: [
      'Low-latency inference optimization for generative image, video & multimodal models',
      'End-to-end production ML pipelines powering developer-facing generative APIs',
      'Bridging cutting-edge diffusion & vision research with real-time serving',
    ],
    links: [
      { label: 'Visit fal.ai', href: 'https://fal.ai', external: true },
    ],
  },
  {
    id: 'nokia',
    order: 2,
    shortLabel: 'Nokia',
    category: 'Industry Experience',
    title: 'Nokia',
    role: 'Software Developer • GenAI & RAG',
    date: 'Jul 2023 – Nov 2024 & Sep 2025 – Jun 2026',
    location: 'Enterprise & Telecom AI',
    accentColor: '#161513',
    logo: nokiaLogo,
    position: [22, -10],
    monumentPosition: [29.5, -13.5],
    triggerRadius: 6.4,
    summary:
      'Built Generative AI and Retrieval-Augmented Generation (RAG) solutions for enterprise platforms and telecommunication workflows across two tenures.',
    highlights: [
      'Designed retrieval-augmented LLM pipelines over complex technical & telecom knowledge bases',
      'Shipped production software integrating GenAI assistants into enterprise engineering workflows',
      'Focused on retrieval precision, evaluation, and scalable backend services',
    ],
    links: [],
  },
  {
    id: 'aselsan',
    order: 3,
    shortLabel: 'Aselsan',
    category: 'Industry Experience',
    title: 'Aselsan',
    role: 'Computer Vision Engineer',
    date: 'Nov 2024 – Sep 2025',
    location: 'Defense & Real-Time CV',
    accentColor: '#161513',
    logo: aselsanLogo,
    position: [20, 15],
    monumentPosition: [27.5, 19.5],
    triggerRadius: 6.4,
    summary:
      'Engineered real-time defense computer vision systems covering multi-target tracking, object detection, and optical image enhancement.',
    highlights: [
      'Multi-target tracking & robust object detection under challenging visual conditions',
      'Real-time image enhancement pipelines tuned for low-latency deployment',
      'Applied deep learning and classical vision algorithms on demanding sensor streams',
    ],
    links: [],
  },
  {
    id: 'metu',
    order: 4,
    shortLabel: 'METU MSc',
    category: 'Education',
    title: 'Middle East Technical University',
    role: 'MSc in Computer Engineering (GPA 4.00)',
    date: 'Sep 2023 – Aug 2026',
    location: 'Ankara, Türkiye • Advisor: Assoc. Prof. Dr. Emre Akbaş',
    accentColor: '#161513',
    image: academicImg,
    position: [6, 22.5],
    monumentPosition: [8.5, 30.5],
    triggerRadius: 6.4,
    summary:
      'Completed Master of Science with Thesis in Computer Engineering with a 4.00 coursework GPA, specializing in Deep Learning, Computer Vision, Generative Models, and Few-Shot Medical AI.',
    courses: [
      { title: 'CENG 501 Deep Learning', meta: 'Fall 2023–24' },
      { title: 'CENG 570 Computational Geometry', meta: 'Fall 2023–24' },
      { title: 'CENG 502 Advanced Deep Learning', meta: 'Spring 2023–24' },
      { title: 'CENG 590 Research Methods & Ethics', meta: 'Spring 2023–24' },
      { title: 'CENG 796 Deep Generative Models', meta: 'Spring 2023–24' },
      { title: 'CENG 795 Advanced Ray Tracing', meta: 'Fall 2024–25' },
      { title: 'CENG 596 Information Retrieval', meta: 'Spring 2024–25' },
    ],
    links: [
      {
        label: 'Research Group (METU)',
        href: 'https://user.ceng.metu.edu.tr/~emre/research-group.html',
        external: true,
      },
    ],
  },
  {
    id: 'research',
    order: 5,
    shortLabel: 'Research',
    category: 'Publications & Scholar',
    title: 'Medical AI & Few-Shot Research',
    role: '12 Citations • h-index 2 • i10-index 1',
    date: '2025 – 2026',
    location: 'Google Scholar & METU Thesis Archive',
    accentColor: '#161513',
    image: paperImg,
    position: [-16, 18],
    monumentPosition: [-22, 24.5],
    triggerRadius: 6.4,
    summary:
      'Researching few-shot adaptation of vision-language foundation models (BiomedCLIP) and digital histopathology tumor grade segmentation.',
    papers: [
      {
        title:
          'ConWise-FT: Enhancing Few-Shot Learning Through Contrastive Projection Tuning and Post-Training Weight Ensembling',
        venue: 'METU MSc Thesis (2026) • MIDL 2027 code released',
        citations: 'Thesis',
      },
      {
        title:
          'Colorectal cancer tumor grade segmentation: A new dataset and baseline results',
        venue: 'Heliyon 11(4), 2025',
        citations: '10 citations',
      },
      {
        title:
          'Colorectal Cancer Tumor Grade Segmentation in Digital Histopathology Images: from GIGA to Mini Challenge',
        venue: 'IEEE ICIP Workshops (ICIPW), 2025 • First Author',
        citations: '2 citations',
      },
    ],
    links: [
      {
        label: 'Google Scholar',
        href: 'https://scholar.google.com/citations?user=jJjKReQAAAAJ&hl=en',
        external: true,
      },
      {
        label: 'ConWise-FT Repo',
        href: 'https://github.com/alperbahcekapili/conwise-ft-midl2027',
        external: true,
      },
    ],
  },
  {
    id: 'startups',
    order: 6,
    shortLabel: 'Journey',
    category: 'Startups & Foundations',
    title: 'Startups & Earlier Journey',
    role: 'Founder, Research Intern, TA & Engineering Intern',
    date: '2021 – Present',
    location: 'Ankara, Türkiye',
    accentColor: '#161513',
    position: [-23, 2],
    monumentPosition: [-31.5, 2.5],
    triggerRadius: 6.4,
    summary:
      'From founding an award-winning offensive-security startup to early research and systems internships across defense, ML, and web engineering.',
    timeline: [
      {
        place: 'Agesec',
        role: 'Founder / Dev',
        date: 'Startup',
        desc: 'Autonomous offensive security platform. Awarded in the YFYI competition.',
      },
      {
        place: 'Kodland',
        role: 'Python Tutor',
        date: 'Mar 2023 – Jul 2023',
        desc: 'Taught Python programming fundamentals to young learners.',
      },
      {
        place: 'TOBB ETU (STAR)',
        role: 'Research Intern & C TA',
        date: '2021 – 2023',
        desc: 'Social-media stance detection crawling/NLP pipeline & C Programming TA.',
      },
      {
        place: 'Kuartis',
        role: 'ML Intern',
        date: 'Sep 2022 – Dec 2022',
        desc: 'Neural network quantization and federated learning.',
      },
      {
        place: 'Zenam & HAVELSAN',
        role: 'SWE Internships',
        date: '2021 – 2022',
        desc: 'Full-stack .NET/Angular web development & Digital Twin proof-of-concept.',
      },
    ],
    links: [
      {
        label: 'GitHub Profile',
        href: 'https://github.com/alperbahcekapili',
        external: true,
      },
    ],
  },
  {
    id: 'projects',
    order: 7,
    shortLabel: 'Projects & Talks',
    category: 'Builds, Keynotes & Writing',
    title: 'Projects, Talks & Writings',
    role: 'Graphics, Generative AI Guides & University Keynotes',
    date: 'Ongoing',
    location: 'Open Source & Community',
    accentColor: '#161513',
    image: rayTracerImg,
    secondaryImage: talksImg,
    position: [-19, -14],
    monumentPosition: [-26, -19.5],
    triggerRadius: 6.4,
    summary:
      'Hands-on graphics engines, deep generative model technical guides, university keynotes, and personal writings.',
    highlights: [
      'C++ 3D Ray Tracer — Physically-based rendering engine built from scratch (CENG 795)',
      'Yapay Zekanın Çağında Olmak — Atılım University IEEE Keynote',
      'CodeTheFuture MiniCamp — Interactive technical slide deck',
      'Diffusion Models Guide — Deep Generative Models topic summary',
    ],
    links: [
      { label: 'Atılım IEEE Keynote', href: '/atilim-ieee', external: false },
      { label: 'CodeTheFuture Deck', href: '/presentation', external: false },
      { label: 'Writings', href: '/writings', external: false },
      {
        label: 'C++ Ray Tracer',
        href: 'https://github.com/alperbahcekapili/Advanced-Ray-Tracing',
        external: true,
      },
      {
        label: 'Diffusion Guide',
        href: 'https://github.com/alperbahcekapili/deep-generative-models-topic-summaries/blob/main/diffusion_models.md',
        external: true,
      },
    ],
  },
];

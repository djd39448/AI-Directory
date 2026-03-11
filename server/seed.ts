import { storage } from "./storage";
import { db } from "./db";
import { categories, tools } from "@shared/schema";
import { eq, isNull } from "drizzle-orm";
import { scrapeWebsite } from "./scraper";

const seedCategories = [
  { name: "Text & Writing", slug: "text-writing", description: "AI tools for content creation, copywriting, and text generation", icon: "✍️" },
  { name: "Image & Design", slug: "image-design", description: "AI-powered image generation, editing, and design tools", icon: "🎨" },
  { name: "Code & Development", slug: "code-development", description: "AI coding assistants, code generation, and development tools", icon: "💻" },
  { name: "Audio & Music", slug: "audio-music", description: "AI tools for audio processing, music generation, and voice synthesis", icon: "🎵" },
  { name: "Video", slug: "video", description: "AI-powered video creation, editing, and enhancement tools", icon: "🎬" },
  { name: "Data & Analytics", slug: "data-analytics", description: "AI tools for data analysis, visualization, and insights", icon: "📊" },
  { name: "Productivity", slug: "productivity", description: "AI tools to boost productivity and automate workflows", icon: "⚡" },
  { name: "Marketing", slug: "marketing", description: "AI-powered marketing, SEO, and growth tools", icon: "📈" },
  { name: "Chatbots", slug: "chatbots", description: "AI chatbots and conversational AI platforms", icon: "💬" },
  { name: "Education", slug: "education", description: "AI tools for learning, tutoring, and educational content", icon: "📚" },
  { name: "AI Agents", slug: "ai-agents", description: "Autonomous AI agents that can browse, act, and complete tasks independently", icon: "🤖" },
  { name: "Agent Frameworks", slug: "agent-frameworks", description: "Libraries and frameworks for building, orchestrating, and deploying AI agents", icon: "🧩" },
];

const seedTools = [
  {
    name: "ChatGPT",
    slug: "chatgpt",
    shortDescription: "Advanced AI chatbot for conversation, writing, analysis, and coding assistance.",
    description: "ChatGPT is an AI-powered chatbot developed by OpenAI. It uses large language models to engage in conversational dialogue, answer questions, write content, debug code, and assist with a wide range of tasks. With GPT-4 Turbo, it offers enhanced reasoning, longer context windows, and multimodal capabilities including image understanding.\n\nChatGPT is widely used by millions of people worldwide for everything from drafting emails to complex problem-solving.",
    websiteUrl: "https://chat.openai.com",
    categorySlug: "chatbots",
    pricing: "Freemium",
    platforms: ["Web", "iOS", "Android", "API"],
    useCases: ["Writing", "Coding", "Research", "Analysis", "Education"],
    features: ["Natural language conversations", "Code generation and debugging", "Image understanding (GPT-4)", "Plugin ecosystem", "Custom GPTs", "File upload and analysis"],
    isFeatured: true,
    rating: 95,
  },
  {
    name: "Midjourney",
    slug: "midjourney",
    shortDescription: "AI image generator creating stunning artwork from text prompts.",
    description: "Midjourney is an AI image generation tool that creates high-quality, artistic images from text descriptions. Known for its exceptional aesthetic quality and artistic style, Midjourney is widely used by designers, artists, and content creators.\n\nThe tool operates through Discord and offers various aspect ratios, styles, and customization options. Version 6 brings improved prompt understanding and photorealistic capabilities.",
    websiteUrl: "https://midjourney.com",
    categorySlug: "image-design",
    pricing: "Paid",
    platforms: ["Web", "Discord"],
    useCases: ["Art Creation", "Design", "Concept Art", "Marketing Visuals", "Social Media"],
    features: ["Text-to-image generation", "Style customization", "Upscaling and variations", "Pan and zoom", "Blend multiple images", "Consistent characters"],
    isFeatured: true,
    rating: 93,
  },
  {
    name: "GitHub Copilot",
    slug: "github-copilot",
    shortDescription: "AI pair programmer that helps you write code faster with intelligent suggestions.",
    description: "GitHub Copilot is an AI-powered code completion tool developed by GitHub and OpenAI. It integrates directly into popular code editors like VS Code, JetBrains, and Neovim, providing real-time code suggestions as you type.\n\nCopilot understands context from your codebase, comments, and function signatures to generate relevant code snippets, entire functions, and even complex algorithms across dozens of programming languages.",
    websiteUrl: "https://github.com/features/copilot",
    categorySlug: "code-development",
    pricing: "Paid",
    platforms: ["VS Code", "JetBrains", "Neovim", "CLI"],
    useCases: ["Code Completion", "Code Generation", "Documentation", "Testing", "Refactoring"],
    features: ["Real-time code suggestions", "Multi-language support", "Chat interface", "Code explanation", "Test generation", "Security vulnerability detection"],
    isFeatured: true,
    rating: 92,
  },
  {
    name: "Jasper",
    slug: "jasper",
    shortDescription: "AI content platform for marketing teams to create on-brand content at scale.",
    description: "Jasper is an AI content creation platform designed for marketing teams. It helps generate blog posts, social media content, ad copy, emails, and more while maintaining brand voice consistency.\n\nWith templates, campaigns, and team collaboration features, Jasper streamlines the entire content creation workflow from ideation to publication.",
    websiteUrl: "https://jasper.ai",
    categorySlug: "text-writing",
    pricing: "Paid",
    platforms: ["Web", "Chrome Extension", "API"],
    useCases: ["Blog Writing", "Ad Copy", "Social Media", "Email Marketing", "SEO Content"],
    features: ["Brand voice customization", "50+ content templates", "Campaign management", "SEO optimization", "Team collaboration", "Chrome extension"],
    isFeatured: true,
    rating: 88,
  },
  {
    name: "DALL-E 3",
    slug: "dall-e-3",
    shortDescription: "OpenAI's latest image generation model with exceptional prompt understanding.",
    description: "DALL-E 3 is OpenAI's most advanced image generation model, integrated directly into ChatGPT. It excels at understanding complex and detailed prompts, producing high-quality images that closely match descriptions.\n\nUnlike previous versions, DALL-E 3 handles text rendering, spatial relationships, and nuanced artistic styles with remarkable accuracy.",
    websiteUrl: "https://openai.com/dall-e-3",
    categorySlug: "image-design",
    pricing: "Freemium",
    platforms: ["Web", "API", "ChatGPT"],
    useCases: ["Image Generation", "Illustration", "Marketing", "Social Media", "Presentations"],
    features: ["Text-to-image generation", "Excellent text rendering", "ChatGPT integration", "Safety features", "API access", "High resolution output"],
    isFeatured: true,
    rating: 90,
  },
  {
    name: "Claude",
    slug: "claude",
    shortDescription: "Anthropic's AI assistant focused on safety, helpfulness, and long-form analysis.",
    description: "Claude is an AI assistant developed by Anthropic, designed with a focus on being helpful, harmless, and honest. It excels at long-form content analysis, nuanced writing, and complex reasoning tasks.\n\nWith a 200K token context window, Claude can process entire books, codebases, and large documents in a single conversation, making it ideal for research and analysis.",
    websiteUrl: "https://claude.ai",
    categorySlug: "chatbots",
    pricing: "Freemium",
    platforms: ["Web", "iOS", "Android", "API"],
    useCases: ["Research", "Writing", "Analysis", "Coding", "Summarization"],
    features: ["200K token context window", "Document analysis", "Code generation", "Artifacts for rich content", "Vision capabilities", "Constitutional AI safety"],
    isFeatured: true,
    rating: 94,
  },
  {
    name: "Cursor",
    slug: "cursor",
    shortDescription: "AI-first code editor that helps you build software faster with intelligent features.",
    description: "Cursor is an AI-powered code editor built on top of VS Code. It provides intelligent code completion, chat-based code editing, and the ability to understand your entire codebase for contextual suggestions.\n\nWith features like Cmd+K for inline editing and a built-in AI chat, Cursor makes AI-assisted development feel natural and integrated into your workflow.",
    websiteUrl: "https://cursor.com",
    categorySlug: "code-development",
    pricing: "Freemium",
    platforms: ["macOS", "Windows", "Linux"],
    useCases: ["Code Editing", "Code Generation", "Debugging", "Refactoring", "Documentation"],
    features: ["AI-powered code completion", "Cmd+K inline editing", "Codebase-aware chat", "Multi-file editing", "Custom AI models", "VS Code compatibility"],
    isFeatured: false,
    rating: 91,
  },
  {
    name: "ElevenLabs",
    slug: "elevenlabs",
    shortDescription: "AI voice synthesis platform creating ultra-realistic text-to-speech and voice cloning.",
    description: "ElevenLabs is a leading AI voice technology company offering text-to-speech, voice cloning, and audio production tools. Their technology produces some of the most natural-sounding AI voices available.\n\nUsed by content creators, game developers, and enterprises, ElevenLabs supports 29+ languages and offers instant voice cloning from short audio samples.",
    websiteUrl: "https://elevenlabs.io",
    categorySlug: "audio-music",
    pricing: "Freemium",
    platforms: ["Web", "API"],
    useCases: ["Voiceovers", "Audiobooks", "Podcasts", "Gaming", "Accessibility"],
    features: ["Text-to-speech", "Voice cloning", "29+ languages", "Voice library", "API access", "Projects for long-form content"],
    isFeatured: false,
    rating: 89,
  },
  {
    name: "Runway",
    slug: "runway",
    shortDescription: "AI creative suite for video generation, editing, and visual effects.",
    description: "Runway is an AI-powered creative platform that offers tools for video generation, image editing, and visual effects. Gen-3 Alpha, their latest model, generates high-quality videos from text and image prompts.\n\nWidely used in film, advertising, and content creation, Runway democratizes professional-grade visual effects and video production.",
    websiteUrl: "https://runwayml.com",
    categorySlug: "video",
    pricing: "Freemium",
    platforms: ["Web", "API"],
    useCases: ["Video Generation", "Video Editing", "Visual Effects", "Motion Graphics", "Film Production"],
    features: ["Gen-3 text-to-video", "Image-to-video", "Video editing suite", "Green screen removal", "Motion tracking", "Style transfer"],
    isFeatured: false,
    rating: 87,
  },
  {
    name: "Notion AI",
    slug: "notion-ai",
    shortDescription: "AI assistant integrated into Notion for writing, summarizing, and organizing information.",
    description: "Notion AI is an AI assistant built directly into the Notion workspace. It helps users write, edit, summarize, and organize content within their existing Notion documents and databases.\n\nWith Q&A capabilities that search across your entire workspace, Notion AI makes it easy to find information and generate content in context.",
    websiteUrl: "https://notion.so/product/ai",
    categorySlug: "productivity",
    pricing: "Paid",
    platforms: ["Web", "macOS", "Windows", "iOS", "Android"],
    useCases: ["Note Taking", "Documentation", "Project Management", "Writing", "Knowledge Management"],
    features: ["AI writing assistant", "Content summarization", "Q&A across workspace", "Translation", "Action items extraction", "Autofill databases"],
    isFeatured: false,
    rating: 86,
  },
  {
    name: "Grammarly",
    slug: "grammarly",
    shortDescription: "AI-powered writing assistant for grammar, clarity, tone, and style improvement.",
    description: "Grammarly is an AI-powered writing assistant that helps improve grammar, spelling, punctuation, clarity, and writing style. It integrates with most writing platforms and offers real-time suggestions.\n\nWith GrammarlyGO, the platform now includes generative AI features for composing, rewriting, and replying to content while maintaining your personal tone.",
    websiteUrl: "https://grammarly.com",
    categorySlug: "text-writing",
    pricing: "Freemium",
    platforms: ["Web", "Chrome", "macOS", "Windows", "iOS", "Android"],
    useCases: ["Grammar Checking", "Writing Improvement", "Business Writing", "Academic Writing", "Email"],
    features: ["Real-time grammar correction", "Tone detection", "Clarity suggestions", "Plagiarism detection", "GrammarlyGO AI", "Style guide customization"],
    isFeatured: false,
    rating: 87,
  },
  {
    name: "Perplexity AI",
    slug: "perplexity-ai",
    shortDescription: "AI-powered search engine that provides cited, accurate answers to complex questions.",
    description: "Perplexity AI is an AI-powered answer engine that combines the capabilities of large language models with real-time web search. It provides concise, cited answers to complex questions.\n\nWith Pro Search, Focus modes, and Collections features, Perplexity transforms how people research and find information online.",
    websiteUrl: "https://perplexity.ai",
    categorySlug: "productivity",
    pricing: "Freemium",
    platforms: ["Web", "iOS", "Android", "Chrome Extension"],
    useCases: ["Research", "Fact-Checking", "Learning", "News", "Academic Research"],
    features: ["AI-powered search", "Source citations", "Pro Search deep analysis", "Focus modes", "Collections", "API access"],
    isFeatured: false,
    rating: 90,
  },
  {
    name: "Suno",
    slug: "suno",
    shortDescription: "AI music generator creating full songs with vocals, instruments, and lyrics from text.",
    description: "Suno is an AI music generation platform that creates complete songs including vocals, instrumentals, and lyrics from simple text prompts. Users can describe the genre, mood, and style they want.\n\nWith v3.5, Suno produces radio-quality songs up to 4 minutes long across virtually any genre or language.",
    websiteUrl: "https://suno.com",
    categorySlug: "audio-music",
    pricing: "Freemium",
    platforms: ["Web", "API"],
    useCases: ["Music Creation", "Songwriting", "Content Creation", "Entertainment", "Prototyping"],
    features: ["Full song generation", "Custom lyrics", "Genre selection", "Vocal synthesis", "Instrumental creation", "Song extension"],
    isFeatured: false,
    rating: 85,
  },
  {
    name: "Canva AI",
    slug: "canva-ai",
    shortDescription: "AI-powered design platform for creating graphics, presentations, and visual content.",
    description: "Canva's Magic Studio brings AI capabilities to the popular design platform. Features include Magic Design for instant layouts, Magic Write for text generation, and Magic Edit for image manipulation.\n\nWith AI-powered tools integrated into an intuitive drag-and-drop interface, Canva makes professional design accessible to everyone.",
    websiteUrl: "https://canva.com",
    categorySlug: "image-design",
    pricing: "Freemium",
    platforms: ["Web", "macOS", "Windows", "iOS", "Android"],
    useCases: ["Graphic Design", "Presentations", "Social Media", "Marketing Materials", "Video Editing"],
    features: ["Magic Design", "Magic Write", "Magic Edit", "Background remover", "Text-to-image", "Brand Kit integration"],
    isFeatured: false,
    rating: 88,
  },
  {
    name: "Synthesia",
    slug: "synthesia",
    shortDescription: "AI video generation platform creating professional videos with AI avatars.",
    description: "Synthesia is an AI video creation platform that generates professional-looking videos with realistic AI avatars. Users can create videos in 130+ languages without cameras, studios, or actors.\n\nWidely used for training, marketing, and corporate communications, Synthesia streamlines video production significantly.",
    websiteUrl: "https://synthesia.io",
    categorySlug: "video",
    pricing: "Paid",
    platforms: ["Web", "API"],
    useCases: ["Training Videos", "Marketing", "Corporate Communications", "E-learning", "Product Demos"],
    features: ["160+ AI avatars", "130+ languages", "Custom avatars", "Screen recording", "Templates library", "Brand kit"],
    isFeatured: false,
    rating: 84,
  },
  {
    name: "Tableau AI",
    slug: "tableau-ai",
    shortDescription: "AI-enhanced analytics platform for data visualization and business intelligence.",
    description: "Tableau's AI capabilities, powered by Einstein AI, bring natural language queries, automated insights, and predictive analytics to the industry-leading data visualization platform.\n\nUsers can ask questions in plain English and get instant visualizations, making data analysis accessible to non-technical users.",
    websiteUrl: "https://tableau.com",
    categorySlug: "data-analytics",
    pricing: "Enterprise",
    platforms: ["Web", "Desktop", "Mobile"],
    useCases: ["Data Visualization", "Business Intelligence", "Reporting", "Predictive Analytics", "Dashboard Creation"],
    features: ["Natural language queries", "Automated insights", "Predictive modeling", "Dashboard creation", "Data blending", "Einstein AI integration"],
    isFeatured: false,
    rating: 86,
  },
  {
    name: "Copy.ai",
    slug: "copy-ai",
    shortDescription: "AI-powered copywriting tool for generating marketing content and sales copy.",
    description: "Copy.ai is an AI copywriting platform that helps marketers and businesses generate various types of content including blog posts, social media content, email campaigns, and ad copy.\n\nWith workflow automation and team collaboration features, Copy.ai goes beyond simple text generation to provide a complete content operations platform.",
    websiteUrl: "https://copy.ai",
    categorySlug: "marketing",
    pricing: "Freemium",
    platforms: ["Web", "API"],
    useCases: ["Copywriting", "Ad Copy", "Email Campaigns", "Social Media", "Blog Content"],
    features: ["90+ content templates", "Workflow automation", "Brand voice", "Team collaboration", "Multi-language support", "API integrations"],
    isFeatured: false,
    rating: 83,
  },
  {
    name: "Duolingo Max",
    slug: "duolingo-max",
    shortDescription: "AI-enhanced language learning with GPT-4 powered roleplay and explanations.",
    description: "Duolingo Max integrates GPT-4 into the popular language learning platform, offering two AI features: Explain My Answer provides detailed explanations for mistakes, and Roleplay lets users practice conversation with AI characters.\n\nThese features make language practice more interactive and personalized than traditional exercises.",
    websiteUrl: "https://duolingo.com",
    categorySlug: "education",
    pricing: "Paid",
    platforms: ["iOS", "Android", "Web"],
    useCases: ["Language Learning", "Conversation Practice", "Grammar Study", "Vocabulary Building", "Test Preparation"],
    features: ["AI roleplay conversations", "Explain My Answer", "Personalized learning path", "Gamification", "40+ languages", "Progress tracking"],
    isFeatured: false,
    rating: 85,
  },
  {
    name: "Descript",
    slug: "descript",
    shortDescription: "AI-powered video and podcast editing tool that edits media like a document.",
    description: "Descript is an all-in-one video and audio editing platform that lets users edit media by editing text transcripts. With AI-powered features like Overdub voice cloning and Studio Sound enhancement.\n\nDescript makes professional audio and video production accessible to creators of all skill levels with its innovative text-based editing approach.",
    websiteUrl: "https://descript.com",
    categorySlug: "video",
    pricing: "Freemium",
    platforms: ["Web", "macOS", "Windows"],
    useCases: ["Podcast Editing", "Video Editing", "Transcription", "Screen Recording", "Social Clips"],
    features: ["Text-based editing", "AI voice cloning", "Filler word removal", "Eye contact correction", "Studio Sound", "Automatic transcription"],
    isFeatured: false,
    rating: 87,
  },
  {
    name: "Zapier AI",
    slug: "zapier-ai",
    shortDescription: "AI-powered automation platform connecting 6,000+ apps with intelligent workflows.",
    description: "Zapier's AI features bring intelligent automation to the platform's 6,000+ app integrations. AI Actions lets you connect AI models to any workflow, while the AI chatbot builder creates custom bots.\n\nWith natural language workflow creation, even non-technical users can build complex automations that save hours of manual work.",
    websiteUrl: "https://zapier.com",
    categorySlug: "productivity",
    pricing: "Freemium",
    platforms: ["Web", "API"],
    useCases: ["Workflow Automation", "App Integration", "Data Processing", "Lead Management", "Customer Support"],
    features: ["6,000+ app integrations", "AI-powered workflows", "Natural language builder", "Chatbot builder", "Tables database", "Multi-step automations"],
    isFeatured: false,
    rating: 88,
  },
  {
    name: "Replit",
    slug: "replit",
    shortDescription: "AI-powered cloud IDE for building, deploying, and collaborating on software projects from your browser.",
    description: "Replit is an AI-powered cloud development environment that lets you build, test, and deploy software entirely from your browser. With Replit Agent and Ghostwriter AI, you can generate full applications from natural language prompts, get intelligent code suggestions, debug issues, and ship projects — all without local setup.\n\nReplit supports 50+ programming languages, offers instant deployment, real-time multiplayer collaboration, and a built-in database. From learners building their first app to teams shipping production software, Replit makes development faster and more accessible for everyone.",
    websiteUrl: "https://replit.com/refer/djd39448",
    affiliateUrl: "https://replit.com/refer/djd39448",
    categorySlug: "code-development",
    pricing: "Freemium",
    platforms: ["Web", "iOS", "Android"],
    useCases: ["Rapid prototyping and MVPs", "Learning to code with AI assistance", "Team collaboration on projects", "Deploying web applications", "Building AI-powered apps"],
    features: ["AI Agent for full app generation from prompts", "Ghostwriter AI code completion", "Instant deployment and hosting", "Real-time multiplayer collaboration", "50+ programming languages", "Built-in databases and secrets management"],
    isFeatured: true,
    rating: 93,
  },
  {
    name: "Semrush AI",
    slug: "semrush-ai",
    shortDescription: "AI-enhanced SEO and marketing platform for content optimization and competitive analysis.",
    description: "Semrush's AI Writing Assistant and ContentShake AI bring AI-powered content creation and optimization to the comprehensive SEO platform. Generate SEO-optimized articles, analyze competitors, and track rankings.\n\nWith AI-enhanced keyword research and content briefs, Semrush helps marketers create content that ranks.",
    websiteUrl: "https://semrush.com",
    categorySlug: "marketing",
    pricing: "Paid",
    platforms: ["Web", "API"],
    useCases: ["SEO", "Content Marketing", "Competitive Analysis", "Keyword Research", "PPC"],
    features: ["AI writing assistant", "ContentShake AI", "Keyword research", "Site audit", "Rank tracking", "Competitive analysis"],
    isFeatured: false,
    rating: 87,
  },
  {
    name: "Devin",
    slug: "devin",
    shortDescription: "The first AI software engineer that can plan, code, debug, and deploy entire projects autonomously.",
    description: "Devin by Cognition Labs is the world's first fully autonomous AI software engineer. It can plan and execute complex engineering tasks, write code across multiple files, debug issues, and deploy applications — all with minimal human guidance.\n\nDevin uses its own shell, code editor, and browser to work through problems end-to-end, learning from documentation and adapting as it goes.",
    websiteUrl: "https://devin.ai",
    categorySlug: "ai-agents",
    pricing: "Paid",
    platforms: ["Web"],
    useCases: ["Software Development", "Bug Fixing", "Code Migration", "Prototyping", "Automated Testing"],
    features: ["Autonomous coding", "Multi-file project management", "Built-in shell and browser", "Learns from documentation", "Deploys applications", "Handles complex engineering tasks"],
    isFeatured: true,
    rating: 88,
  },
  {
    name: "AutoGPT",
    slug: "autogpt",
    shortDescription: "Open-source autonomous AI agent that chains GPT-4 calls to accomplish complex goals.",
    description: "AutoGPT is an open-source autonomous AI agent that uses GPT-4 to break down goals into sub-tasks, execute them, and iterate until the objective is achieved. It can browse the web, write and execute code, manage files, and interact with APIs.\n\nAs one of the first widely-adopted autonomous agent projects, AutoGPT pioneered the concept of self-directed AI agents that plan and act independently.",
    websiteUrl: "https://agpt.co",
    categorySlug: "ai-agents",
    pricing: "Free",
    platforms: ["Web", "CLI"],
    useCases: ["Research Automation", "Content Generation", "Data Analysis", "Task Automation", "Web Scraping"],
    features: ["Goal decomposition", "Web browsing", "Code execution", "File management", "Memory management", "Plugin ecosystem"],
    isFeatured: false,
    rating: 82,
  },
  {
    name: "OpenAI Operator",
    slug: "openai-operator",
    shortDescription: "AI agent by OpenAI that can browse the web and complete tasks on your behalf.",
    description: "OpenAI Operator is an AI agent that can autonomously navigate websites, fill out forms, make purchases, and complete multi-step tasks in a real browser environment.\n\nOperator uses advanced reasoning to understand web interfaces, handle authentication flows, and recover from errors — making it one of the most capable web-browsing AI agents available.",
    websiteUrl: "https://operator.chatgpt.com",
    categorySlug: "ai-agents",
    pricing: "Paid",
    platforms: ["Web"],
    useCases: ["Web Automation", "Online Shopping", "Form Filling", "Research", "Booking"],
    features: ["Autonomous web browsing", "Form completion", "Multi-step task execution", "Error recovery", "Visual understanding", "Secure authentication handling"],
    isFeatured: true,
    rating: 89,
  },
  {
    name: "Claude Code",
    slug: "claude-code",
    shortDescription: "Anthropic's agentic coding tool that understands your codebase and implements changes autonomously.",
    description: "Claude Code is Anthropic's agentic coding assistant that operates directly in your terminal. It can explore your codebase, understand project structure, edit files across multiple directories, run tests, and handle git operations.\n\nWith deep understanding of context and the ability to work across entire repositories, Claude Code brings Anthropic's Claude intelligence to hands-on software development.",
    websiteUrl: "https://claude.ai/code",
    categorySlug: "ai-agents",
    pricing: "Paid",
    platforms: ["CLI", "VS Code"],
    useCases: ["Code Refactoring", "Feature Implementation", "Bug Fixing", "Code Review", "Test Writing"],
    features: ["Terminal-based agent", "Full codebase understanding", "Multi-file editing", "Git operations", "Test execution", "Project-wide refactoring"],
    isFeatured: false,
    rating: 91,
  },
  {
    name: "Lindy AI",
    slug: "lindy-ai",
    shortDescription: "AI assistant platform that creates custom autonomous agents for business workflows.",
    description: "Lindy AI lets you build custom AI agents (called Lindies) that can handle email management, scheduling, CRM updates, customer support, and other business processes autonomously.\n\nWith a no-code builder and 3,000+ integrations, Lindy enables teams to deploy AI agents that work 24/7 across their existing tools and workflows.",
    websiteUrl: "https://lindy.ai",
    categorySlug: "ai-agents",
    pricing: "Freemium",
    platforms: ["Web", "API"],
    useCases: ["Email Management", "Meeting Scheduling", "Customer Support", "CRM Automation", "Lead Qualification"],
    features: ["No-code agent builder", "3,000+ integrations", "Multi-agent workflows", "Email and calendar management", "Custom triggers", "Human-in-the-loop approval"],
    isFeatured: false,
    rating: 85,
  },
  {
    name: "MultiOn",
    slug: "multion",
    shortDescription: "AI agent that controls your browser to complete tasks like booking, shopping, and research.",
    description: "MultiOn is an AI agent platform that autonomously controls a web browser to complete real-world tasks. It can book flights, order food, fill out applications, do research, and navigate complex web workflows.\n\nMultiOn's browser agent understands UI elements, handles pop-ups and authentication, and completes multi-step processes that would normally require manual browsing.",
    websiteUrl: "https://multion.ai",
    categorySlug: "ai-agents",
    pricing: "Freemium",
    platforms: ["Web", "Chrome Extension", "API"],
    useCases: ["Web Automation", "Travel Booking", "Shopping", "Research", "Data Entry"],
    features: ["Browser automation", "Visual page understanding", "Multi-step task completion", "Chrome extension", "API access", "Session management"],
    isFeatured: false,
    rating: 83,
  },
  {
    name: "Agent Zero",
    slug: "agent-zero",
    shortDescription: "Open-source general-purpose AI agent framework with dynamic tool creation and memory.",
    description: "Agent Zero is an open-source AI agent that combines an organic, dynamic framework with the ability to create its own tools, maintain persistent memory, and collaborate with sub-agents to accomplish complex goals.\n\nUnlike rigid agent frameworks, Agent Zero is designed to be extensible and transparent, letting developers and power users build custom autonomous workflows with full control.",
    websiteUrl: "https://github.com/frdel/agent-zero",
    categorySlug: "ai-agents",
    pricing: "Free",
    platforms: ["CLI", "Web"],
    useCases: ["Task Automation", "Research", "Code Generation", "System Administration", "Data Processing"],
    features: ["Dynamic tool creation", "Persistent memory", "Sub-agent delegation", "Multi-model support", "Code execution sandbox", "Extensible architecture"],
    isFeatured: false,
    rating: 80,
  },
  {
    name: "HyperWrite AI Agent",
    slug: "hyperwrite-ai-agent",
    shortDescription: "Personal AI agent that operates your browser to complete tasks from simple instructions.",
    description: "HyperWrite's AI Agent is a browser-based autonomous assistant that can navigate websites, interact with web applications, and complete tasks based on natural language instructions.\n\nFrom filling out forms to researching topics across multiple sites, HyperWrite's agent translates your intent into concrete browser actions.",
    websiteUrl: "https://hyperwriteai.com",
    categorySlug: "ai-agents",
    pricing: "Freemium",
    platforms: ["Chrome Extension", "Web"],
    useCases: ["Web Browsing Automation", "Form Filling", "Research", "Content Creation", "Data Extraction"],
    features: ["Browser-based agent", "Natural language commands", "Tab management", "Form interaction", "Multi-site workflows", "Action recording"],
    isFeatured: false,
    rating: 79,
  },
  {
    name: "Adept AI",
    slug: "adept-ai",
    shortDescription: "AI agent that uses software tools and APIs on your behalf to get work done.",
    description: "Adept AI builds AI agents that can use any software tool the way a human would. Their ACT-2 model understands user interfaces and can perform actions across applications, from spreadsheets to browsers to enterprise software.\n\nAdept focuses on building the most capable general-purpose digital agent that integrates seamlessly into existing workflows.",
    websiteUrl: "https://adept.ai",
    categorySlug: "ai-agents",
    pricing: "Enterprise",
    platforms: ["Web", "API"],
    useCases: ["Enterprise Automation", "Cross-App Workflows", "Data Entry", "Report Generation", "Process Automation"],
    features: ["Software tool usage", "UI understanding", "Cross-application actions", "Enterprise integrations", "ACT-2 model", "Workflow automation"],
    isFeatured: false,
    rating: 84,
  },
  {
    name: "LangChain",
    slug: "langchain",
    shortDescription: "The most popular framework for building applications powered by language models and AI agents.",
    description: "LangChain is the leading open-source framework for building LLM-powered applications and AI agents. It provides modular components for prompt management, chains, memory, retrieval, and agent orchestration.\n\nWith LangSmith for debugging and LangGraph for stateful multi-agent workflows, LangChain offers a complete ecosystem for going from prototype to production with LLM applications.",
    websiteUrl: "https://langchain.com",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["Python", "JavaScript", "API"],
    useCases: ["Chatbot Development", "RAG Applications", "Agent Orchestration", "Document Q&A", "Workflow Automation"],
    features: ["Modular chain composition", "Agent toolkits", "Vector store integrations", "LangSmith observability", "LangGraph for multi-agent", "100+ integrations"],
    isFeatured: true,
    rating: 90,
  },
  {
    name: "CrewAI",
    slug: "crewai",
    shortDescription: "Framework for orchestrating teams of AI agents that collaborate to accomplish complex tasks.",
    description: "CrewAI is a framework for building multi-agent AI systems where specialized agents work together as a crew. Each agent has a role, goal, and backstory, and they collaborate through structured processes to complete complex tasks.\n\nCrewAI makes it easy to define agent teams, assign tasks, and let them work together — mimicking how human teams operate.",
    websiteUrl: "https://crewai.com",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["Python", "API"],
    useCases: ["Multi-Agent Workflows", "Content Pipelines", "Research Teams", "Data Analysis", "Process Automation"],
    features: ["Role-based agents", "Sequential and parallel processes", "Task delegation", "Tool integration", "Memory system", "Human-in-the-loop"],
    isFeatured: true,
    rating: 87,
  },
  {
    name: "AutoGen",
    slug: "autogen",
    shortDescription: "Microsoft's framework for building multi-agent conversational AI systems.",
    description: "AutoGen is Microsoft's open-source framework for building next-gen LLM applications using multi-agent conversations. Agents can be customized with different LLMs, human inputs, and tools, then orchestrated into group chats.\n\nAutoGen simplifies the creation of complex AI workflows where multiple agents discuss, plan, and execute tasks collaboratively.",
    websiteUrl: "https://microsoft.github.io/autogen",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["Python", "API"],
    useCases: ["Multi-Agent Systems", "Code Generation", "Task Planning", "Conversational AI", "Research"],
    features: ["Multi-agent conversations", "Customizable agents", "Human-in-the-loop", "Code execution", "Group chat orchestration", "LLM flexibility"],
    isFeatured: false,
    rating: 86,
  },
  {
    name: "Semantic Kernel",
    slug: "semantic-kernel",
    shortDescription: "Microsoft's SDK for integrating AI models into enterprise applications with agent capabilities.",
    description: "Semantic Kernel is Microsoft's open-source SDK that enables developers to integrate LLMs into their applications. It supports plugin architectures, planners for autonomous task completion, and memory for contextual conversations.\n\nDesigned for enterprise use, Semantic Kernel works seamlessly with Azure OpenAI and other model providers.",
    websiteUrl: "https://learn.microsoft.com/semantic-kernel",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["C#", "Python", "Java"],
    useCases: ["Enterprise AI", "Plugin Systems", "Task Planning", "Conversational AI", "Process Automation"],
    features: ["Plugin architecture", "AI planners", "Memory and context", "Azure OpenAI integration", "Multi-language support", "Enterprise security"],
    isFeatured: false,
    rating: 84,
  },
  {
    name: "LlamaIndex",
    slug: "llamaindex",
    shortDescription: "Data framework for building LLM applications with advanced retrieval and agent capabilities.",
    description: "LlamaIndex (formerly GPT Index) is a data framework for connecting LLMs to external data sources. It provides tools for data ingestion, indexing, retrieval-augmented generation (RAG), and agent-based reasoning over structured and unstructured data.\n\nLlamaIndex excels at building knowledge-powered AI agents that can query databases, documents, and APIs intelligently.",
    websiteUrl: "https://llamaindex.ai",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["Python", "TypeScript", "API"],
    useCases: ["RAG Applications", "Document Q&A", "Data Agents", "Knowledge Bases", "Enterprise Search"],
    features: ["Data connectors", "Advanced indexing", "Query engines", "Agent tools", "LlamaCloud hosting", "Multi-modal support"],
    isFeatured: false,
    rating: 88,
  },
  {
    name: "Haystack",
    slug: "haystack",
    shortDescription: "Open-source framework by deepset for building production-ready LLM applications and agents.",
    description: "Haystack is an open-source LLM framework by deepset for building custom AI applications including RAG pipelines, conversational agents, and search systems. It features a pipeline-based architecture that makes complex NLP workflows composable and testable.\n\nHaystack supports multiple LLM providers, vector databases, and deployment options for production-grade applications.",
    websiteUrl: "https://haystack.deepset.ai",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["Python", "API"],
    useCases: ["Search Systems", "RAG Pipelines", "Conversational Agents", "Document Processing", "Question Answering"],
    features: ["Pipeline architecture", "Multiple LLM support", "Vector database integrations", "Evaluation tools", "REST API deployment", "Custom components"],
    isFeatured: false,
    rating: 85,
  },
  {
    name: "Mastra",
    slug: "mastra",
    shortDescription: "TypeScript-first agent framework for building AI workflows with tools, memory, and integrations.",
    description: "Mastra is a TypeScript-first framework for building AI agents and workflows. It provides a clean API for defining agents with tools, memory, and structured outputs, making it ideal for JavaScript/TypeScript developers building production AI applications.\n\nWith built-in support for multiple LLM providers, RAG, and workflow orchestration, Mastra bridges the gap between prototyping and production.",
    websiteUrl: "https://mastra.ai",
    categorySlug: "agent-frameworks",
    pricing: "Free",
    platforms: ["TypeScript", "Node.js", "API"],
    useCases: ["AI Workflows", "Agent Development", "Tool Integration", "RAG Applications", "API Automation"],
    features: ["TypeScript-first API", "Agent tooling", "Workflow orchestration", "Multi-LLM support", "Memory and RAG", "Structured outputs"],
    isFeatured: false,
    rating: 82,
  },
  {
    name: "Composio",
    slug: "composio",
    shortDescription: "Integration platform that gives AI agents access to 250+ tools and services.",
    description: "Composio provides a managed platform for connecting AI agents to external tools and APIs. With 250+ pre-built integrations including GitHub, Slack, Gmail, Jira, and more, it handles authentication, rate limiting, and error handling.\n\nComposio works with all major agent frameworks (LangChain, CrewAI, AutoGen) and makes it easy to give agents real-world capabilities.",
    websiteUrl: "https://composio.dev",
    categorySlug: "agent-frameworks",
    pricing: "Freemium",
    platforms: ["Python", "TypeScript", "API"],
    useCases: ["Agent Integrations", "Tool Management", "Workflow Automation", "API Orchestration", "Enterprise Connectivity"],
    features: ["250+ tool integrations", "Managed authentication", "Framework agnostic", "Action execution", "Trigger management", "Enterprise SSO"],
    isFeatured: false,
    rating: 83,
  },
];

export async function seedDatabase() {
  try {
    const existingCategories = await storage.getCategories();
    if (existingCategories.length > 0) {
      const existingSlugs = new Set(existingCategories.map(c => c.slug));
      const newCats = seedCategories.filter(c => !existingSlugs.has(c.slug));
      if (newCats.length > 0) {
        for (const cat of newCats) {
          await storage.createCategory(cat);
        }
        console.log(`Added ${newCats.length} new categories`);
      }
      const existingTools = await storage.getPublishedTools();
      const existingDrafts = await storage.getDraftTools();
      const allToolSlugs = new Set([...existingTools, ...existingDrafts].map(t => t.slug));
      const newTools = seedTools.filter(t => !allToolSlugs.has(t.slug));
      if (newTools.length > 0) {
        for (const tool of newTools) {
          if (!allToolSlugs.has(tool.slug)) {
            await storage.createTool(tool);
            allToolSlugs.add(tool.slug);
          }
        }
        console.log(`Added ${newTools.length} new seed tools`);
        await storage.updateCategoryToolCounts();
      }
      console.log("Database already seeded, checked for new entries");
      await backfillLogos();
      return;
    }

    console.log("Seeding database...");

    for (const cat of seedCategories) {
      await storage.createCategory(cat);
    }
    console.log(`Seeded ${seedCategories.length} categories`);

    for (const tool of seedTools) {
      await storage.createTool(tool);
    }
    console.log(`Seeded ${seedTools.length} tools`);

    await storage.updateCategoryToolCounts();
    console.log("Updated category tool counts");

    console.log("Database seeding complete!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }

  await backfillLogos();
}

async function backfillLogos() {
  try {
    const toolsWithoutLogos = await db.select().from(tools).where(isNull(tools.logoUrl));
    if (toolsWithoutLogos.length === 0) return;

    let updated = 0;
    for (const tool of toolsWithoutLogos) {
      if (tool.websiteUrl) {
        try {
          const scraped = await scrapeWebsite(tool.websiteUrl);
          if (scraped.logoUrl) {
            await db.update(tools).set({ logoUrl: scraped.logoUrl }).where(eq(tools.id, tool.id));
            updated++;
          }
        } catch {}
      }
    }
    if (updated > 0) {
      console.log(`Backfilled logos for ${updated} tools via scraping`);
    }
  } catch (error) {
    console.error("Error backfilling logos:", error);
  }
}

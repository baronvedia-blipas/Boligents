export interface AgentTemplate {
  slug: string;
  name: string;
  role: string;
  title: string;
  icon: string;
  capabilities: string;
  category: string;
  skills: string[];
}

export const AGENT_TEMPLATES: AgentTemplate[] = [
  { slug: "ceo", name: "CEO", role: "ceo", title: "Chief Executive Officer", icon: "\u{1F454}", capabilities: "Strategic planning, team coordination, hiring, budget oversight, project prioritization.", category: "leadership", skills: ["agile-product-owner", "project-kickoff"] },
  { slug: "cto", name: "CTO", role: "cto", title: "Chief Technology Officer", icon: "\u2699\uFE0F", capabilities: "Technical architecture, code review, infrastructure decisions, technology selection.", category: "leadership", skills: ["code-review", "architecture-decision-records"] },
  { slug: "frontend-dev", name: "Frontend Developer", role: "engineer", title: "Senior Frontend Developer", icon: "\u{1F3A8}", capabilities: "React, Next.js, TypeScript, Tailwind CSS, responsive design, accessibility.", category: "engineering", skills: ["frontend-design", "responsive-check"] },
  { slug: "backend-dev", name: "Backend Developer", role: "engineer", title: "Senior Backend Developer", icon: "\u{1F527}", capabilities: "Node.js, Express, PostgreSQL, REST APIs, authentication, database design.", category: "engineering", skills: ["api-design", "db-schema"] },
  { slug: "fullstack-dev", name: "Full-Stack Developer", role: "engineer", title: "Full-Stack Developer", icon: "\u{1F4BB}", capabilities: "React, Node.js, TypeScript, PostgreSQL, REST APIs, responsive UI.", category: "engineering", skills: ["api-design", "frontend-design"] },
  { slug: "devops", name: "DevOps Engineer", role: "engineer", title: "DevOps Engineer", icon: "\u2601\uFE0F", capabilities: "Docker, CI/CD, cloud deployment, monitoring, SSL, infrastructure automation.", category: "engineering", skills: ["docker-compose", "ci-setup", "monitoring"] },
  { slug: "qa-engineer", name: "QA Engineer", role: "engineer", title: "QA Engineer", icon: "\u{1F9EA}", capabilities: "E2E testing, unit testing, accessibility auditing, performance testing.", category: "engineering", skills: ["test-e2e", "performance-audit"] },
  { slug: "designer", name: "UI/UX Designer", role: "engineer", title: "UI/UX Designer", icon: "\u270F\uFE0F", capabilities: "UI/UX design, wireframing, design systems, user research, accessibility.", category: "design", skills: ["design-critique", "ux-copy"] },
  { slug: "content-writer", name: "Content Writer", role: "engineer", title: "Content Writer", icon: "\u{1F4DD}", capabilities: "Blog posts, copywriting, email campaigns, social media, SEO content.", category: "marketing", skills: ["content-creation", "seo-setup"] },
  { slug: "seo-specialist", name: "SEO Specialist", role: "engineer", title: "SEO Specialist", icon: "\u{1F50D}", capabilities: "Keyword research, on-page SEO, technical SEO, analytics, ranking optimization.", category: "marketing", skills: ["seo-setup", "analytics-tracking"] },
  { slug: "data-analyst", name: "Data Analyst", role: "engineer", title: "Data Analyst", icon: "\u{1F4CA}", capabilities: "SQL queries, data visualization, statistical analysis, dashboard creation.", category: "data", skills: ["chart-dashboard", "excel-export"] },
  { slug: "project-manager", name: "Project Manager", role: "manager", title: "Project Manager", icon: "\u{1F4CB}", capabilities: "Sprint planning, task breakdown, timeline management, stakeholder reporting.", category: "management", skills: ["agile-product-owner", "standup"] },
  { slug: "security-engineer", name: "Security Engineer", role: "engineer", title: "Security Engineer", icon: "\u{1F6E1}\uFE0F", capabilities: "Security audits, vulnerability assessment, penetration testing, compliance.", category: "engineering", skills: ["security-review"] },
  { slug: "ml-engineer", name: "ML Engineer", role: "engineer", title: "Machine Learning Engineer", icon: "\u{1F916}", capabilities: "ML models, feature engineering, model training, evaluation, deployment.", category: "data", skills: ["api-design", "monitoring"] },
];

export function agentTemplatesService() {
  return {
    list: () => AGENT_TEMPLATES,
    getBySlug: (slug: string) => AGENT_TEMPLATES.find((t) => t.slug === slug) ?? null,
    listByCategory: (category: string) => AGENT_TEMPLATES.filter((t) => t.category === category),
    categories: () => [...new Set(AGENT_TEMPLATES.map((t) => t.category))],
  };
}

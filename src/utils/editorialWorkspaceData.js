/**
 * Demo + helper data for the AI Editorial Control Plane workspace.
 */

const day = 86400000;
const now = Date.now();

export const EDITORIAL_TYPES = [
  "Dataset",
  "Project",
  "Fund",
  "Trade",
  "Report",
  "Publication",
  "Document",
];

export const QUEUE_STATUSES = [
  "pending",
  "needs_correction",
  "ai_flagged",
  "approved",
  "published",
  "rejected",
];

export function getEditorialKpis() {
  return {
    pending: 126,
    inReview: 48,
    approved: 923,
    rejected: 15,
    published: 1235,
    avgReviewTime: "2.4h",
    aiSuggestionsApplied: 1847,
    imagesGenerated: 312,
    pendingUrgent: 7,
  };
}

export function getEditorialQueueItems() {
  return [
    {
      id: "eq-1",
      status: "pending",
      type: "Dataset",
      title: "Tanzania agricultural exports Q3 2025",
      submittedBy: "Eva Martinez",
      aiScore: 72,
      lastUpdated: new Date(now - day * 1).toISOString(),
      country: "Tanzania",
      sector: "Agriculture",
      tags: ["trade", "exports", "agriculture"],
      author: "National Bureau of Statistics",
      category: "Trade and Industry",
      summary:
        "Quarterly dataset on agricultural export volumes, destinations, and year-on-year growth across major crop categories.",
      description:
        "This dataset captures export flows from Dar es Salaam and Mtwara ports, including tea, coffee, cashew, and horticulture shipments.",
      aiRisk: "medium",
      aiRiskFlags: ["Outdated statistics in annex B", "Possible duplicate publication"],
      versions: [
        { v: 1, label: "Submitted", at: new Date(now - day * 3).toISOString() },
        { v: 2, label: "AI Corrected", at: new Date(now - day * 2).toISOString() },
        { v: 3, label: "Editor Updated", at: new Date(now - day * 1).toISOString() },
      ],
      aiReview: {
        completeness: { missingFields: 2, emptySections: 1, invalidValues: 0 },
        dataQuality: { duplicates: 1, formatIssues: 2, brokenLinks: 0, dateIssues: 1 },
        contentQuality: { grammar: 3, readability: "Fair", consistency: 2, tone: "Neutral" },
      },
      aiSuggestions: [
        { id: "s1", text: "Improve title clarity for marketplace discovery", field: "title", value: "Tanzania Q3 2025 Agricultural Export Performance" },
        { id: "s2", text: "Correct trade figures in executive summary", field: "summary", value: "Exports rose 14.2% YoY driven by cashew and horticulture." },
        { id: "s3", text: "Generate executive summary from full description", field: "summary", value: "A comprehensive Q3 export brief highlighting port throughput and crop mix shifts." },
      ],
      metadata: {
        keywords: ["agriculture", "exports", "Tanzania", "trade"],
        tags: ["quarterly", "official", "open-data"],
        categories: ["Trade and Industry"],
        countries: ["Tanzania"],
        sectors: ["Agriculture"],
      },
      imagePrompt: "Agricultural exports Tanzania shipping containers port trade farming",
      unsplashImages: [
        { id: "u1", url: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400", alt: "Shipping containers at port" },
        { id: "u2", url: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400", alt: "Agricultural fields in East Africa" },
        { id: "u3", url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400", alt: "Fresh produce market" },
        { id: "u4", url: "https://images.unsplash.com/photo-1494415859740-74cdda1b581c?w=400", alt: "Cargo logistics" },
      ],
      aiImageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600",
      activity: [
        { at: "09:12", event: "AI Generated Summary" },
        { at: "09:14", event: "Editor Updated Dataset" },
        { at: "09:17", event: "AI Generated Image" },
        { at: "09:20", event: "Approved" },
        { at: "09:21", event: "Published" },
      ],
      publishChecks: {
        summary: true,
        image: false,
        metadata: true,
        aiReview: true,
        editorReview: false,
      },
    },
    {
      id: "eq-2",
      status: "ai_flagged",
      type: "Report",
      title: "East Africa renewable energy investment outlook",
      submittedBy: "Marcus Webb",
      aiScore: 58,
      lastUpdated: new Date(now - day * 2).toISOString(),
      country: "Kenya",
      sector: "Energy",
      tags: ["renewable", "investment"],
      author: "Clean Energy Council",
      category: "Natural Resources and Energy",
      summary: "Analysis of solar and wind project pipelines across Kenya, Tanzania, and Uganda.",
      description: "Covers policy incentives, grid integration challenges, and private capital flows.",
      aiRisk: "high",
      aiRiskFlags: ["Possible misinformation in section 4", "Unverified citation"],
      versions: [{ v: 1, label: "Submitted", at: new Date(now - day * 5).toISOString() }],
      aiReview: {
        completeness: { missingFields: 4, emptySections: 2, invalidValues: 1 },
        dataQuality: { duplicates: 0, formatIssues: 3, brokenLinks: 2, dateIssues: 0 },
        contentQuality: { grammar: 5, readability: "Poor", consistency: 4, tone: "Promotional" },
      },
      aiSuggestions: [
        { id: "s1", text: "Neutralize promotional tone in introduction", field: "description", value: "An objective assessment of renewable investment trends." },
        { id: "s2", text: "Add missing source citations", field: "description", value: "" },
      ],
      metadata: { keywords: [], tags: [], categories: ["Energy"], countries: ["Kenya"], sectors: ["Energy"] },
      imagePrompt: "Renewable energy solar wind East Africa infrastructure",
      unsplashImages: [],
      activity: [{ at: "08:30", event: "AI Flagged Content" }],
      publishChecks: { summary: true, image: false, metadata: false, aiReview: false, editorReview: false },
    },
    {
      id: "eq-3",
      status: "needs_correction",
      type: "Trade",
      title: "Bilateral trade statistics — EU corridor",
      submittedBy: "Alice Chen",
      aiScore: 81,
      lastUpdated: new Date(now - day * 0.5).toISOString(),
      country: "Germany",
      sector: "Trade",
      tags: ["bilateral", "EU"],
      author: "Trade Analytics Unit",
      category: "Trade and Industry",
      summary: "Monthly bilateral trade flows with harmonized commodity codes.",
      description: "Includes import/export values, partner rankings, and seasonal adjustments.",
      aiRisk: "low",
      aiRiskFlags: [],
      versions: [
        { v: 1, label: "Submitted", at: new Date(now - day * 7).toISOString() },
        { v: 2, label: "AI Corrected", at: new Date(now - day * 1).toISOString() },
      ],
      aiReview: {
        completeness: { missingFields: 0, emptySections: 0, invalidValues: 0 },
        dataQuality: { duplicates: 0, formatIssues: 1, brokenLinks: 0, dateIssues: 0 },
        contentQuality: { grammar: 1, readability: "Good", consistency: 0, tone: "Formal" },
      },
      aiSuggestions: [
        { id: "s1", text: "Standardize commodity code formatting", field: "description", value: "Harmonized HS codes with ISO date formatting." },
      ],
      metadata: { keywords: ["trade", "EU"], tags: ["monthly"], categories: ["Trade"], countries: ["Germany"], sectors: ["Trade"] },
      imagePrompt: "International trade logistics European ports containers",
      unsplashImages: [],
      activity: [{ at: "11:05", event: "Editor Requested Changes" }],
      publishChecks: { summary: true, image: true, metadata: true, aiReview: true, editorReview: true },
    },
    {
      id: "eq-4",
      status: "approved",
      type: "Project",
      title: "Urban mobility OD matrices — Singapore pilot",
      submittedBy: "Dan Brown",
      aiScore: 94,
      lastUpdated: new Date(now - day * 4).toISOString(),
      country: "Singapore",
      sector: "Transport",
      tags: ["mobility", "OD"],
      author: "Smart City Lab",
      category: "Urban Development",
      summary: "Origin-destination flow matrices aligned to census tracts.",
      description: "Derived from anonymized mobile traces with validation notebooks.",
      aiRisk: "low",
      aiRiskFlags: [],
      versions: [
        { v: 1, label: "Submitted", at: new Date(now - day * 30).toISOString() },
        { v: 4, label: "Approved", at: new Date(now - day * 5).toISOString() },
      ],
      aiReview: {
        completeness: { missingFields: 0, emptySections: 0, invalidValues: 0 },
        dataQuality: { duplicates: 0, formatIssues: 0, brokenLinks: 0, dateIssues: 0 },
        contentQuality: { grammar: 0, readability: "Excellent", consistency: 0, tone: "Technical" },
      },
      aiSuggestions: [],
      metadata: { keywords: ["mobility"], tags: ["geo"], categories: ["Urban"], countries: ["Singapore"], sectors: ["Transport"] },
      imagePrompt: "Urban mobility traffic analytics city planning",
      unsplashImages: [],
      activity: [{ at: "14:00", event: "Approved" }],
      publishChecks: { summary: true, image: true, metadata: true, aiReview: true, editorReview: true },
    },
    {
      id: "eq-5",
      status: "published",
      type: "Fund",
      title: "Climate adaptation fund — disbursement tracker",
      submittedBy: "Tom Viewer",
      aiScore: 88,
      lastUpdated: new Date(now - day * 10).toISOString(),
      country: "Kenya",
      sector: "Finance",
      tags: ["climate", "funds"],
      author: "Adaptation Finance Desk",
      category: "Finance",
      summary: "Tracked disbursements against adaptation project milestones.",
      description: "Quarterly reporting with beneficiary mapping and audit trail.",
      aiRisk: "low",
      aiRiskFlags: [],
      versions: [
        { v: 1, label: "Submitted", at: new Date(now - day * 60).toISOString() },
        { v: 5, label: "Published", at: new Date(now - day * 10).toISOString() },
      ],
      aiReview: {
        completeness: { missingFields: 0, emptySections: 0, invalidValues: 0 },
        dataQuality: { duplicates: 0, formatIssues: 0, brokenLinks: 0, dateIssues: 0 },
        contentQuality: { grammar: 0, readability: "Good", consistency: 0, tone: "Formal" },
      },
      aiSuggestions: [],
      metadata: { keywords: ["climate", "finance"], tags: [], categories: ["Finance"], countries: ["Kenya"], sectors: ["Finance"] },
      imagePrompt: "Climate finance green infrastructure Africa",
      unsplashImages: [],
      activity: [{ at: "09:21", event: "Published" }],
      publishChecks: { summary: true, image: true, metadata: true, aiReview: true, editorReview: true },
    },
    {
      id: "eq-6",
      status: "pending",
      type: "Publication",
      title: "National health workforce census 2024",
      submittedBy: "Fatima Al-Hassan",
      aiScore: 67,
      lastUpdated: new Date(now - day * 0.2).toISOString(),
      country: "Nigeria",
      sector: "Health",
      tags: ["health", "workforce"],
      author: "Ministry of Health",
      category: "Social Services",
      summary: "Staffing levels by facility type, cadre, and region.",
      description: "Includes vacancy rates and training pipeline indicators.",
      aiRisk: "medium",
      aiRiskFlags: ["Duplicate publication"],
      versions: [{ v: 1, label: "Submitted", at: new Date(now - day * 1).toISOString() }],
      aiReview: {
        completeness: { missingFields: 3, emptySections: 1, invalidValues: 0 },
        dataQuality: { duplicates: 2, formatIssues: 1, brokenLinks: 1, dateIssues: 0 },
        contentQuality: { grammar: 2, readability: "Fair", consistency: 1, tone: "Formal" },
      },
      aiSuggestions: [
        { id: "s1", text: "Generate keywords for searchability", field: "metadata", value: "" },
      ],
      metadata: { keywords: [], tags: [], categories: [], countries: ["Nigeria"], sectors: ["Health"] },
      imagePrompt: "Healthcare workers hospital Nigeria public health",
      unsplashImages: [],
      activity: [],
      publishChecks: { summary: false, image: false, metadata: false, aiReview: false, editorReview: false },
    },
  ];
}

export function scoreColor(score, cp) {
  if (score >= 80) return cp.success;
  if (score >= 60) return cp.warning;
  return cp.danger;
}

export function statusMeta(status, cp) {
  const map = {
    pending: { label: "Pending", color: cp.warning, bg: `${cp.warning}18` },
    needs_correction: { label: "Needs Correction", color: cp.orange, bg: `${cp.orange}18` },
    ai_flagged: { label: "AI Flagged", color: cp.danger, bg: `${cp.danger}18` },
    approved: { label: "Approved", color: cp.success, bg: `${cp.success}18` },
    published: { label: "Published", color: cp.accent, bg: cp.accentDim },
    rejected: { label: "Rejected", color: cp.danger, bg: `${cp.danger}18` },
  };
  return map[status] || map.pending;
}

export function riskMeta(level, cp) {
  const map = {
    low: { label: "Low", color: cp.success },
    medium: { label: "Medium", color: cp.warning },
    high: { label: "High", color: cp.danger },
  };
  return map[level] || map.low;
}

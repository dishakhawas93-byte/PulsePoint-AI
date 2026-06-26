export type Severity = "Low" | "Medium" | "High" | "Critical";
export type Urgency = "Routine" | "Urgent" | "Immediate Action";
export type IssueStatus = "Reported" | "In Progress" | "Resolved";

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  category: string;
  severity: Severity;
  urgency: Urgency;
  communityImpact: string;
  communityImpactScore: number;
  priorityScore: number;
  responsibleAuthority: string;
  actionPlan: string[];
  complaintEnglish: string;
  complaintHindi: string;
  status: IssueStatus;
  upvotes: number;
  upvotedBy: string[]; // IP address or username
  comments: Comment[];
  createdAt: string;
  reportedBy?: string; // User Name
  
  // Advanced Agentic Metrics & Reasoning (PulsePoint AI upgrades)
  aiConfidenceScore?: number;
  riskLevel?: string;
  resolutionProbability?: number;
  estimatedResolutionTime?: string;
  reasoningSteps?: {
    step: string;
    label: string;
    value: string;
    reasoning: string;
  }[];
  resolutionTimeline?: {
    phase: string;
    timeframe: string;
    action: string;
    status: "pending" | "completed" | "active";
    estimatedCompletion?: string;
  }[];
}

export interface User {
  name: string;
  email: string;
  language: string;
  occupation?: string;
}

export interface AnalysisResponse {
  category: string;
  severity: Severity;
  urgency: Urgency;
  communityImpact: string;
  communityImpactScore: number;
  priorityScore: number;
  responsibleAuthority: string;
  actionPlan: string[];
  complaintEnglish: string;
  complaintHindi: string;
}

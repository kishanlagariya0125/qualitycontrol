import React from 'react';
import {
  formatSiteStatus,
  formatIssueStatus,
  formatIssueSeverity,
  formatVisitStatus,
  formatTestResult,
  formatChecklistResult,
} from '@/lib/format';

export function getModernizeBadgeStyle(statusOrSeverity: string): string {
  const map: Record<string, string> = {
    // Primary / Active / Resolved / Completed
    ACTIVE: 'bg-[#ECF2FF] text-[#5D87FF] border-[#DCE5FF]',
    COMPLETED: 'bg-[#EBF3FE] text-[#539BFF] border-[#D4E4FE]',
    RESOLVED: 'bg-[#E6FFFA] text-[#13DEB9] border-[#C3FAF1]',
    PASS: 'bg-[#E6FFFA] text-[#13DEB9] border-[#C3FAF1]',
    VERIFIED: 'bg-[#E6FFFA] text-[#13DEB9] border-[#C3FAF1]',
    CLOSED: 'bg-[#F2F6FA] text-[#5A6A85] border-[#EAEFF4]',

    // Warning / Pending / Under Observation
    UNDER_OBSERVATION: 'bg-[#FEF5E5] text-[#FFAE1F] border-[#FDEAC9]',
    PENDING: 'bg-[#FEF5E5] text-[#FFAE1F] border-[#FDEAC9]',
    REINSPECTION_REQUIRED: 'bg-[#FEF5E5] text-[#FFAE1F] border-[#FDEAC9]',
    MEDIUM: 'bg-[#FEF5E5] text-[#FFAE1F] border-[#FDEAC9]',
    PARTIALLY_RESOLVED: 'bg-[#FEF5E5] text-[#FFAE1F] border-[#FDEAC9]',

    // Danger / Open / Failed / Critical
    OPEN: 'bg-[#FDEDE8] text-[#FA896B] border-[#FCDAD0]',
    RECTIFICATION_REQUIRED: 'bg-[#FDEDE8] text-[#FA896B] border-[#FCDAD0]',
    FAIL: 'bg-[#FDEDE8] text-[#FA896B] border-[#FCDAD0]',
    HIGH: 'bg-[#FDEDE8] text-[#FA896B] border-[#FCDAD0]',
    CRITICAL: 'bg-[#FA896B] text-white border-[#FA896B]',
    NOT_RESOLVED: 'bg-[#FDEDE8] text-[#FA896B] border-[#FCDAD0]',
    REQUIRES_REINSPECTION: 'bg-[#FDEDE8] text-[#FA896B] border-[#FCDAD0]',

    // Secondary / Info / Draft
    INACTIVE: 'bg-[#F2F6FA] text-[#7C8FAC] border-[#EAEFF4]',
    DRAFT: 'bg-[#F2F6FA] text-[#5A6A85] border-[#EAEFF4]',
    LOW: 'bg-[#EBF3FE] text-[#539BFF] border-[#D4E4FE]',
    OBSERVATION: 'bg-[#EBF3FE] text-[#539BFF] border-[#D4E4FE]',
  };

  return map[statusOrSeverity] || 'bg-[#F2F6FA] text-[#5A6A85] border-[#EAEFF4]';
}

export function SiteStatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getModernizeBadgeStyle(status)}`}>
      {formatSiteStatus(status)}
    </span>
  );
}

export function VisitStatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getModernizeBadgeStyle(status)}`}>
      {formatVisitStatus(status)}
    </span>
  );
}

export function IssueStatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getModernizeBadgeStyle(status)}`}>
      {formatIssueStatus(status)}
    </span>
  );
}

export function IssueSeverityBadge({ severity }: { severity: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getModernizeBadgeStyle(severity)}`}>
      {formatIssueSeverity(severity)}
    </span>
  );
}

export function TestResultBadge({ result }: { result: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getModernizeBadgeStyle(result)}`}>
      {formatTestResult(result)}
    </span>
  );
}

export function ChecklistResultBadge({ result }: { result: string | null }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getModernizeBadgeStyle(result || '')}`}>
      {formatChecklistResult(result)}
    </span>
  );
}

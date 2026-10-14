export type LaboratoryResultStatus = 'PASS' | 'FAIL' | 'REVIEW_REQUIRED' | 'RETEST_REQUIRED';
export type AcceptanceOperator = 'MIN' | 'MAX' | 'BETWEEN' | 'EQUALS' | 'TEXT_EQUALS';

export interface AcceptanceCriterion {
  verified: boolean;
  operator: AcceptanceOperator;
  minimum?: number;
  maximum?: number;
  expectedNumber?: number;
  expectedText?: string;
  sourceReference?: string;
}

export interface AcceptanceEvaluation {
  status: LaboratoryResultStatus;
  reason: string;
  criterionSource?: string;
}

export function evaluateAcceptance(value: number | string | null | undefined, criterion?: AcceptanceCriterion): AcceptanceEvaluation {
  if (!criterion || !criterion.verified) {
    return { status: 'REVIEW_REQUIRED', reason: 'No verified acceptance criterion is configured.' };
  }
  if (value === null || value === undefined || value === '') {
    return { status: 'REVIEW_REQUIRED', reason: 'A measured result is required before evaluation.', criterionSource: criterion.sourceReference };
  }
  let passed = false;
  if (criterion.operator === 'TEXT_EQUALS') passed = String(value).trim() === (criterion.expectedText ?? '').trim();
  else {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return { status: 'REVIEW_REQUIRED', reason: 'The result is not numeric for the configured criterion.', criterionSource: criterion.sourceReference };
    if (criterion.operator === 'MIN') passed = criterion.minimum !== undefined && numericValue >= criterion.minimum;
    if (criterion.operator === 'MAX') passed = criterion.maximum !== undefined && numericValue <= criterion.maximum;
    if (criterion.operator === 'BETWEEN') passed = criterion.minimum !== undefined && criterion.maximum !== undefined && numericValue >= criterion.minimum && numericValue <= criterion.maximum;
    if (criterion.operator === 'EQUALS') passed = criterion.expectedNumber !== undefined && numericValue === criterion.expectedNumber;
  }
  return { status: passed ? 'PASS' : 'FAIL', reason: passed ? 'Result meets the verified acceptance criterion.' : 'Result does not meet the verified acceptance criterion.', criterionSource: criterion.sourceReference };
}

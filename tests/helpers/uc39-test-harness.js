/* Purpose: Seed reusable UC-39 explanation scenarios using the UC-35/UC-36 authoritative validation harness. */
import {
  createAlternateMetadataCandidates,
  createIncompleteMetadataCandidates,
  createMetadataCandidate,
  createSubmissionPayload as createUc36SubmissionPayload,
  createUc36Harness
} from './uc36-test-harness.js';

export function createExplanationCandidate(overrides = {}) {
  return createMetadataCandidate(overrides);
}

export function createMultipleSupportingRecordCandidates() {
  return createAlternateMetadataCandidates();
}

export function createIncompleteExplanationCandidates(mode = 'season') {
  return createIncompleteMetadataCandidates(mode);
}

export function createSubmissionPayload(overrides = {}) {
  return createUc36SubmissionPayload(overrides);
}

export async function createUc39Harness(options = {}) {
  const harness = await createUc36Harness(options);

  return {
    ...harness,
    setExplanationCandidates: harness.setEvidenceCandidates
  };
}

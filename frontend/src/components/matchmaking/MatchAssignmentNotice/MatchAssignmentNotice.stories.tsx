/* Purpose: Document assignment notices for ranked match found, delay recovery, requeue, timeout, and active search states. */
import type { Meta, StoryObj } from "@storybook/react";
import { MatchAssignmentNotice } from "./MatchAssignmentNotice";

const baseState = {
  activeBandState: "initial",
  isRealtimeConnected: true,
  lastError: null,
  lastUpdatedAt: "2026-03-21T00:00:00.000Z",
  matchId: null,
  message: "Searching for in-band opponents with connection priority.",
  messageCode: "RANKED_QUEUE_SEARCHING",
  participantId: null,
  preferredOpponentClass: "none",
  ratingStatus: "established",
  requestId: "request-story",
  status: "searching_initial_band",
  timeoutAt: "2026-03-21T00:00:45.000Z",
  viewState: "searching",
  waitProgressSeconds: 6,
} as const;

const meta: Meta<typeof MatchAssignmentNotice> = {
  component: MatchAssignmentNotice,
  title: "Matchmaking/MatchAssignmentNotice",
};

export default meta;
type Story = StoryObj<typeof MatchAssignmentNotice>;

export const Idle: Story = {
  args: {
    state: {
      ...baseState,
      participantId: null,
      requestId: null,
      status: null,
      viewState: "idle",
    },
  },
};

export const Searching: Story = {
  args: {
    state: {
      ...baseState,
    },
  },
};

export const Matched: Story = {
  args: {
    state: {
      ...baseState,
      matchId: "match-story-12",
      message: "Opponent found. Preparing your ranked match now.",
      messageCode: "RANKED_QUEUE_MATCHED",
      status: "matched",
      viewState: "matched",
    },
  },
};

export const CreationDelay: Story = {
  args: {
    state: {
      ...baseState,
      message:
        "Match creation was delayed. Your queue request stays active with preserved wait progress.",
      messageCode: "RANKED_QUEUE_CREATION_DELAY",
      status: "requeued_after_creation_failure",
      viewState: "delayed",
      waitProgressSeconds: 20,
    },
  },
};

export const Requeued: Story = {
  args: {
    state: {
      ...baseState,
      message:
        "You were requeued after a creation issue. Search resumed on the same request.",
      messageCode: "RANKED_QUEUE_REQUEUED",
      status: "requeued_after_creation_failure",
      viewState: "requeued",
      waitProgressSeconds: 23,
    },
  },
};

export const TimedOut: Story = {
  args: {
    state: {
      ...baseState,
      message:
        "No acceptable opponent was found before timeout. You can start a fresh queue request.",
      messageCode: "RANKED_QUEUE_NO_MATCH_FOUND",
      status: "timed_out",
      viewState: "timed_out",
      waitProgressSeconds: 46,
    },
  },
};

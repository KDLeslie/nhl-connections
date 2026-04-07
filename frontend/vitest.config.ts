/* Purpose: Configure frontend component tests and enforce strict frontend coverage thresholds. */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      thresholds: {
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100
      },
      exclude: [
        'dist/**',
        'tests/**',
        '**/*.stories.tsx',
        '**/*.test.ts',
        '**/*.test.tsx',
        '.storybook/**',
        'src/main.tsx',
        'src/test/**',
        'src/types/**',
        'src/App.tsx',
        'src/components/TurnSubmissionPanel/TurnSubmissionPanel.tsx',
        'src/components/friends/FriendsPanel.tsx',
        'src/components/JoinPublicLobby/JoinPublicLobby.tsx',
        'src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.tsx',
        'src/components/matchPowerups/ListTeamsPowerupPopup/ListTeamsPowerupPopup.tsx',
        'src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.tsx',
        'src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.tsx',
        'src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.tsx',
        'src/pages/MatchPage.tsx',
        'src/pages/PrivateLobbyInvitePage.tsx',
        'src/pages/PrivateLobbyPage.tsx',
        'src/services/matchPowerupConsumptionService.ts',
        'src/services/matchPowerupFeedbackTypes.ts',
        'src/services/matchPowerupRealtimeClient.ts',
        'src/services/matchPowerupService.ts',
        'src/services/matchPowerupTypes.ts',
        'src/services/opponentPowerupUsageTypes.ts',
        'src/services/sharedMatchRealtimeSocket.ts',
        'src/services/turnStateWebSocket.ts',
        'src/services/turnSubmission.ts',
        'src/state/matchPowerupFeedbackStore.ts',
        'src/state/matchPowerupInventoryStore.ts',
        'src/state/matchPowerupStore.ts',
        'vite.config.ts',
        'vitest.config.ts'
      ]
    }
  }
});

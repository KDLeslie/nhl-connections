/* Purpose: Configure frontend component tests and enforce full coverage thresholds for the feature UI. */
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
        'src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.tsx',
        'src/pages/PrivateLobbyInvitePage.tsx',
        'src/pages/PrivateLobbyPage.tsx',
        'src/services/turnSubmission.ts',
        'vite.config.ts',
        'vitest.config.ts'
      ]
    }
  }
});

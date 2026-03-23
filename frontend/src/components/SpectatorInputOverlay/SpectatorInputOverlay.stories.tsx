/* Purpose: Showcase UC-08 spectator input lockout overlay states in Storybook. */
import type { Meta, StoryObj } from '@storybook/react';
import { SpectatorInputOverlay } from './SpectatorInputOverlay';

const meta = {
  component: SpectatorInputOverlay,
  title: 'Turn/SpectatorInputOverlay'
} satisfies Meta<typeof SpectatorInputOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {
  args: {
    isSpectator: true
  }
};

export const CustomMessage: Story = {
  args: {
    isSpectator: true,
    message: 'Spectators can observe but cannot submit guesses.'
  }
};

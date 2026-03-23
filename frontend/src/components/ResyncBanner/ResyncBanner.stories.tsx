/* Purpose: Showcase UC-08 resync banner states for Storybook messaging review. */
import type { Meta, StoryObj } from '@storybook/react';
import { ResyncBanner } from './ResyncBanner';

const meta = {
  component: ResyncBanner,
  title: 'Turn/ResyncBanner'
} satisfies Meta<typeof ResyncBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Resyncing: Story = {
  args: {
    resyncState: 'resyncing'
  }
};

export const Failed: Story = {
  args: {
    errorMessage: 'Snapshot request failed.',
    resyncState: 'failed'
  }
};

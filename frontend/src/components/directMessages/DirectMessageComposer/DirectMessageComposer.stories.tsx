/* Purpose: Document the UC-24 direct-message composer for active and disabled states. */
import type { Meta, StoryObj } from '@storybook/react';
import { DirectMessageComposer } from './DirectMessageComposer';

const meta = {
  component: DirectMessageComposer,
  title: 'DirectMessages/Composer'
} satisfies Meta<typeof DirectMessageComposer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {
  args: {
    onSend: async () => ({
      clearComposer: true
    })
  }
};

export const Disabled: Story = {
  args: {
    disabled: true,
    onSend: async () => undefined
  }
};


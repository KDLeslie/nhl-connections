/* Purpose: Document UC-46 reconnect status notice variants. */
import type { Meta, StoryObj } from '@storybook/react';
import { ReconnectStatusNotice } from './ReconnectStatusNotice';

const meta: Meta<typeof ReconnectStatusNotice> = {
  component: ReconnectStatusNotice,
  title: 'Gameplay/ReconnectStatusNotice'
};

export default meta;
type Story = StoryObj<typeof ReconnectStatusNotice>;

export const Reconnecting: Story = {
  args: {
    phase: 'reconnecting'
  }
};

export const Resyncing: Story = {
  args: {
    phase: 'resyncing'
  }
};

export const IdentityMismatch: Story = {
  args: {
    message: 'Reconnect rejected: identity mismatch.',
    phase: 'rejected_identity_mismatch'
  }
};

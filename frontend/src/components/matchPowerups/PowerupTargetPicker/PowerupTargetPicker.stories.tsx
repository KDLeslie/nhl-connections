/* Purpose: Document UC-13 target picker visual states for default and disabled interaction scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupTargetPicker } from './PowerupTargetPicker';

const meta: Meta<typeof PowerupTargetPicker> = {
  component: PowerupTargetPicker,
  title: 'Match Powerups/PowerupTargetPicker'
};

export default meta;

type Story = StoryObj<typeof PowerupTargetPicker>;

export const Default: Story = {
  args: {
    onSelectTarget: () => {},
    selectedTargetParticipantId: null,
    targets: [
      { label: 'Guest One', participantId: 'guest-1' },
      { label: 'Guest Two', participantId: 'guest-2' }
    ]
  }
};

export const Disabled: Story = {
  args: {
    disabled: true,
    onSelectTarget: () => {},
    selectedTargetParticipantId: 'guest-1',
    targets: [{ label: 'Guest One', participantId: 'guest-1' }]
  }
};

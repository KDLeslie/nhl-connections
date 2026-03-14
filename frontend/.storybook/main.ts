/* Purpose: Configure Storybook for the frontend registration component workspace. */
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {}
  },
  stories: ['../src/**/*.stories.@(ts|tsx)']
};

export default config;

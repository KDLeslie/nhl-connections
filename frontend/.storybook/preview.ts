/* Purpose: Provide shared Storybook parameters for frontend component stories. */
import type { Preview } from '@storybook/react';
import '../src/app.css';

const preview: Preview = {
  parameters: {
    actions: {
      argTypesRegex: '^on[A-Z].*'
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    },
    layout: 'centered'
  }
};

export default preview;

---
'@storybook-community/storybook-dark-mode': patch
---

Fix `useDarkMode()` re-rendering the story on every dark mode event, even when the mode is unchanged.
Used in a decorator, this could re-render the story forever.

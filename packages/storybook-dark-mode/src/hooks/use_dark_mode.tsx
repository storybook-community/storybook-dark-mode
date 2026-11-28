import { addons, useEffect, useParameter, useRef, useState } from 'storybook/preview-api'
import { store } from '../_internal/utils/store'
import { DARK_MODE_EVENT_NAME } from '../static/constants'

const chan = addons.getChannel()

/**
 * Returns the current state of storybook's dark-mode
 */
export function useDarkMode(): boolean {
	const docs = useParameter<{ theme?: { base: 'light' | 'dark' } }>('docs')
	const [isDark, setIsDark] = useState(() => store().current === 'dark')
	const isDarkRef = useRef(isDark)
	isDarkRef.current = isDark

	useEffect(() => {
		// Storybook's `useState` setter re-renders the story on every call, even when the value is unchanged.
		// The manager emits the dark mode event on story changes and re-renders,
		// so setting the same value again would feed a re-render loop.
		function handleDarkMode(value: boolean) {
			if (isDarkRef.current === value) return
			isDarkRef.current = value
			setIsDark(value)
		}
		chan.on(DARK_MODE_EVENT_NAME, handleDarkMode)
		return () => chan.off(DARK_MODE_EVENT_NAME, handleDarkMode)
	}, [])

	// `docs.theme.base` is fixed for a given page (docs or story), so this branch does not change between renders.
	if (docs?.theme?.base) {
		return docs.theme.base === 'dark'
	}

	return isDark
}

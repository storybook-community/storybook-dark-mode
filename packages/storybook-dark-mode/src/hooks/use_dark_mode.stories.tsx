import { StoryCard } from '@repobuddy/storybook'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import { FORCE_RE_RENDER } from 'storybook/internal/core-events'
import { addons } from 'storybook/preview-api'
import { expect, waitFor } from 'storybook/test'
import { store } from '../_internal/utils/store'
import { DARK_MODE_EVENT_NAME } from '../static/constants'
import { useDarkMode } from './use_dark_mode'

export default {
	title: 'API/hooks/useDarkMode',
	tags: ['func']
} satisfies Meta

export const InRender: StoryObj = {
	render() {
		const isDark = useDarkMode()
		return <StoryCard appearance="output">Dark mode: {isDark ? 'on' : 'off'}</StoryCard>
	}
}

export const InDecorator: StoryObj = {
	decorators: [
		(Story) => {
			const isDark = useDarkMode()
			return (
				<>
					<StoryCard appearance="output">Dark mode: {isDark ? 'on' : 'off'}</StoryCard>
					<Story />
				</>
			)
		}
	],
	render() {
		return <div>Story Content</div>
	}
}

/**
 * Regression test for #28: the dark mode event must not force a re-render when the mode is unchanged.
 * The manager emits the event on story changes and re-renders,
 * so a re-render on every event loops forever when the hook is used in a decorator.
 */
export const InDecoratorDoesNotRerenderOnSameMode: StoryObj = {
	// Runs in vitest only: portable stories run the hook's effects before `play`,
	// but a running Storybook (and Chromatic) runs them after `play`, when nothing is subscribed yet.
	tags: ['!dev', '!autodocs'],
	parameters: { chromatic: { disableSnapshot: true } },
	decorators: InDecorator.decorators,
	render: InDecorator.render,
	async play() {
		const chan = addons.getChannel()
		await waitFor(() => expect(chan.listeners(DARK_MODE_EVENT_NAME)?.length).toBeGreaterThan(0))

		let rerenders = 0
		const countRerender = () => {
			rerenders++
		}
		chan.on(FORCE_RE_RENDER, countRerender)
		try {
			const isDark = store().current === 'dark'

			chan.emit(DARK_MODE_EVENT_NAME, isDark)
			chan.emit(DARK_MODE_EVENT_NAME, isDark)
			await expect(rerenders).toBe(0)

			chan.emit(DARK_MODE_EVENT_NAME, !isDark)
			chan.emit(DARK_MODE_EVENT_NAME, !isDark)
			await expect(rerenders).toBe(1)

			chan.emit(DARK_MODE_EVENT_NAME, isDark)
			await expect(rerenders).toBe(2)
		} finally {
			chan.off(FORCE_RE_RENDER, countRerender)
		}
	}
}

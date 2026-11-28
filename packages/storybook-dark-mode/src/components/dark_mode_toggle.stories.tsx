import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import { type API, addons, ManagerContext } from 'storybook/manager-api'
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { store, updateStore } from '../_internal/utils/store'
import { convert, ThemeProvider, themes } from 'storybook/theming/emotion'
import { DARK_MODE_EVENT_NAME } from '../static/constants'
import { DarkModeToggle } from './dark_mode_toggle'

const STORAGE_KEY = 'sb-addon-themes-3'
const TARGET_ID = 'dark-mode-toggle-target'

/**
 * A stand-in for the manager API.
 * No story sets the `darkMode` parameter here,
 * so `useParameter` returns the default value it is given, as it does in a real Storybook.
 */
function createApi() {
	return {
		getCurrentParameter: () => undefined,
		setOptions: () => {},
		on: () => {},
		off: () => {},
		emit: () => {}
	} as unknown as API
}

function ToggleHarness({ api }: { api: API }) {
	return (
		<ManagerContext.Provider value={{ api, state: {} } as any}>
			<ThemeProvider theme={convert(themes.light)}>
				<div id={TARGET_ID}>
					<DarkModeToggle api={api} />
				</div>
			</ThemeProvider>
		</ManagerContext.Provider>
	)
}

const meta: Meta = {
	title: 'internal/components/DarkModeToggle',
	tags: ['unit'],
	beforeEach: () => {
		// Start every story from light mode, with the class applied to the harness element,
		// and put back what the Storybook running these stories had stored.
		const saved = localStorage.getItem(STORAGE_KEY)
		localStorage.removeItem(STORAGE_KEY)
		updateStore({ ...store(), current: 'light', classTarget: `#${TARGET_ID}` })
		return () => {
			if (saved === null) localStorage.removeItem(STORAGE_KEY)
			else localStorage.setItem(STORAGE_KEY, saved)
		}
	},
	render: () => <ToggleHarness api={createApi()} />
}

export default meta
type Story = StoryObj

export const EmitsDarkModeOncePerToggle: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		const button = await canvas.findByRole('button', { name: 'Toggle dark mode' })
		const emit = spyOn(addons.getChannel(), 'emit')
		try {
			await userEvent.click(button)
			await waitFor(() => expect(canvasElement.querySelector(`#${TARGET_ID}`)).toHaveClass('dark'))
			// Let any effect triggered by the re-render run before counting.
			await new Promise((resolve) => setTimeout(resolve, 50))
			const darkModeEmits = emit.mock.calls.filter(([name]) => name === DARK_MODE_EVENT_NAME)
			await expect(darkModeEmits).toEqual([[DARK_MODE_EVENT_NAME, true]])
		} finally {
			emit.mockRestore()
		}
	}
}

export const ChangesTheClassOncePerToggle: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		const button = await canvas.findByRole('button', { name: 'Toggle dark mode' })
		const target = canvasElement.querySelector(`#${TARGET_ID}`) as HTMLElement
		await waitFor(() => expect(target).toHaveClass('light'))

		const records: MutationRecord[] = []
		const observer = new MutationObserver((list) => records.push(...list))
		observer.observe(target, { attributes: true, attributeFilter: ['class'] })
		await userEvent.click(button)
		await waitFor(() => expect(target).toHaveClass('dark'))
		await new Promise((resolve) => setTimeout(resolve, 50))
		records.push(...observer.takeRecords())
		observer.disconnect()

		// One toggle removes the light class and adds the dark class: two writes, no more.
		await expect(records).toHaveLength(2)
	}
}

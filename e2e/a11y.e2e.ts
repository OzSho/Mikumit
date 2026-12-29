import { test, type ElectronApplication, type Page } from '@playwright/test'
import { he } from '../src/renderer/src/i18n/he'
import {
  createEmptyDataDir,
  createPopulatedDataDir,
  expectNoAxeViolations,
  launchMikumit,
  setPageTheme,
  waitForDialog,
  waitForEmptyState,
  waitForWorkspace,
  type DataDir
} from './fixture'

const THEMES = ['light', 'dark'] as const

for (const theme of THEMES) {
  test.describe(`axe WCAG 2.2 AA — ${theme} theme`, () => {
    test.describe.serial('empty state', () => {
      let data: DataDir
      let app: ElectronApplication
      let page: Page

      test.beforeAll(async () => {
        data = createEmptyDataDir()
        const launched = await launchMikumit(data.dir)
        app = launched.app
        page = launched.page
        await setPageTheme(page, theme)
        await waitForEmptyState(page)
      })

      test.afterAll(async () => {
        await app?.close()
        data?.cleanup()
      })

      test('empty state', async () => {
        await expectNoAxeViolations(page, `empty state (${theme})`)
      })

      test('About dialog', async () => {
        await page.getByRole('button', { name: he.about.open }).click()
        await waitForDialog(page, he.about.title)
        await expectNoAxeViolations(page, `About dialog (${theme})`)
        await page.getByRole('button', { name: he.about.close }).click()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
      })

      test('CreateVectorMapDialog', async () => {
        await page.getByRole('button', { name: he.map.vectorMap.create }).click()
        await waitForDialog(page, he.map.vectorMap.title)
        await expectNoAxeViolations(page, `CreateVectorMapDialog (${theme})`)
        await page.getByRole('button', { name: he.map.vectorMap.cancel }).click()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
      })
    })

    test.describe.serial('populated workspace', () => {
      let data: DataDir
      let app: ElectronApplication
      let page: Page

      test.beforeAll(async () => {
        data = createPopulatedDataDir()
        const launched = await launchMikumit(data.dir)
        app = launched.app
        page = launched.page
        await setPageTheme(page, theme)
        await waitForWorkspace(page)
        // App starts in view (use) mode per D097; enter edit mode for edit-only dialogs.
        await page.getByRole('button', { name: he.modes.viewMode }).click()
        await page.getByRole('button', { name: he.modes.editMode }).waitFor({ state: 'visible' })
      })

      test.afterAll(async () => {
        await app?.close()
        data?.cleanup()
      })

      async function selectShelter(): Promise<void> {
        const editButton = page.getByRole('button', { name: he.details.edit, exact: true })
        if (await editButton.isVisible()) return
        const shape = page.locator('.map-layer-shelters rect[role="button"]').first()
        await shape.click()
        await editButton.waitFor({ state: 'visible' })
      }

      test('main map view and tree panel with data', async () => {
        await page.getByText('מפה ראשית', { exact: true }).first().waitFor({ state: 'visible' })
        await expectNoAxeViolations(page, `main map view (${theme})`)
      })

      test('Shelter form dialog', async () => {
        await selectShelter()
        await page.getByRole('button', { name: he.details.edit, exact: true }).click()
        await waitForDialog(page, he.forms.shelter.title)
        await expectNoAxeViolations(page, `Shelter form dialog (${theme})`)
        await page.getByRole('button', { name: he.forms.common.cancel }).click()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
      })

      test('Assignment dialog', async () => {
        await selectShelter()
        await page.getByRole('button', { name: he.assignment.add, exact: true }).click()
        await waitForDialog(page, he.assignment.titleAdd)
        await expectNoAxeViolations(page, `Assignment dialog (${theme})`)
        await page.getByRole('button', { name: he.forms.common.cancel }).click()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
      })

      test('Report preview dialog', async () => {
        await page.getByRole('button', { name: he.map.nodeToolbar.situationReport }).click()
        await waitForDialog(page, he.reports.previewTitle)
        await expectNoAxeViolations(page, `Report preview dialog (${theme})`)
        await page.getByRole('button', { name: he.reports.close }).click()
        await page.getByRole('dialog').waitFor({ state: 'detached' })
      })
    })
  })
}

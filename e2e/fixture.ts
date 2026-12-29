import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  _electron as electron,
  expect,
  type ElectronApplication,
  type Page
} from '@playwright/test'
import { he } from '../src/renderer/src/i18n/he'

const IMAGE_SRC = 'maps/00000000-0000-0000-0000-000000000000.png'
// 1x1 transparent PNG; the map image itself is present but not the subject of these tests.
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

// Playwright's Electron context does not support browserContext.newPage, which
// @axe-core/playwright's AxeBuilder requires internally. Inject axe-core into
// the Electron page directly and run it with the same WCAG 2.2 AA tag set.
const AXE_SOURCE = readFileSync(resolve(process.cwd(), 'node_modules/axe-core/axe.min.js'), 'utf8')

interface AxeViolationSummary {
  id: string
  impact: string | null
  help: string
  nodes: Array<{ target: string[]; failureSummary?: string }>
}

export interface DataDir {
  dir: string
  cleanup: () => void
}

export function createEmptyDataDir(): DataDir {
  const dir = mkdtempSync(join(tmpdir(), 'mikumit-a11y-empty-'))
  return {
    dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true })
  }
}

export function createPopulatedDataDir(): DataDir {
  const dir = mkdtempSync(join(tmpdir(), 'mikumit-a11y-data-'))
  const now = '2026-01-01T00:00:00.000Z'
  const project = {
    schemaVersion: 1,
    meta: { name: 'פרויקט בדיקה', createdAt: now, updatedAt: now },
    settings: {
      walkSpeedMps: 1.3,
      safetyFactor: 0.8,
      defaultM2PerPerson: 0.25,
      fallbackAlertSeconds: 60,
      displayBucketMinutes: 15,
      radiusOverridePolicy: 'clamp-with-warning',
      defaultMode: 'edit',
      mapSource: 'offline',
      dataSource: 'localJson'
    },
    shelterTypes: [
      {
        id: 'rehavam',
        name: 'מקלט רווח',
        builtIn: true,
        m2PerPerson: 0.25,
        defaultAreaM2: 20,
        footprint: { kind: 'rect', widthM: 4, heightM: 5 },
        color: '#2E7D32'
      }
    ],
    shelters: [
      {
        id: 's1',
        typeId: 'rehavam',
        mapNodeId: 'node-1',
        position: { x: 5, y: 4 },
        capacitySource: 'area',
        areaM2: 20,
        capacityPeople: 80,
        alertSeconds: 90,
        alertSource: 'mapDefault',
        radiusMeters: 93.6,
        radiusIsOverride: false,
        label: 'מקלט 1',
        createdAt: now,
        updatedAt: now
      }
    ],
    groups: [
      {
        id: 'g1',
        label: 'קבוצה 1',
        headcount: 10,
        location: { mapNodeId: 'node-1', position: { x: 4, y: 3 } },
        createdAt: now,
        updatedAt: now
      }
    ],
    assignments: [
      {
        id: 'a1',
        groupId: 'g1',
        shelterId: 's1',
        count: 5,
        timeWindows: [{ startMinute: 480, endMinute: 840 }],
        createdAt: now,
        updatedAt: now
      }
    ],
    coverageZones: [
      {
        id: 'z1',
        mapNodeId: 'node-1',
        name: 'אזור 1',
        polygon: [
          { x: 1, y: 1 },
          { x: 9, y: 1 },
          { x: 9, y: 7 },
          { x: 1, y: 7 }
        ]
      }
    ],
    alertZones: [],
    mapNodes: [
      {
        id: 'node-1',
        parentId: null,
        name: 'מפה ראשית',
        kind: 'place',
        depth: 0,
        image: { src: IMAGE_SRC, widthPx: 100, heightPx: 80 },
        calibration: { pixelsPerMeter: 10 },
        defaultAlertSeconds: 90
      }
    ],
    activeMapNodeId: 'node-1'
  }
  writeFileSync(join(dir, 'shelter-data.json'), JSON.stringify(project, null, 2), 'utf8')
  mkdirSync(join(dir, 'maps'), { recursive: true })
  writeFileSync(join(dir, IMAGE_SRC), Buffer.from(TINY_PNG_BASE64, 'base64'))
  return {
    dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true })
  }
}

export interface LaunchedApp {
  app: ElectronApplication
  page: Page
}

export async function launchMikumit(dataDir: string): Promise<LaunchedApp> {
  const configDir = join(dataDir, 'xdg-config')
  mkdirSync(configDir, { recursive: true })
  const app = await electron.launch({
    args: ['--no-sandbox', process.cwd()],
    env: {
      ...process.env,
      PORTABLE_EXECUTABLE_DIR: dataDir,
      XDG_CONFIG_HOME: configDir,
      ELECTRON_DISABLE_SECURITY_WARNINGS: 'true'
    }
  })
  const page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
  return { app, page }
}

export async function setPageTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((mode) => {
    localStorage.setItem('mikumit.theme', mode)
  }, theme)
  await page.reload()
  await page.waitForLoadState('domcontentloaded')
}

export async function waitForEmptyState(page: Page): Promise<void> {
  await page.getByText(he.map.empty.message).waitFor({ state: 'visible' })
}

export async function waitForDialog(page: Page, name: string): Promise<void> {
  await page.getByRole('dialog', { name }).waitFor({ state: 'visible' })
  // Wait for MUI Fade transitions to settle at opacity 1 before running axe;
  // scanning mid-transition measures blended colours that do not exist at rest.
  await page.waitForFunction(() => {
    const dialog = document.querySelector('[role="dialog"]')
    if (dialog === null) return false
    let node: Element | null = dialog
    while (node !== null) {
      if (Number.parseFloat(getComputedStyle(node).opacity) < 1) return false
      node = node.parentElement
    }
    const animations = typeof document.getAnimations === 'function' ? document.getAnimations() : []
    return animations.every((animation) => animation.playState !== 'running')
  })
}

export async function waitForWorkspace(page: Page): Promise<void> {
  await page.locator('.map-workspace').waitFor({ state: 'visible' })
  await page.getByText(he.map.tree.title, { exact: true }).waitFor({ state: 'visible' })
}

export async function expectNoAxeViolations(page: Page, label: string): Promise<void> {
  await page.evaluate(`${AXE_SOURCE}\n;void 0`)
  const rawViolations = await page.evaluate(async (tags) => {
    const axe = (
      window as unknown as {
        axe: {
          run: (
            context: Document,
            options: { runOnly: { type: string; values: string[] } }
          ) => Promise<{ violations: AxeViolationSummary[] }>
        }
      }
    ).axe
    const results = await axe.run(document, { runOnly: { type: 'tag', values: tags } })
    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes
    }))
  }, WCAG_TAGS)

  const violations = rawViolations.map((violation) => ({
    label,
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes
  }))
  expect(violations, `${label}: axe WCAG 2.2 AA violations`).toEqual([])
}

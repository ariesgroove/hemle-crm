import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.env.HEMLE_URL ?? 'http://localhost:5173'
const widths = [360, 768, 1440]
const reports = []

await mkdir('public/captures', { recursive: true })

const browser = await chromium.launch({ headless: true })

for (const width of widths) {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({
      viewport: { width, height: width === 360 ? 800 : 900 },
    })
    const page = await context.newPage()

    await page.addInitScript((selectedTheme) => {
      localStorage.setItem('hemle-preferences', JSON.stringify({
        theme: selectedTheme,
        density: 'comfortable',
      }))
    }, theme)

    await page.goto(`${baseUrl}/connexion`, { waitUntil: 'networkidle' })
    await page.evaluate((selectedTheme) => {
      document.documentElement.dataset.theme = selectedTheme
    }, theme)

    async function auditContrastAndFocus() {
      let focusVisible = false
      for (let index = 0; index < 6; index += 1) {
        await page.keyboard.press('Tab')
        const visible = await page.evaluate(() => {
          const element = document.activeElement
          if (!(element instanceof HTMLElement)) return false
          const style = getComputedStyle(element)
          return style.outlineStyle !== 'none'
            && Number.parseFloat(style.outlineWidth) > 0
            || element.matches(':focus-visible')
        })
        if (visible) focusVisible = true
      }

      const contrastIssues = await page.evaluate(() => {
        function rgba(value) {
          const match = value.match(/rgba?\(([^)]+)\)/)
          if (!match) return [0, 0, 0, 0]
          const values = match[1].split(',').map((part) => Number.parseFloat(part.trim()))
          return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0, values[3] ?? 1]
        }
        function luminance(rgb) {
          const channels = rgb.slice(0, 3).map((value) => {
            const channel = value / 255
            return channel <= 0.03928
              ? channel / 12.92
              : ((channel + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
        }
        function background(element) {
          let current = element
          while (current instanceof HTMLElement) {
            const color = rgba(getComputedStyle(current).backgroundColor)
            if (color[3] > 0) return color
            current = current.parentElement
          }
          return [255, 255, 255, 1]
        }

        const issues = []
        const elements = Array.from(document.querySelectorAll(
          'h1,h2,h3,p,a,button,label,small,summary,th,td,dt,dd,span',
        ))
        for (const element of elements) {
          if (!(element instanceof HTMLElement)) continue
          if (!element.textContent?.trim()) continue
          const rect = element.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) continue
          const style = getComputedStyle(element)
          if (style.visibility === 'hidden' || style.display === 'none') continue
          const foreground = rgba(style.color)
          const backgroundColor = background(element)
          const foregroundLum = luminance(foreground)
          const backgroundLum = luminance(backgroundColor)
          const ratio = (Math.max(foregroundLum, backgroundLum) + 0.05)
            / (Math.min(foregroundLum, backgroundLum) + 0.05)
          const fontSize = Number.parseFloat(style.fontSize)
          const bold = Number.parseInt(style.fontWeight, 10) >= 700
          const threshold = fontSize >= 24 || (fontSize >= 18.66 && bold) ? 3 : 4.5
          if (ratio < threshold) {
            issues.push({
              text: element.textContent.trim().slice(0, 60),
              ratio: Number(ratio.toFixed(2)),
              threshold,
            })
          }
        }
        return issues.slice(0, 20)
      })

      return { focusVisible, contrastIssues }
    }

    const loginOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )

    const loginAudit = await auditContrastAndFocus()

    await page.getByLabel('Identifiant').fill('emilys')
    await page.getByLabel('Mot de passe').fill('emilyspass')
    const loginButton = page.getByRole('button', { name: 'Se connecter' })
    await loginButton.waitFor({ state: 'visible' })
    await loginButton.click({ force: true })
    await page.waitForURL('**/tableau-de-bord', { timeout: 15000 }).catch(() => {})

    await page.evaluate((selectedTheme) => {
      localStorage.setItem('hemle-preferences', JSON.stringify({
        theme: selectedTheme,
        density: 'comfortable',
      }))
      document.documentElement.dataset.theme = selectedTheme
    }, theme)

    await page.waitForTimeout(1200)
    const appOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    const appAudit = await auditContrastAndFocus()

    reports.push({
      width,
      theme,
      loginOverflow,
      loginContrastIssues: loginAudit.contrastIssues,
      loginFocusVisible: loginAudit.focusVisible,
      appOverflow,
      appContrastIssues: appAudit.contrastIssues,
      appFocusVisible: appAudit.focusVisible,
      url: page.url(),
    })

    if (width === 360 && theme === 'light') {
      await page.screenshot({
        path: 'public/captures/dashboard-360-light.png',
        fullPage: true,
        animations: 'disabled',
        timeout: 60000,
      })
    }
    if (width === 1440 && theme === 'light') {
      await page.screenshot({
        path: 'public/captures/dashboard-1440-light.png',
        fullPage: true,
        animations: 'disabled',
        timeout: 60000,
      })
      await page.goto(`${baseUrl}/clients`, { waitUntil: 'networkidle' })
      await page.screenshot({
        path: 'public/captures/clients-1440-light.png',
        fullPage: true,
        animations: 'disabled',
        timeout: 60000,
      })
      await page.goto(`${baseUrl}/pipeline`, { waitUntil: 'networkidle' })
      await page.screenshot({
        path: 'public/captures/pipeline-1440-light.png',
        fullPage: true,
        animations: 'disabled',
        timeout: 60000,
      })
    }
    if (width === 1440 && theme === 'dark') {
      await page.screenshot({
        path: 'public/captures/dashboard-1440-dark.png',
        fullPage: true,
        animations: 'disabled',
        timeout: 60000,
      })
    }

    await context.close()
  }
}

const landingContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const landingPage = await landingContext.newPage()
await landingPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
await landingPage.screenshot({
  path: 'public/captures/landing-1440.png',
  fullPage: true,
  animations: 'disabled',
  timeout: 60000,
})
await landingContext.close()

await browser.close()

console.log(JSON.stringify(reports, null, 2))

const issues = reports.filter((report) =>
  report.loginOverflow
  || report.appOverflow
  || !report.loginFocusVisible
  || !report.appFocusVisible
  || report.loginContrastIssues.length > 0
  || report.appContrastIssues.length > 0,
)
if (issues.length > 0) {
  console.error('Problèmes détectés:', issues)
  process.exitCode = 1
}

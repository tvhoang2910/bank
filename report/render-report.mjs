import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '../frontend/node_modules/playwright/index.mjs'

const currentFilePath = fileURLToPath(import.meta.url)
const currentDirectory = path.dirname(currentFilePath)
const reportHtmlPath = path.resolve(currentDirectory, 'report.html')
const reportPdfPath = path.resolve(currentDirectory, 'report.pdf')

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()

await page.goto(`file:///${reportHtmlPath.replace(/\\/g, '/')}`, {
  waitUntil: 'networkidle',
})

await page.pdf({
  path: reportPdfPath,
  format: 'A4',
  printBackground: true,
  margin: {
    top: '10mm',
    right: '10mm',
    bottom: '10mm',
    left: '10mm',
  },
})

await browser.close()

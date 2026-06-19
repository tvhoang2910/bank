import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type APIRequestContext } from '@playwright/test'

const currentFilePath = fileURLToPath(import.meta.url)
const currentDirectory = path.dirname(currentFilePath)
const screenshotDir = path.resolve(currentDirectory, '../../report/assets')
const captureModeEnabled = process.env.REPORT_CAPTURE === '1'

async function saveScreenshot(page: import('@playwright/test').Page, fileName: string) {
  await fs.mkdir(screenshotDir, { recursive: true })
  await page.screenshot({
    path: path.join(screenshotDir, fileName),
    fullPage: true,
  })
}

async function loginAsCustomer(request: APIRequestContext) {
  const response = await request.post('http://127.0.0.1:8081/api/auth/customer/login', {
    data: {
      email: 'demo@carbooking.local',
      password: '27092005',
    },
  })
  expect(response.ok()).toBeTruthy()
  return response.json()
}

async function loginAsAdmin(request: APIRequestContext) {
  const response = await request.post('http://127.0.0.1:8081/api/auth/admin/login', {
    data: {
      email: 'admin@carbooking.local',
      password: '27092005',
    },
  })
  expect(response.ok()).toBeTruthy()
  return response.json()
}

test.beforeEach(async ({ request }) => {
  const response = await request.post('http://127.0.0.1:8081/api/dev/seed/reset')
  expect(response.ok()).toBeTruthy()
})

test('capture report screenshots for customer and admin flows', async ({ page, request }) => {
  test.skip(!captureModeEnabled, 'Run this test only when generating the report screenshots.')

  await page.goto('/')

  await expect(page.getByTestId('customer-workspace')).toBeVisible()
  await expect(page.getByTestId('available-car-card').first()).toBeVisible()
  await expect(page.getByText('51K-88888')).toBeVisible()
  await saveScreenshot(page, 'customer-guest.png')

  const customerAuth = await loginAsCustomer(request)
  await page.evaluate((auth) => {
    localStorage.setItem('carBookingAuth', JSON.stringify(auth))
  }, customerAuth)
  await page.reload()

  await expect(page.getByTestId('create-booking-section')).toBeVisible()
  await saveScreenshot(page, 'customer-after-login.png')

  const createBookingResponse = await request.post('http://127.0.0.1:8081/api/bookings', {
    headers: {
      Authorization: `Bearer ${customerAuth.token as string}`,
    },
    data: {
      description: 'Report capture trip',
    },
  })
  expect(createBookingResponse.ok()).toBeTruthy()
  await page.reload()
  await expect(page.getByTestId('assigned-driver-card')).toBeVisible()
  await expect(page.getByTestId('my-booking-card').first()).toBeVisible()
  await saveScreenshot(page, 'customer-after-booking.png')

  await page.getByTestId('workspace-admin').click()
  await expect(page.getByTestId('admin-login-form')).toBeVisible()
  await saveScreenshot(page, 'admin-login.png')

  const adminAuth = await loginAsAdmin(request)
  await page.evaluate((auth) => {
    localStorage.setItem('carBookingAuth', JSON.stringify(auth))
  }, adminAuth)
  await page.reload()
  await page.getByTestId('workspace-admin').click()

  await expect(page.getByTestId('admin-dashboard')).toBeVisible()
  await saveScreenshot(page, 'admin-dashboard-cars.png')

  await page.getByTestId('admin-tab-bookings').click()
  await expect(page.getByRole('cell', { name: 'Demo Customer' })).toBeVisible()
  await saveScreenshot(page, 'admin-dashboard-bookings.png')
})

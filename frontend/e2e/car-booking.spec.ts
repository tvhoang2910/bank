import { expect, test, type APIRequestContext } from '@playwright/test'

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

test('customer sees only their booking driver, admin sees operations after separate login', async ({ page, request }) => {
  const customerAuth = await loginAsCustomer(request)
  await page.goto('/')
  await page.evaluate((auth) => {
    localStorage.setItem('carBookingAuth', JSON.stringify(auth))
  }, customerAuth)
  await page.reload()

  await expect(page.getByTestId('customer-workspace')).toBeVisible()
  await expect(page.getByTestId('available-car-card')).toHaveCount(3)
  await expect(page.getByTestId('available-cars-section').getByText('51K-88888')).toBeVisible()
  await expect(page.getByTestId('admin-dashboard')).toHaveCount(0)

  await expect(page.getByTestId('create-booking-section')).toBeVisible()
  await expect(page.getByTestId('assigned-driver-card')).toHaveCount(0)

  const createResponse = await request.post('http://127.0.0.1:8081/api/bookings', {
    headers: {
      Authorization: `Bearer ${customerAuth.token as string}`,
    },
    data: {
      description: 'E2E trip to district 1',
    },
  })
  expect(createResponse.ok()).toBeTruthy()

  await page.reload()
  await expect(page.getByTestId('assigned-driver-card')).toContainText('Nguyen Minh')
  await expect(page.getByTestId('my-booking-card')).toHaveCount(1)
  await expect(page.getByTestId('my-booking-card')).toContainText('Driver: Nguyen Minh')
  await expect(page.getByTestId('available-car-card')).toHaveCount(2)
  await expect(page.getByText('Tran Lan')).toHaveCount(0)

  await page.getByTestId('workspace-admin').click()
  await expect(page.getByTestId('admin-login-form')).toBeVisible()

  const adminAuth = await loginAsAdmin(request)
  await page.evaluate((auth) => {
    localStorage.setItem('carBookingAuth', JSON.stringify(auth))
  }, adminAuth)
  await page.reload()
  await page.getByTestId('workspace-admin').click()

  await expect(page.getByTestId('admin-dashboard')).toBeVisible()
  await expect(page.getByTestId('admin-car-row')).toHaveCount(3)
  await page.getByTestId('admin-tab-bookings').click()
  await expect(page.getByRole('cell', { name: 'Demo Customer' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Nguyen Minh' })).toBeVisible()
})

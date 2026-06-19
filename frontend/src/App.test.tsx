import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'

const customer = {
  id: 1,
  name: 'Minh Tran',
  email: 'minh@example.com',
  phone: '0900000000',
}

const freeCars = [
  {
    id: 1,
    type: 'SUV',
    licenseNumber: '51A-12345',
    seats: 7,
    description: 'Airport ready',
    status: 'FREE',
  },
]

const myBookings = [
  {
    id: 9,
    customer,
    car: freeCars[0],
    driver: {
      id: 5,
      name: 'Nguyen Minh',
      phone: '0901111111',
      licenseNumber: 'DRV-001',
      ratingPoint: 4.9,
    },
    description: 'Trip to district 1',
    status: 'CREATED',
    createdAt: '2026-06-16T10:30:00',
  },
]

function jsonResponse(data: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      const url = String(input)

      if (url.includes('/cars/available')) {
        return jsonResponse(freeCars)
      }

      if (url.includes('/auth/customer/login')) {
        return jsonResponse({ token: 'customer-token', role: 'CUSTOMER', name: customer.name, customer })
      }

      if (url.includes('/auth/admin/login')) {
        return jsonResponse({ token: 'admin-token', role: 'ADMIN', name: 'Ops Admin', customer: null })
      }

      if (url.includes('/bookings/my')) {
        return jsonResponse(myBookings)
      }

      if (url.includes('/admin/cars?search=')) {
        return jsonResponse(freeCars)
      }

      return jsonResponse([])
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  test('shows customer booking workspace first and keeps admin dashboard hidden', async () => {
    render(<App />)

    expect(await screen.findByText('Car Booking Management System')).toBeInTheDocument()
    expect(await screen.findByTestId('customer-workspace')).toBeInTheDocument()
    expect(await screen.findByText('51A-12345')).toBeInTheDocument()
    expect(screen.queryByTestId('admin-dashboard')).not.toBeInTheDocument()
  })

  test('shows a smaller login form and only expands fields in register mode', async () => {
    render(<App />)

    const authSection = await screen.findByTestId('customer-auth-section')
    expect(within(authSection).getByLabelText('Email')).toBeInTheDocument()
    expect(within(authSection).getByLabelText('Password')).toBeInTheDocument()
    expect(within(authSection).queryByLabelText('Name')).not.toBeInTheDocument()
    expect(within(authSection).queryByLabelText('Phone')).not.toBeInTheDocument()

    fireEvent.click(within(authSection).getByTestId('customer-auth-register-tab'))

    expect(within(authSection).getByLabelText('Name')).toBeInTheDocument()
    expect(within(authSection).getByLabelText('Phone')).toBeInTheDocument()
    expect(within(authSection).getByTestId('customer-register-button')).toBeInTheDocument()
  })

  test('logs customer in and only shows assigned driver through their booking', async () => {
    render(<App />)

    const authSection = await screen.findByTestId('customer-auth-section')
    fireEvent.change(within(authSection).getByLabelText('Email'), { target: { value: 'minh@example.com' } })
    fireEvent.change(within(authSection).getByLabelText('Password'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByTestId('customer-login-button'))

    expect(await screen.findByText('Customer signed in')).toBeInTheDocument()
    expect(await screen.findByTestId('assigned-driver-card')).toHaveTextContent('Nguyen Minh')
    expect(await screen.findByTestId('my-booking-card')).toHaveTextContent('Driver:')
    expect(localStorage.getItem('carBookingAuth')).toContain('customer-token')
    expect(screen.queryByTestId('admin-dashboard')).not.toBeInTheDocument()
  })

  test('requires admin login before showing operations dashboard', async () => {
    render(<App />)

    fireEvent.click(screen.getByTestId('workspace-admin'))

    const adminLoginForm = await screen.findByTestId('admin-login-form')
    fireEvent.change(within(adminLoginForm).getByLabelText('Email'), { target: { value: 'admin@carbooking.local' } })
    fireEvent.change(within(adminLoginForm).getByLabelText('Password'), { target: { value: '27092005' } })
    fireEvent.submit(adminLoginForm)

    expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument()
    expect(await screen.findByTestId('admin-car-row')).toBeInTheDocument()
  })
})

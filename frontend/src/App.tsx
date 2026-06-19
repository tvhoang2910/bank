import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'

type Role = 'ADMIN' | 'CUSTOMER'
type Workspace = 'customer' | 'admin'
type CustomerAuthMode = 'login' | 'register'
type CarStatus = 'FREE' | 'BOOKED'
type BookingStatus = 'CREATED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
type AdminTab = 'cars' | 'drivers' | 'customers' | 'bookings'

type Car = {
  id: number
  type: string
  licenseNumber: string
  seats: number
  description: string
  status: CarStatus
}

type Driver = {
  id: number
  name: string
  phone: string
  licenseNumber: string
  ratingPoint: number
}

type Customer = {
  id: number
  name: string
  email: string
  phone: string
}

type Booking = {
  id: number
  customer: Customer
  car: Car
  driver: Driver
  description: string
  status: BookingStatus
  createdAt: string
}

type AuthState = {
  token: string
  role: Role
  name: string
  customer: Customer | null
}

type ApiError = {
  message?: string
}

const authStorageKey = 'carBookingAuth'

const emptyCar = {
  type: '',
  licenseNumber: '',
  seats: 4,
  description: '',
  status: 'FREE' as CarStatus,
}

const emptyDriver = {
  name: '',
  phone: '',
  licenseNumber: '',
  ratingPoint: 5,
}

const emptyCustomer = {
  name: '',
  email: '',
  phone: '',
  password: '',
}

const emptyCustomerAuth = {
  name: '',
  email: '',
  phone: '',
  password: '',
}

const emptyAdminAuth = {
  email: 'admin@carbooking.local',
  password: '27092005',
}

const bookingStatuses: BookingStatus[] = ['CREATED', 'CONFIRMED', 'COMPLETED', 'CANCELLED']
const carStatuses: CarStatus[] = ['FREE', 'BOOKED']
const customerJourneySteps = [
  'View free cars',
  'Create one booking',
  'See only your own driver',
]
const visibilityRules = [
  {
    title: 'Public',
    body: 'Can only browse cars with FREE status.',
  },
  {
    title: 'Customer',
    body: 'Can create a booking and view only their own assigned driver.',
  },
  {
    title: 'Admin',
    body: 'Can manage cars, drivers, customers, and all bookings.',
  },
]
const adminTabDescriptions: Record<AdminTab, string> = {
  cars: 'Manage fleet information and update FREE or BOOKED status.',
  drivers: 'Manage driver profile data and rating points.',
  customers: 'Manage customer records used for booking.',
  bookings: 'Monitor the full booking list and update booking status.',
}

async function api<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as ApiError
    throw new Error(data.message || 'Request failed')
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

function App() {
  const [workspace, setWorkspace] = useState<Workspace>('customer')
  const [auth, setAuth] = useState<AuthState | null>(() => {
    const raw = localStorage.getItem(authStorageKey)
    return raw ? (JSON.parse(raw) as AuthState) : null
  })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [adminTab, setAdminTab] = useState<AdminTab>('cars')
  const [search, setSearch] = useState('')
  const [cars, setCars] = useState<Car[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])

  const [availableCars, setAvailableCars] = useState<Car[]>([])
  const [myBookings, setMyBookings] = useState<Booking[]>([])

  const [carForm, setCarForm] = useState(emptyCar)
  const [driverForm, setDriverForm] = useState(emptyDriver)
  const [customerForm, setCustomerForm] = useState(emptyCustomer)
  const [editingCarId, setEditingCarId] = useState<number | null>(null)
  const [editingDriverId, setEditingDriverId] = useState<number | null>(null)
  const [editingCustomerId, setEditingCustomerId] = useState<number | null>(null)

  const [customerAuthForm, setCustomerAuthForm] = useState(emptyCustomerAuth)
  const [customerAuthMode, setCustomerAuthMode] = useState<CustomerAuthMode>('login')
  const [adminAuthForm, setAdminAuthForm] = useState(emptyAdminAuth)
  const [bookingDescription, setBookingDescription] = useState('')

  const isAdmin = auth?.role === 'ADMIN'

  const activeRows = useMemo(() => {
    if (adminTab === 'cars') return cars.length
    if (adminTab === 'drivers') return drivers.length
    if (adminTab === 'customers') return customers.length
    return bookings.length
  }, [adminTab, bookings.length, cars.length, customers.length, drivers.length])

  const activeBooking = useMemo(
    () => myBookings.find((booking) => booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED') ?? null,
    [myBookings],
  )

  async function refreshAvailableCars() {
    setAvailableCars(await api<Car[]>('/cars/available'))
  }

  async function loadCustomerBookings(currentAuth = auth) {
    if (!currentAuth || currentAuth.role !== 'CUSTOMER') {
      setMyBookings([])
      return
    }
    setMyBookings(await api<Booking[]>('/bookings/my', {}, currentAuth.token))
  }

  async function loadAdmin(tab = adminTab, keyword = search, currentAuth = auth) {
    if (!currentAuth || currentAuth.role !== 'ADMIN') {
      setCars([])
      setDrivers([])
      setCustomers([])
      setBookings([])
      return
    }

    if (tab === 'cars') {
      setCars(await api<Car[]>(`/admin/cars?search=${encodeURIComponent(keyword)}`, {}, currentAuth.token))
    }
    if (tab === 'drivers') {
      setDrivers(await api<Driver[]>(`/admin/drivers?search=${encodeURIComponent(keyword)}`, {}, currentAuth.token))
    }
    if (tab === 'customers') {
      setCustomers(await api<Customer[]>(`/admin/customers?search=${encodeURIComponent(keyword)}`, {}, currentAuth.token))
    }
    if (tab === 'bookings') {
      setBookings(await api<Booking[]>(`/admin/bookings?search=${encodeURIComponent(keyword)}`, {}, currentAuth.token))
    }
  }

  async function syncWorkspace(currentAuth = auth) {
    await refreshAvailableCars()
    await loadCustomerBookings(currentAuth)
    await loadAdmin(adminTab, search, currentAuth)
  }

  async function run(action: () => Promise<void>, success: string) {
    try {
      setLoading(true)
      setMessage('')
      await action()
      setMessage(success)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    syncWorkspace().catch((error: Error) => setMessage(error.message))
  }, [])

  useEffect(() => {
    syncWorkspace(auth).catch((error: Error) => setMessage(error.message))
  }, [auth?.role, auth?.token])

  useEffect(() => {
    if (!isAdmin) return
    loadAdmin(adminTab, search, auth).catch((error: Error) => setMessage(error.message))
  }, [adminTab])

  function persistAuth(nextAuth: AuthState | null) {
    if (nextAuth) {
      localStorage.setItem(authStorageKey, JSON.stringify(nextAuth))
    } else {
      localStorage.removeItem(authStorageKey)
    }
    setAuth(nextAuth)
  }

  async function loginCustomer(mode: 'login' | 'register') {
    await run(async () => {
      const path = mode === 'login' ? '/auth/customer/login' : '/auth/customer/register'
      const payload =
        mode === 'login'
          ? { email: customerAuthForm.email, password: customerAuthForm.password }
          : customerAuthForm
      const nextAuth = await api<AuthState>(path, { method: 'POST', body: JSON.stringify(payload) })
      persistAuth(nextAuth)
      setWorkspace('customer')
      await syncWorkspace(nextAuth)
    }, mode === 'login' ? 'Customer signed in' : 'Customer account created')
  }

  async function loginAdmin(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      const nextAuth = await api<AuthState>('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify(adminAuthForm),
      })
      persistAuth(nextAuth)
      setWorkspace('admin')
      await syncWorkspace(nextAuth)
    }, 'Admin signed in')
  }

  function logout() {
    if (auth) {
      api<void>('/auth/logout', { method: 'POST' }, auth.token).catch(() => undefined)
    }
    persistAuth(null)
    setMyBookings([])
    setCars([])
    setDrivers([])
    setCustomers([])
    setBookings([])
    setMessage('Signed out')
    refreshAvailableCars().catch(() => undefined)
  }

  async function createBooking(event: FormEvent) {
    event.preventDefault()
    if (!auth || auth.role !== 'CUSTOMER') return
    await run(async () => {
      await api<Booking>(
        '/bookings',
        {
          method: 'POST',
          body: JSON.stringify({ description: bookingDescription }),
        },
        auth.token,
      )
      setBookingDescription('')
      await Promise.all([refreshAvailableCars(), loadCustomerBookings(auth)])
    }, 'Booking created')
  }

  async function cancelBooking(id: number) {
    if (!auth || auth.role !== 'CUSTOMER') return
    await run(async () => {
      await api<Booking>(`/bookings/${id}/cancel`, { method: 'PATCH' }, auth.token)
      await Promise.all([refreshAvailableCars(), loadCustomerBookings(auth)])
    }, 'Booking cancelled')
  }

  async function saveCar(event: FormEvent) {
    event.preventDefault()
    if (!auth || auth.role !== 'ADMIN') return
    await run(async () => {
      const payload = { ...carForm, seats: Number(carForm.seats) }
      if (editingCarId) {
        await api<Car>(`/admin/cars/${editingCarId}`, { method: 'PUT', body: JSON.stringify(payload) }, auth.token)
      } else {
        await api<Car>('/admin/cars', { method: 'POST', body: JSON.stringify(payload) }, auth.token)
      }
      setCarForm(emptyCar)
      setEditingCarId(null)
      await Promise.all([loadAdmin('cars', search, auth), refreshAvailableCars()])
    }, 'Car saved')
  }

  async function saveDriver(event: FormEvent) {
    event.preventDefault()
    if (!auth || auth.role !== 'ADMIN') return
    await run(async () => {
      const payload = { ...driverForm, ratingPoint: Number(driverForm.ratingPoint) }
      if (editingDriverId) {
        await api<Driver>(`/admin/drivers/${editingDriverId}`, { method: 'PUT', body: JSON.stringify(payload) }, auth.token)
      } else {
        await api<Driver>('/admin/drivers', { method: 'POST', body: JSON.stringify(payload) }, auth.token)
      }
      setDriverForm(emptyDriver)
      setEditingDriverId(null)
      await loadAdmin('drivers', search, auth)
    }, 'Driver saved')
  }

  async function saveCustomer(event: FormEvent) {
    event.preventDefault()
    if (!auth || auth.role !== 'ADMIN') return
    await run(async () => {
      if (editingCustomerId) {
        await api<Customer>(
          `/admin/customers/${editingCustomerId}`,
          {
            method: 'PUT',
            body: JSON.stringify(customerForm),
          },
          auth.token,
        )
      } else {
        await api<Customer>('/admin/customers', { method: 'POST', body: JSON.stringify(customerForm) }, auth.token)
      }
      setCustomerForm(emptyCustomer)
      setEditingCustomerId(null)
      await loadAdmin('customers', search, auth)
    }, 'Customer saved')
  }

  return (
    <div className="min-h-screen bg-[#f6f8f4] text-zinc-950">
      <header className="bg-[#00b14f] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/75">Ride dispatch</p>
            <h1 className="mt-2 text-3xl font-semibold">Car Booking Management System</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/85">
              Customer only sees free cars and their own assigned driver. Admin gets the full operations board.
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:items-end">
            <div className="inline-flex rounded-full bg-white/12 p-1 backdrop-blur" role="tablist" aria-label="Workspace switch">
              <button
                data-testid="workspace-customer"
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  workspace === 'customer' ? 'bg-white text-[#00843b]' : 'text-white/85'
                }`}
                type="button"
                onClick={() => setWorkspace('customer')}
              >
                Book a ride
              </button>
              <button
                data-testid="workspace-admin"
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  workspace === 'admin' ? 'bg-white text-[#00843b]' : 'text-white/85'
                }`}
                type="button"
                onClick={() => setWorkspace('admin')}
              >
                Admin ops
              </button>
            </div>

            <div className="flex min-h-10 items-center gap-3">
              {message && (
                <span
                  data-testid="app-message"
                  className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm text-white"
                >
                  {message}
                </span>
              )}
              {loading && <span className="text-sm font-medium text-white/90">Working...</span>}
              {auth && (
                <button
                  className="rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-white"
                  type="button"
                  onClick={logout}
                >
                  Sign out {auth.name}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {workspace === 'customer' ? (
          <CustomerWorkspace
            auth={auth}
            customerAuthForm={customerAuthForm}
            setCustomerAuthForm={setCustomerAuthForm}
            customerAuthMode={customerAuthMode}
            setCustomerAuthMode={setCustomerAuthMode}
            availableCars={availableCars}
            bookingDescription={bookingDescription}
            setBookingDescription={setBookingDescription}
            myBookings={myBookings}
            activeBooking={activeBooking}
            loginCustomer={loginCustomer}
            createBooking={createBooking}
            cancelBooking={cancelBooking}
          />
        ) : (
          <AdminWorkspace
            auth={auth}
            adminAuthForm={adminAuthForm}
            setAdminAuthForm={setAdminAuthForm}
            loginAdmin={loginAdmin}
            adminTab={adminTab}
            setAdminTab={setAdminTab}
            search={search}
            setSearch={setSearch}
            loadAdmin={() => loadAdmin(adminTab, search, auth).catch((error: Error) => setMessage(error.message))}
            activeRows={activeRows}
            cars={cars}
            drivers={drivers}
            customers={customers}
            bookings={bookings}
            carForm={carForm}
            setCarForm={setCarForm}
            driverForm={driverForm}
            setDriverForm={setDriverForm}
            customerForm={customerForm}
            setCustomerForm={setCustomerForm}
            saveCar={saveCar}
            saveDriver={saveDriver}
            saveCustomer={saveCustomer}
            editCar={(car) => {
              setEditingCarId(car.id)
              setCarForm(car)
            }}
            editDriver={(driver) => {
              setEditingDriverId(driver.id)
              setDriverForm(driver)
            }}
            editCustomer={(customer) => {
              setEditingCustomerId(customer.id)
              setCustomerForm({ ...customer, password: '' })
            }}
            removeCar={(id) => run(async () => {
              if (!auth || auth.role !== 'ADMIN') return
              await api<void>(`/admin/cars/${id}`, { method: 'DELETE' }, auth.token)
              await Promise.all([loadAdmin('cars', search, auth), refreshAvailableCars()])
            }, 'Car deleted')}
            updateCarStatus={(id, status) => run(async () => {
              if (!auth || auth.role !== 'ADMIN') return
              await api<Car>(
                `/admin/cars/${id}/status`,
                { method: 'PATCH', body: JSON.stringify({ status }) },
                auth.token,
              )
              await Promise.all([loadAdmin('cars', search, auth), refreshAvailableCars()])
            }, 'Car status updated')}
            removeDriver={(id) => run(async () => {
              if (!auth || auth.role !== 'ADMIN') return
              await api<void>(`/admin/drivers/${id}`, { method: 'DELETE' }, auth.token)
              await loadAdmin('drivers', search, auth)
            }, 'Driver deleted')}
            removeCustomer={(id) => run(async () => {
              if (!auth || auth.role !== 'ADMIN') return
              await api<void>(`/admin/customers/${id}`, { method: 'DELETE' }, auth.token)
              await loadAdmin('customers', search, auth)
            }, 'Customer deleted')}
            updateBookingStatus={(id, status) => run(async () => {
              if (!auth || auth.role !== 'ADMIN') return
              await api<Booking>(
                `/admin/bookings/${id}/status`,
                { method: 'PATCH', body: JSON.stringify({ status }) },
                auth.token,
              )
              await Promise.all([loadAdmin('bookings', search, auth), refreshAvailableCars()])
            }, 'Booking status updated')}
            removeBooking={(id) => run(async () => {
              if (!auth || auth.role !== 'ADMIN') return
              await api<void>(`/admin/bookings/${id}`, { method: 'DELETE' }, auth.token)
              await loadAdmin('bookings', search, auth)
            }, 'Booking deleted')}
          />
        )}
      </main>
    </div>
  )
}

function CustomerWorkspace({
  auth,
  customerAuthForm,
  setCustomerAuthForm,
  customerAuthMode,
  setCustomerAuthMode,
  availableCars,
  bookingDescription,
  setBookingDescription,
  myBookings,
  activeBooking,
  loginCustomer,
  createBooking,
  cancelBooking,
}: {
  auth: AuthState | null
  customerAuthForm: typeof emptyCustomerAuth
  setCustomerAuthForm: (value: typeof emptyCustomerAuth) => void
  customerAuthMode: CustomerAuthMode
  setCustomerAuthMode: (value: CustomerAuthMode) => void
  availableCars: Car[]
  bookingDescription: string
  setBookingDescription: (value: string) => void
  myBookings: Booking[]
  activeBooking: Booking | null
  loginCustomer: (mode: 'login' | 'register') => void
  createBooking: (event: FormEvent) => void
  cancelBooking: (id: number) => void
}) {
  const isCustomer = auth?.role === 'CUSTOMER'
  const isAdmin = auth?.role === 'ADMIN'
  const isRegisterMode = customerAuthMode === 'register'

  return (
    <div data-testid="customer-workspace" className="grid gap-8">
      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="grid gap-6">
          <section className="rounded-[28px] bg-white px-6 py-6 shadow-sm ring-1 ring-black/5">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#00a145]">Passenger view</p>
            <h2 className="mt-2 text-3xl font-semibold text-zinc-950">Book fast, then only see your own trip.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600">
              The customer side only exposes what the assignment requires: free cars before booking, and your own
              assigned driver after booking.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {customerJourneySteps.map((step, index) => (
                <JourneyStep key={step} index={index + 1} text={step} />
              ))}
            </div>
          </section>

          {!isCustomer ? (
            <section
              data-testid="customer-auth-section"
              className="grid gap-4 rounded-[28px] bg-white px-6 py-6 shadow-sm ring-1 ring-black/5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="inline-flex rounded-full bg-zinc-100 p-1">
                    <button
                      data-testid="customer-auth-login-tab"
                      className={`rounded-full px-4 py-2 text-sm font-medium ${
                        !isRegisterMode ? 'bg-[#00b14f] text-white' : 'text-zinc-600'
                      }`}
                      type="button"
                      onClick={() => setCustomerAuthMode('login')}
                    >
                      Login
                    </button>
                    <button
                      data-testid="customer-auth-register-tab"
                      className={`rounded-full px-4 py-2 text-sm font-medium ${
                        isRegisterMode ? 'bg-[#00b14f] text-white' : 'text-zinc-600'
                      }`}
                      type="button"
                      onClick={() => setCustomerAuthMode('register')}
                    >
                      Register
                    </button>
                  </div>

                  <h3 className="mt-4 text-2xl font-semibold text-zinc-950">
                    {isRegisterMode ? 'Create customer account' : 'Customer sign in'}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-600">
                    {isRegisterMode
                      ? 'Enter basic customer information, then the new account can immediately create a booking.'
                      : 'Sign in with a seeded account or your own registered account to create a booking.'}
                  </p>
                </div>

                <div className="grid min-w-0 gap-3 rounded-[24px] bg-[#f7faf7] p-4 lg:max-w-xs">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00a145]">
                    {isRegisterMode ? 'Register mode' : 'Demo account'}
                  </p>
                  <p className="text-sm leading-6 text-zinc-600">
                    {isRegisterMode
                      ? 'Required fields are kept minimal so the booking flow stays simple and easy to demonstrate.'
                      : 'Email: demo@carbooking.local'}
                  </p>
                  <p className="text-sm leading-6 text-zinc-600">
                    {isRegisterMode ? 'Name, phone, email, and password.' : 'Password: 27092005'}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <p className="rounded-[20px] bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-700">
                  You are signed in as admin, so booking actions stay locked in this customer workspace.
                </p>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {isRegisterMode && (
                  <>
                    <TextInput
                      label="Name"
                      value={customerAuthForm.name}
                      onChange={(value) => setCustomerAuthForm({ ...customerAuthForm, name: value })}
                    />
                    <TextInput
                      label="Phone"
                      value={customerAuthForm.phone}
                      onChange={(value) => setCustomerAuthForm({ ...customerAuthForm, phone: value })}
                    />
                  </>
                )}
                <TextInput
                  label="Email"
                  value={customerAuthForm.email}
                  onChange={(value) => setCustomerAuthForm({ ...customerAuthForm, email: value })}
                />
                <TextInput
                  label="Password"
                  type="password"
                  value={customerAuthForm.password}
                  onChange={(value) => setCustomerAuthForm({ ...customerAuthForm, password: value })}
                />
              </div>

              <div className="flex flex-wrap gap-3">
                {isRegisterMode ? (
                  <>
                    <button
                      data-testid="customer-register-button"
                      className="rounded-full bg-[#00b14f] px-5 py-3 text-sm font-semibold text-white"
                      type="button"
                      onClick={() => loginCustomer('register')}
                    >
                      Create account
                    </button>
                    <button
                      className="rounded-full border border-zinc-300 px-5 py-3 text-sm font-medium text-zinc-800"
                      type="button"
                      onClick={() => setCustomerAuthMode('login')}
                    >
                      Back to login
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      data-testid="customer-login-button"
                      className="rounded-full bg-[#00b14f] px-5 py-3 text-sm font-semibold text-white"
                      type="button"
                      onClick={() => loginCustomer('login')}
                    >
                      Login
                    </button>
                    <button
                      className="rounded-full border border-zinc-300 px-5 py-3 text-sm font-medium text-zinc-800"
                      type="button"
                      onClick={() => setCustomerAuthMode('register')}
                    >
                      Create new account
                    </button>
                  </>
                )}
              </div>
            </section>
          ) : (
            <section
              data-testid="create-booking-section"
              className="grid gap-5 rounded-[28px] bg-[#101b14] px-6 py-6 text-white shadow-sm"
            >
              <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
                <div>
                  <p className="text-sm font-medium text-white/70">Signed in as</p>
                  <h3 className="mt-2 text-3xl font-semibold">{auth.customer?.name}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                    The booking button does not let you pick any driver manually. The system assigns one free car and
                    the highest-rated driver for your trip.
                  </p>
                </div>

                {activeBooking ? (
                  <div
                    data-testid="assigned-driver-card"
                    className="rounded-[24px] border border-white/10 bg-white/8 px-5 py-5 backdrop-blur"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-white/65">Assigned driver</p>
                    <p className="mt-3 text-xl font-semibold">{activeBooking.driver.name}</p>
                    <div className="mt-3 grid gap-2 text-sm text-white/80">
                      <p>{activeBooking.driver.phone}</p>
                      <p>{activeBooking.car.licenseNumber}</p>
                      <p>Rating {activeBooking.driver.ratingPoint}</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[24px] border border-dashed border-white/15 bg-white/6 px-5 py-5 text-sm leading-6 text-white/75">
                    No driver card is visible until the booking is created successfully.
                  </div>
                )}
              </div>

              <form data-testid="create-booking-form" className="grid gap-3" onSubmit={createBooking}>
                <label className="grid gap-2 text-sm">
                  <span className="text-white/70">Trip note</span>
                  <textarea
                    className="min-h-28 rounded-[22px] border border-white/15 bg-white/8 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-white/30"
                    placeholder="Example: pick up at district 7, office lobby"
                    value={bookingDescription}
                    onChange={(event) => setBookingDescription(event.target.value)}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    data-testid="create-booking-button"
                    className="rounded-full bg-[#00d261] px-5 py-3 text-sm font-semibold text-[#083518]"
                    type="submit"
                  >
                    Create Booking
                  </button>
                  <p className="text-sm text-white/65">
                    Driver roster stays hidden here. You only see the final assignment.
                  </p>
                </div>
              </form>
            </section>
          )}
        </div>

        <div className="grid gap-6">
          <section className="rounded-[28px] bg-[#f1f9f3] p-5 shadow-sm ring-1 ring-black/5">
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricTile label="Free cars now" value={String(availableCars.length)} tone="green" />
              <MetricTile label="My active trips" value={String(activeBooking ? 1 : 0)} tone="dark" />
            </div>

            <div className="mt-4 grid gap-3">
              {visibilityRules.map((rule) => (
                <div key={rule.title} className="rounded-[22px] bg-white px-4 py-4 shadow-sm ring-1 ring-black/5">
                  <p className="text-sm font-semibold text-zinc-950">{rule.title}</p>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">{rule.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section data-testid="available-cars-section" className="rounded-[28px] bg-white px-5 py-5 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-zinc-950">Available cars</h3>
                <p className="mt-1 text-sm text-zinc-500">Only cars with FREE status are shown here.</p>
              </div>
            </div>

            {availableCars.length === 0 && (
              <div className="mt-4 rounded-[22px] border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-500">
                No free car available
              </div>
            )}

            <div className="mt-4 grid gap-3">
              {availableCars.map((car) => (
                <div
                  key={car.id}
                  data-testid="available-car-card"
                  className="rounded-[22px] bg-[#f9fbf9] px-4 py-4 ring-1 ring-black/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-zinc-950">{car.type}</p>
                      <p className="mt-1 text-sm text-zinc-500">{car.licenseNumber}</p>
                    </div>
                    <StatusBadge value={car.status} />
                  </div>
                  <p className="mt-3 text-sm text-zinc-600">{car.description}</p>
                  <p className="mt-3 text-sm font-medium text-zinc-700">{car.seats} seats</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>

      <section data-testid="my-bookings-section" className="grid gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">Booking history</p>
            <h3 className="mt-2 text-2xl font-semibold">My bookings</h3>
          </div>
          <p className="text-sm text-zinc-500">Customer cannot browse other drivers or other customers.</p>
        </div>

        {!isCustomer && (
          <div className="rounded-[24px] border border-dashed border-zinc-300 bg-white px-5 py-8 text-sm text-zinc-500">
            Sign in as a customer to view your own bookings and assigned driver.
          </div>
        )}

        {isCustomer && myBookings.length === 0 && (
          <div className="rounded-[24px] bg-white px-5 py-8 text-sm text-zinc-500 shadow-sm ring-1 ring-black/5">
            No bookings yet.
          </div>
        )}

        {isCustomer && myBookings.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-2">
            {myBookings.map((booking) => (
              <div
                key={booking.id}
                data-testid="my-booking-card"
                className="rounded-[24px] bg-white px-5 py-5 shadow-sm ring-1 ring-black/5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-zinc-950">{booking.car.licenseNumber}</p>
                    <p className="mt-1 text-sm text-zinc-500">{booking.car.type}</p>
                  </div>
                  <StatusBadge value={booking.status} />
                </div>

                <div className="mt-4 grid gap-1 text-sm text-zinc-600">
                  <p>
                    <span className="font-medium text-zinc-800">Driver:</span> {booking.driver.name}
                  </p>
                  <p>
                    <span className="font-medium text-zinc-800">Phone:</span> {booking.driver.phone}
                  </p>
                  <p>
                    <span className="font-medium text-zinc-800">Rating:</span> {booking.driver.ratingPoint}
                  </p>
                  <p>
                    <span className="font-medium text-zinc-800">Created:</span> {formatDateTime(booking.createdAt)}
                  </p>
                </div>

                {booking.description && <p className="mt-4 text-sm leading-6 text-zinc-600">{booking.description}</p>}

                {booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED' && (
                  <button
                    className="mt-5 rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-700"
                    type="button"
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Cancel booking
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function AdminWorkspace({
  auth,
  adminAuthForm,
  setAdminAuthForm,
  loginAdmin,
  adminTab,
  setAdminTab,
  search,
  setSearch,
  loadAdmin,
  activeRows,
  cars,
  drivers,
  customers,
  bookings,
  carForm,
  setCarForm,
  driverForm,
  setDriverForm,
  customerForm,
  setCustomerForm,
  saveCar,
  saveDriver,
  saveCustomer,
  editCar,
  editDriver,
  editCustomer,
  removeCar,
  updateCarStatus,
  removeDriver,
  removeCustomer,
  updateBookingStatus,
  removeBooking,
}: {
  auth: AuthState | null
  adminAuthForm: typeof emptyAdminAuth
  setAdminAuthForm: (value: typeof emptyAdminAuth) => void
  loginAdmin: (event: FormEvent) => void
  adminTab: AdminTab
  setAdminTab: (value: AdminTab) => void
  search: string
  setSearch: (value: string) => void
  loadAdmin: () => void
  activeRows: number
  cars: Car[]
  drivers: Driver[]
  customers: Customer[]
  bookings: Booking[]
  carForm: typeof emptyCar
  setCarForm: (value: typeof emptyCar) => void
  driverForm: typeof emptyDriver
  setDriverForm: (value: typeof emptyDriver) => void
  customerForm: typeof emptyCustomer
  setCustomerForm: (value: typeof emptyCustomer) => void
  saveCar: (event: FormEvent) => void
  saveDriver: (event: FormEvent) => void
  saveCustomer: (event: FormEvent) => void
  editCar: (car: Car) => void
  editDriver: (driver: Driver) => void
  editCustomer: (customer: Customer) => void
  removeCar: (id: number) => void
  updateCarStatus: (id: number, status: CarStatus) => void
  removeDriver: (id: number) => void
  removeCustomer: (id: number) => void
  updateBookingStatus: (id: number, status: BookingStatus) => void
  removeBooking: (id: number) => void
}) {
  const isAdmin = auth?.role === 'ADMIN'

  if (!isAdmin) {
    return (
      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <form
          data-testid="admin-login-form"
          className="grid gap-4 rounded-[28px] bg-white px-6 py-6 shadow-sm ring-1 ring-black/5"
          onSubmit={loginAdmin}
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#00a145]">Operations access</p>
            <h2 className="mt-2 text-3xl font-semibold">Admin login required</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-600">
              This screen is reserved for the admin role. Customer accounts cannot open the full operations dashboard.
            </p>
          </div>

          <TextInput
            label="Email"
            value={adminAuthForm.email}
            onChange={(value) => setAdminAuthForm({ ...adminAuthForm, email: value })}
          />
          <TextInput
            label="Password"
            type="password"
            value={adminAuthForm.password}
            onChange={(value) => setAdminAuthForm({ ...adminAuthForm, password: value })}
          />

          <button className="w-fit rounded-full bg-[#00b14f] px-5 py-3 text-sm font-semibold text-white" type="submit">
            Login as admin
          </button>
        </form>

        <section className="grid gap-4 rounded-[28px] bg-[#101b14] px-6 py-6 text-white shadow-sm">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/65">Visibility rules</p>
            <h3 className="mt-2 text-2xl font-semibold">Admin scope</h3>
            <p className="mt-3 text-sm leading-6 text-white/70">
              The admin side exists to prove role separation. Only this workspace can browse all drivers, all customers,
              and the complete booking list.
            </p>
          </div>

          <RuleRow title="Cars" body="Add, edit, delete, search, and update FREE or BOOKED status." />
          <RuleRow title="Drivers" body="Add, edit, delete, search, and update rating point information." />
          <RuleRow title="Customers & bookings" body="Manage customer records and the full booking list with status updates." />
        </section>
      </section>
    )
  }

  return (
    <div data-testid="admin-dashboard" className="grid gap-6">
      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] bg-white px-6 py-6 shadow-sm ring-1 ring-black/5">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#00a145]">Admin operations</p>
          <h2 className="mt-2 text-3xl font-semibold">Dispatch dashboard</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-600">
            This is the only workspace where the full driver roster, customer directory, and complete booking history are visible.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {(['cars', 'drivers', 'customers', 'bookings'] as AdminTab[]).map((tab) => (
              <button
                key={tab}
                data-testid={`admin-tab-${tab}`}
                className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition ${
                  adminTab === tab ? 'bg-[#00b14f] text-white' : 'bg-zinc-100 text-zinc-700'
                }`}
                type="button"
                onClick={() => setAdminTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          <MetricTile label="Current rows" value={String(activeRows)} tone="green" />
          <MetricTile label="Signed in role" value={auth.role} tone="dark" />
          <div className="rounded-[24px] border border-zinc-200 bg-white px-5 py-5 shadow-sm ring-1 ring-black/5">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Current tab</p>
            <p className="mt-3 text-xl font-semibold capitalize text-zinc-950">{adminTab}</p>
            <p className="mt-2 text-sm leading-6 text-zinc-600">{adminTabDescriptions[adminTab]}</p>
          </div>
        </div>
      </section>

      <section className="rounded-[28px] bg-white px-6 py-6 shadow-sm ring-1 ring-black/5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">Admin control</p>
            <h3 className="mt-2 text-2xl font-semibold capitalize">{adminTab}</h3>
            <p className="mt-2 text-sm leading-6 text-zinc-600">{adminTabDescriptions[adminTab]}</p>
          </div>

          <form
            data-testid="admin-search-form"
            className="flex w-full flex-col gap-2 sm:max-w-xl sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault()
              loadAdmin()
            }}
          >
            <input
              className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#00b14f]"
              placeholder="Search by keyword"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button className="rounded-full bg-zinc-950 px-5 py-3 text-sm font-semibold text-white" type="submit">
              Search
            </button>
          </form>
        </div>

        <div className="mt-6">
          {adminTab === 'cars' && (
            <CarsPanel
              cars={cars}
              form={carForm}
              setForm={setCarForm}
              save={saveCar}
              edit={editCar}
              remove={removeCar}
              updateStatus={updateCarStatus}
            />
          )}

          {adminTab === 'drivers' && (
            <DriversPanel
              drivers={drivers}
              form={driverForm}
              setForm={setDriverForm}
              save={saveDriver}
              edit={editDriver}
              remove={removeDriver}
            />
          )}

          {adminTab === 'customers' && (
            <CustomersPanel
              customers={customers}
              form={customerForm}
              setForm={setCustomerForm}
              save={saveCustomer}
              edit={editCustomer}
              remove={removeCustomer}
            />
          )}

          {adminTab === 'bookings' && (
            <BookingsPanel
              bookings={bookings}
              updateStatus={updateBookingStatus}
              remove={removeBooking}
            />
          )}
        </div>
      </section>
    </div>
  )
}

type CarsPanelProps = {
  cars: Car[]
  form: typeof emptyCar
  setForm: (value: typeof emptyCar) => void
  save: (event: FormEvent) => void
  edit: (car: Car) => void
  remove: (id: number) => void
  updateStatus: (id: number, status: CarStatus) => void
}

function CarsPanel({ cars, form, setForm, save, edit, remove, updateStatus }: CarsPanelProps) {
  return (
    <div className="grid gap-4">
      <form data-testid="car-form" className="grid gap-3 rounded-[24px] bg-[#f7faf7] p-5 md:grid-cols-2" onSubmit={save}>
        <TextInput label="Type" value={form.type} onChange={(value) => setForm({ ...form, type: value })} />
        <TextInput label="License" value={form.licenseNumber} onChange={(value) => setForm({ ...form, licenseNumber: value })} />
        <TextInput label="Seats" type="number" value={String(form.seats)} onChange={(value) => setForm({ ...form, seats: Number(value) })} />
        <SelectInput label="Status" value={form.status} options={carStatuses} onChange={(value) => setForm({ ...form, status: value as CarStatus })} />
        <TextInput label="Description" value={form.description} onChange={(value) => setForm({ ...form, description: value })} wide />
        <button className="w-fit rounded-full bg-[#00b14f] px-5 py-3 text-sm font-semibold text-white md:col-span-2" type="submit">
          Save Car
        </button>
      </form>

      <DataTable headers={['Type', 'License', 'Seats', 'Status', 'Actions']}>
        {cars.map((car) => (
          <tr key={car.id} data-testid="admin-car-row" className="border-t border-zinc-100">
            <td className="px-3 py-3">{car.type}</td>
            <td className="px-3 py-3">{car.licenseNumber}</td>
            <td className="px-3 py-3">{car.seats}</td>
            <td className="px-3 py-3">
              <StatusBadge value={car.status} />
            </td>
            <td className="px-3 py-3">
              <RowActions
                onEdit={() => edit(car)}
                onDelete={() => remove(car.id)}
                extra={
                  <select
                    className="rounded-full border border-zinc-300 bg-white px-3 py-2 text-sm"
                    value={car.status}
                    onChange={(event) => updateStatus(car.id, event.target.value as CarStatus)}
                  >
                    {carStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                }
              />
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  )
}

type DriversPanelProps = {
  drivers: Driver[]
  form: typeof emptyDriver
  setForm: (value: typeof emptyDriver) => void
  save: (event: FormEvent) => void
  edit: (driver: Driver) => void
  remove: (id: number) => void
}

function DriversPanel({ drivers, form, setForm, save, edit, remove }: DriversPanelProps) {
  return (
    <div className="grid gap-4">
      <form data-testid="driver-form" className="grid gap-3 rounded-[24px] bg-[#f7faf7] p-5 md:grid-cols-2" onSubmit={save}>
        <TextInput label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
        <TextInput label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
        <TextInput label="License" value={form.licenseNumber} onChange={(value) => setForm({ ...form, licenseNumber: value })} />
        <TextInput label="Rating" type="number" value={String(form.ratingPoint)} onChange={(value) => setForm({ ...form, ratingPoint: Number(value) })} />
        <button className="w-fit rounded-full bg-[#00b14f] px-5 py-3 text-sm font-semibold text-white md:col-span-2" type="submit">
          Save Driver
        </button>
      </form>

      <DataTable headers={['Name', 'Phone', 'License', 'Rating', 'Actions']}>
        {drivers.map((driver) => (
          <tr key={driver.id} className="border-t border-zinc-100">
            <td className="px-3 py-3">{driver.name}</td>
            <td className="px-3 py-3">{driver.phone}</td>
            <td className="px-3 py-3">{driver.licenseNumber}</td>
            <td className="px-3 py-3">{driver.ratingPoint}</td>
            <td className="px-3 py-3">
              <RowActions onEdit={() => edit(driver)} onDelete={() => remove(driver.id)} />
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  )
}

type CustomersPanelProps = {
  customers: Customer[]
  form: typeof emptyCustomer
  setForm: (value: typeof emptyCustomer) => void
  save: (event: FormEvent) => void
  edit: (customer: Customer) => void
  remove: (id: number) => void
}

function CustomersPanel({ customers, form, setForm, save, edit, remove }: CustomersPanelProps) {
  return (
    <div className="grid gap-4">
      <form data-testid="customer-form" className="grid gap-3 rounded-[24px] bg-[#f7faf7] p-5 md:grid-cols-2" onSubmit={save}>
        <TextInput label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
        <TextInput label="Email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
        <TextInput label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
        <TextInput label="Password" type="password" value={form.password} onChange={(value) => setForm({ ...form, password: value })} />
        <button className="w-fit rounded-full bg-[#00b14f] px-5 py-3 text-sm font-semibold text-white md:col-span-2" type="submit">
          Save Customer
        </button>
      </form>

      <DataTable headers={['Name', 'Email', 'Phone', 'Actions']}>
        {customers.map((customer) => (
          <tr key={customer.id} className="border-t border-zinc-100">
            <td className="px-3 py-3">{customer.name}</td>
            <td className="px-3 py-3">{customer.email}</td>
            <td className="px-3 py-3">{customer.phone}</td>
            <td className="px-3 py-3">
              <RowActions onEdit={() => edit(customer)} onDelete={() => remove(customer.id)} />
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  )
}

function BookingsPanel({
  bookings,
  updateStatus,
  remove,
}: {
  bookings: Booking[]
  updateStatus: (id: number, status: BookingStatus) => void
  remove: (id: number) => void
}) {
  return (
    <DataTable headers={['Customer', 'Car', 'Driver', 'Status', 'Actions']}>
      {bookings.map((booking) => (
        <tr key={booking.id} className="border-t border-zinc-100 align-top">
          <td className="px-3 py-3">
            <div className="grid gap-1">
              <span className="font-medium text-zinc-900">{booking.customer.name}</span>
              <span className="text-xs text-zinc-500">{booking.customer.email}</span>
            </div>
          </td>
          <td className="px-3 py-3">{booking.car.licenseNumber}</td>
          <td className="px-3 py-3">
            <div className="grid gap-1">
              <span className="font-medium text-zinc-900">{booking.driver.name}</span>
              <span className="text-xs text-zinc-500">Rating {booking.driver.ratingPoint}</span>
            </div>
          </td>
          <td className="px-3 py-3">
            <StatusBadge value={booking.status} />
          </td>
          <td className="px-3 py-3">
            <RowActions
              onDelete={() => remove(booking.id)}
              extra={
                <select
                  className="rounded-full border border-zinc-300 bg-white px-3 py-2 text-sm"
                  value={booking.status}
                  onChange={(event) => updateStatus(booking.id, event.target.value as BookingStatus)}
                >
                  {bookingStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              }
            />
          </td>
        </tr>
      ))}
    </DataTable>
  )
}

function JourneyStep({ index, text }: { index: number; text: string }) {
  return (
    <div className="rounded-[22px] bg-[#f7faf7] px-4 py-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00a145]">Step {index}</p>
      <p className="mt-3 text-sm font-medium leading-6 text-zinc-800">{text}</p>
    </div>
  )
}

function RuleRow({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[24px] bg-white/8 px-4 py-4">
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-2 text-sm leading-6 text-white/75">{body}</p>
    </div>
  )
}

function MetricTile({ label, value, tone }: { label: string; value: string; tone: 'green' | 'dark' }) {
  return (
    <div className={`rounded-[24px] px-5 py-5 ${tone === 'green' ? 'bg-[#00b14f] text-white' : 'bg-zinc-950 text-white'}`}>
      <p className="text-sm text-white/70">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  )
}

function TextInput({
  label,
  value,
  onChange,
  type = 'text',
  wide = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  wide?: boolean
}) {
  return (
    <label className={`grid gap-2 text-sm ${wide ? 'md:col-span-2' : ''}`}>
      <span className="text-zinc-600">{label}</span>
      <input
        className="min-w-0 rounded-[18px] border border-zinc-300 bg-white px-4 py-3 outline-none focus:border-[#00b14f]"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

function SelectInput({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="text-zinc-600">{label}</span>
      <select
        className="rounded-[18px] border border-zinc-300 bg-white px-4 py-3 outline-none focus:border-[#00b14f]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  )
}

function DataTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[24px] border border-zinc-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-zinc-50 text-zinc-500">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-3 py-3 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function RowActions({ onEdit, onDelete, extra }: { onEdit?: () => void; onDelete: () => void; extra?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {extra}
      {onEdit && (
        <button className="rounded-full border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800" type="button" onClick={onEdit}>
          Edit
        </button>
      )}
      <button className="rounded-full border border-red-300 px-3 py-2 text-sm font-medium text-red-700" type="button" onClick={onDelete}>
        Delete
      </button>
    </div>
  )
}

function StatusBadge({ value }: { value: string }) {
  const tone = value === 'FREE' || value === 'CREATED' || value === 'CONFIRMED'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : value === 'BOOKED'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-zinc-200 bg-zinc-100 text-zinc-700'

  return <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${tone}`}>{value}</span>
}

function formatDateTime(value: string) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

export default App

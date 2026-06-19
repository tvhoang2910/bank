# Car Booking Management System

Du an nay la he thong dat xe gom:
- `backend`: Spring Boot
- `frontend`: React + Vite

He thong mo phong 2 vai tro:
- `Customer`: dang ky, dang nhap, xem xe dang ranh, tao booking, xem booking cua chinh minh, huy booking cua chinh minh
- `Admin`: dang nhap, quan ly cars, drivers, customers, bookings

## Tai khoan mau

- Admin: `admin@carbooking.local / 27092005`
- Customer: `demo@carbooking.local / 27092005`

## Cong nghe su dung

- Backend: Spring Boot, Spring Security, Java 21
- Frontend: React 19, TypeScript, Vite, Tailwind CSS
- Test: JUnit, Vitest, Playwright
- Luu tru du lieu: `ArrayList` in-memory trong `InMemoryDataStore`

## Cach chay nhanh bang Docker Compose

Day la cach nen dung khi may chua co san moi truong Java, Maven, Node.js.

### 1. Dieu kien

Can cai dat:
- Docker Desktop
- Docker Compose

Kiem tra:

```bash
docker --version
docker compose version
```

### 2. Build va chay he thong

Dung lenh tai thu muc goc cua repo:

```bash
docker compose up --build -d
```

### 3. Truy cap he thong

Sau khi chay xong:

- Frontend: `http://localhost:8088`
- Backend API: `http://localhost:18080/api`

### 4. Kiem tra container

```bash
docker compose ps
```

Neu ca 2 service `backend` va `frontend` deu co trang thai `Up` la OK.

### 5. Dung he thong

```bash
docker compose down
```

### 6. Khi can build lai tu dau

```bash
docker compose down
docker compose up --build -d
```

## Cach chay local khong dung Docker

### Backend

```bash
cd bank_management
mvn spring-boot:run
```

Mac dinh chay tai:

- `http://localhost:8080`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Mac dinh chay tai:

- `http://localhost:5173`

## Cach test

### Backend test

```bash
cd bank_management
mvn test
```

### Frontend unit test

```bash
cd frontend
npm test -- --run
```

### Frontend e2e test

```bash
cd frontend
npm run test:e2e
```

## Cau truc thu muc

```text
bank/
|-- bank_management/    # Spring Boot backend
|-- frontend/           # React frontend
|-- report/             # Bao cao HTML va anh minh hoa
|-- docker-compose.yml
`-- README.md
```

## Tai lieu bao cao

- Nguon bao cao: [report/report.html](report/report.html)
- Anh giao dien: [report/assets](report/assets)

Luu y: `report/report.pdf` la file sinh ra tu HTML, hien dang duoc dua vao `.gitignore`.

## Ghi chu

- Du an dung Spring Boot vi giang vien cho phep, thay cho chuong trinh console Java thuan.
- Van giu dung tinh than OOP cua de bai thong qua cac class `Car`, `Driver`, `Customer`, `Booking`.
- Phan quan ly du lieu dang dung danh sach in-memory de bam sat yeu cau `ArrayList`.

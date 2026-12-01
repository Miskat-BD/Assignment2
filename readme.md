# EventHive – Event & Ticket Booking Platform

EventHive is a backend project I built to manage events and ticket bookings. Users can register and log in, organizers can create and manage their events, and users can book tickets for available events.

I built this project using TypeScript, Express.js, and PostgreSQL.

## Live API

https://event-hive-backend-psi.vercel.app/

## Technologies I Used

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- pg
- JWT
- bcrypt

## Features

- User registration and login
- Create, update, and delete events
- View and search events
- Book and cancel tickets
- View personal bookings
- Automatic seat availability updates
- Authentication and role-based access control

## API Routes

Base URL: `/api/v1`

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/register` | Register |
| POST | `/auth/login` | Login |
| POST | `/events` | Create event |
| GET | `/events` | Get all events |
| GET | `/events/:id` | Get event details |
| PATCH | `/events/:id` | Update event |
| DELETE | `/events/:id` | Delete event |
| POST | `/bookings` | Book tickets |
| GET | `/bookings` | View my bookings |
| PATCH | `/bookings/:id/cancel` | Cancel booking |

## How to Run Locally

Clone the repository:

```bash
git clone https://github.com/Miskat-BD/Assignment2.git
```

Go to the project folder:

```bash
cd Assignment2
```

Install dependencies:

```bash
npm install
```

Create a `.env` file with the required database and JWT configuration.

Start the server:

```bash
npm run dev
```




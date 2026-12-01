# EventHive – Event & Ticket Booking Platform

EventHive is a backend project I built to manage events and ticket bookings. Users can register and log in, organizers can create and manage their events, and users can book tickets for available events.

I built this project using TypeScript, Express.js, and PostgreSQL.

## Technologies I Used

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- pg
- JWT
- bcrypt

## What This Project Can Do

- Users can register and log in.
- Organizers can create, update, and delete their own events.
- Anyone can view and search available events.
- Users can book tickets for events.
- Users can see their own bookings and cancel them.
- Available seats are updated automatically after booking or cancellation.
- Protected routes check user authentication and roles.

## API Routes

Base URL: `/api/v1`

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Log in |
| POST | `/events` | Create an event |
| GET | `/events` | Get all events |
| GET | `/events/:id` | Get a single event |
| PATCH | `/events/:id` | Update an event |
| DELETE | `/events/:id` | Delete an event |
| POST | `/bookings` | Book tickets |
| GET | `/bookings` | View my bookings |
| PATCH | `/bookings/:id/cancel` | Cancel a booking |

## How to Run Locally

First, clone the repository:

```bash
git clone https://github.com/Miskat-BD/Assignment2.git
```

Go to the project folder:

```bash
cd Assignment2
```

Install the dependencies:

```bash
npm install
```

Create a `.env` file in the root folder and add your database and JWT configuration.

Then start the server:

```bash
npm run dev
```

The server will run on the configured port.

## Live API

https://event-hive-backend-psi.vercel.app/

## My Repository

https://github.com/Miskat-BD/Assignment2

---

**Developed by Miskat Ahmed**
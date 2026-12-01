
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
var config, env_default;
var init_env = __esm({
  "src/config/env.ts"() {
    "use strict";
    dotenv.config({
      path: path.join(process.cwd(), ".env")
    });
    config = {
      port: process.env.PORT,
      connectionString: process.env.DATABASE_URL,
      jwtToken: process.env.JWT_SECRET
    };
    env_default = config;
  }
});

// src/db/db.ts
import { Pool } from "pg";
var pool, initDB;
var init_db = __esm({
  "src/db/db.ts"() {
    "use strict";
    init_env();
    pool = new Pool({
      connectionString: env_default.connectionString
    });
    initDB = async () => {
      try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) DEFAULT 'attendee' NOT NULL CHECK (role IN ('attendee' , 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description VARCHAR(255) NOT NULL,
            category VARCHAR(60) NOT NULL,
            date DATE NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INT NOT NULL CHECK(total_seats >= 0),
            available_seats INT NOT NULL CHECK (total_seats >= available_seats AND available_seats >= 0),
            price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
            organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings(
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
            total_price NUMERIC(10,2) NOT NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed' ,'cancelled')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
        `);
        console.log("Database Connected Successfully");
      } catch (error) {
        console.log(error);
      }
    };
  }
});

// src/utils/ApiError.ts
var ApiError;
var init_ApiError = __esm({
  "src/utils/ApiError.ts"() {
    "use strict";
    ApiError = class extends Error {
      statusCode;
      isOperational;
      constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
      }
    };
  }
});

// src/modules/auth/auth.service.ts
import "pg";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import "repl";
var registerUserIntoDB, loginUserFromBD, authService;
var init_auth_service = __esm({
  "src/modules/auth/auth.service.ts"() {
    "use strict";
    init_db();
    init_env();
    init_ApiError();
    registerUserIntoDB = async (payload) => {
      try {
        const { name, email, password, role } = payload;
        if (role && !["organizer", "attendee"].includes(role)) {
          throw new Error("Only attendee and organizer are accepted.");
        }
        const hashPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(`
        INSERT INTO users (name, email, password, role) 
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING *
        `, [name, email, hashPassword, role]);
        delete result.rows[0].password;
        return result;
      } catch (error) {
        if (error.code === "23505") {
          throw new ApiError(409, "Email already registered!");
        }
        throw error;
      }
    };
    loginUserFromBD = async (payload) => {
      const { email, password } = payload;
      const user = await pool.query(`
        SELECT * FROM users WHERE  email=$1
        `, [email]);
      if (user.rowCount === 0) {
        throw new Error("Invalid Credential!");
      }
      const matchedPassword = await bcrypt.compare(password, user.rows[0].password);
      if (!matchedPassword) {
        throw new ApiError(401, "Password not matched!");
      }
      const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role
      };
      const accessToken = jwt.sign(jwtPayload, env_default.jwtToken, { expiresIn: "10d" });
      delete user.rows[0].password;
      return { accessToken, user: user.rows[0] };
    };
    authService = {
      registerUserIntoDB,
      loginUserFromBD
    };
  }
});

// src/utils/ResponseApi.ts
var sendResponse;
var init_ResponseApi = __esm({
  "src/utils/ResponseApi.ts"() {
    "use strict";
    sendResponse = (res, data) => {
      res.status(data.statusCode).json({
        success: data.success,
        message: data.message,
        data: data.data,
        error: data.error
      });
    };
  }
});

// src/modules/auth/auth.controller.ts
var registerUser, loginUser, authHandler;
var init_auth_controller = __esm({
  "src/modules/auth/auth.controller.ts"() {
    "use strict";
    init_auth_service();
    init_ResponseApi();
    registerUser = async (req, res) => {
      try {
        const result = await authService.registerUserIntoDB(req.body);
        sendResponse(res, {
          statusCode: 201,
          success: true,
          message: "User registered successfully",
          data: result.rows[0]
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    loginUser = async (req, res) => {
      try {
        const result = await authService.loginUserFromBD(req.body);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Login successfully",
          data: result
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    authHandler = {
      registerUser,
      loginUser
    };
  }
});

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth;
var init_auth = __esm({
  "src/middleware/auth.ts"() {
    "use strict";
    init_env();
    init_db();
    init_ResponseApi();
    auth = (role) => {
      return async (req, res, next) => {
        try {
          const token = req.headers.authorization;
          if (!token) {
            return sendResponse(res, {
              statusCode: 401,
              success: false,
              message: "Invalid Token"
            });
          }
          const decode = jwt2.verify(token, env_default.jwtToken);
          const user = await pool.query(`
            SELECT * FROM users WHERE email=$1
            `, [decode.email]);
          if (user.rowCount === 0) {
            return sendResponse(res, {
              statusCode: 404,
              success: false,
              message: "User not Found!"
            });
          }
          const allowedRole = Array.isArray(role) ? role : [role];
          if (!allowedRole.includes(decode.role)) {
            return sendResponse(res, {
              statusCode: 403,
              success: false,
              message: "Caller is not an organizer"
            });
          }
          req.user = decode;
          next();
        } catch (error) {
          next(error);
        }
      };
    };
  }
});

// src/types/userRole.ts
var USER_ROLE;
var init_userRole = __esm({
  "src/types/userRole.ts"() {
    "use strict";
    USER_ROLE = {
      organizer: "organizer",
      attendee: "attendee"
    };
  }
});

// src/modules/auth/auth.route.ts
import { Router } from "express";
var router, authroute;
var init_auth_route = __esm({
  "src/modules/auth/auth.route.ts"() {
    "use strict";
    init_app();
    init_auth_controller();
    init_auth();
    init_userRole();
    router = Router();
    router.post("/signup", authHandler.registerUser);
    router.post("/login", authHandler.loginUser);
    authroute = router;
  }
});

// src/modules/events/events.service.ts
var createEventIntoDB, getAllEventsFromDB, getEventByIdFromDB, updateEventByIdIntoDB, deleteEventByIdFromDB, eventService;
var init_events_service = __esm({
  "src/modules/events/events.service.ts"() {
    "use strict";
    init_db();
    init_ApiError();
    createEventIntoDB = async (payload, user) => {
      const { title, description, category, date, location, total_seats, price } = payload;
      const result = await pool.query(`
        INSERT INTO events (title, available_seats, total_seats, description, category, date, location, price,organizer_id)
        VALUES($1, $2, $2, $3, $4, $5, $6, $7, $8) RETURNING * 
        `, [title, total_seats, description, category, date, location, price, user.id]);
      return result;
    };
    getAllEventsFromDB = async (search) => {
      const result = await pool.query(`
        SELECT * FROM events
        WHERE (
            $1::text IS NULL
            OR title ILIKE '%' || $1 || '%'
            OR description ILIKE '%' || $1 || '%'
        )
        ORDER BY created_at DESC;
        `, [search?.trim() || null]);
      return result;
    };
    getEventByIdFromDB = async (id) => {
      if (id <= 0 || !Number.isInteger(id)) {
        throw new ApiError(400, "Invalid Id");
      }
      const event = await pool.query(`
        SELECT * FROM events WHERE id=$1
        `, [id]);
      if (event.rowCount === 0) {
        throw new ApiError(404, "Event Not Found");
      }
      const user = await pool.query(`
            SELECT id,name,email FROM users WHERE id=$1
            `, [event.rows[0].organizer_id]);
      if (user.rowCount === 0) {
        throw new ApiError(404, "Organizer Not Found");
      }
      const eventData = {
        ...event.rows[0],
        organizer: user.rows[0]
      };
      return eventData;
    };
    updateEventByIdIntoDB = async (payload, user, id) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { title, description, category, date, location, total_seats, price } = payload;
        const allowedFields = ["title", "description", "category", "date", "location", "total_seats", "price"];
        const invalidField = Object.keys(payload).filter((field) => !allowedFields.includes(field));
        if (invalidField.length > 0) {
          throw new ApiError(400, "Invalid update fields!");
        }
        if (!Number.isInteger(id) || id <= 0) {
          throw new ApiError(400, "Invalid id!");
        }
        if (Object.keys(payload).length === 0) {
          throw new ApiError(400, "Empty body!");
        }
        const event = await client.query(`
        SELECT * FROM events WHERE id=$1 FOR UPDATE
        `, [id]);
        if (event.rowCount === 0) {
          throw new ApiError(404, "Event not found!");
        }
        if (event.rows[0].organizer_id !== user.id) {
          throw new ApiError(403, "Not the owner!");
        }
        if (total_seats !== void 0 && (!Number.isInteger(total_seats) || total_seats <= 0)) {
          throw new ApiError(400, "Total seats must be a positive integer!");
        }
        if (price !== void 0 && (!Number.isFinite(price) || price < 0)) {
          throw new ApiError(400, "price must be a number greater than or equal to 0");
        }
        const bookingSeat = await client.query(`
            SELECT * FROM bookings WHERE event_id=$1
            `, [event.rows[0].id]);
        const total_booked_seats = bookingSeat.rows.filter((item) => item.status === "confirmed").reduce((sum, item) => sum + item.tickets_booked, 0);
        if (total_seats !== void 0) {
          if (total_seats < total_booked_seats) {
            throw new ApiError(400, "Total seats cannot be less than sold tickets!");
          }
          await client.query(`
                UPDATE events 
                SET 
                total_seats = COALESCE($1, total_seats),
                available_seats=$2
                WHERE id=$3 
                `, [total_seats, total_seats - total_booked_seats, id]);
        }
        const updatedEvent = await client.query(`
            UPDATE events 
            SET 
            title = COALESCE($1, title),
            description = COALESCE($2, description),
            category = COALESCE($3, category),
            date = COALESCE($4, date),
            location = COALESCE($5, location),
            price = COALESCE($6, price),
            updated_at = NOW()
            WHERE id=$7 RETURNING *
            `, [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, price ?? null, id]);
        await client.query("COMMIT");
        return updatedEvent.rows[0];
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    deleteEventByIdFromDB = async (id, user) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        if (!Number.isInteger(id) || id <= 0) {
          throw new ApiError(400, "Invalid id!");
        }
        const event = await client.query(`
            SELECT * FROM events WHERE id=$1 FOR UPDATE
            `, [id]);
        if (event.rowCount === 0) {
          throw new ApiError(404, "Events not found!");
        }
        if (event.rows[0].organizer_id !== user.id) {
          throw new ApiError(403, "Not the owner!");
        }
        const booking = await client.query(`
            SELECT id, status FROM bookings 
            WHERE event_id=$1 AND status='confirmed'
            `, [id]);
        if (booking.rowCount && booking.rowCount > 0) {
          throw new ApiError(400, "Event has confirmed bookings!");
        }
        const deleteEvent = await client.query(`
            DELETE FROM events WHERE id=$1
            `, [id]);
        await client.query("COMMIT");
        return;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    eventService = {
      createEventIntoDB,
      getAllEventsFromDB,
      getEventByIdFromDB,
      updateEventByIdIntoDB,
      deleteEventByIdFromDB
    };
  }
});

// src/modules/events/events.controller.ts
var createEvent, getAllEvents, getEventById, updateEventById, deleteEventById, eventsController;
var init_events_controller = __esm({
  "src/modules/events/events.controller.ts"() {
    "use strict";
    init_ResponseApi();
    init_events_service();
    init_ApiError();
    createEvent = async (req, res) => {
      try {
        const result = await eventService.createEventIntoDB(req.body, req.user);
        sendResponse(res, {
          statusCode: 201,
          success: true,
          message: "Event created successfully",
          data: result.rows[0]
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    getAllEvents = async (req, res) => {
      const { search } = req.query;
      try {
        const result = await eventService.getAllEventsFromDB(search);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Events retrieved successfully",
          data: result.rows
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    getEventById = async (req, res) => {
      try {
        const id = Number(req.params.id);
        const result = await eventService.getEventByIdFromDB(id);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Event retrieved successfully",
          data: result
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    updateEventById = async (req, res) => {
      try {
        const id = Number(req.params.id);
        if (req.body == void 0) {
          throw new ApiError(400, "Empty body!");
        }
        const result = await eventService.updateEventByIdIntoDB(req.body, req.user, id);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Event updated successfully",
          data: result
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    deleteEventById = async (req, res) => {
      try {
        const id = Number(req.params.id);
        const result = await eventService.deleteEventByIdFromDB(id, req.user);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Event deleted successfully",
          data: null
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode,
          success: false,
          message: error.message,
          error
        });
      }
    };
    eventsController = {
      createEvent,
      getAllEvents,
      getEventById,
      updateEventById,
      deleteEventById
    };
  }
});

// src/modules/events/events.route.ts
import { Router as Router2 } from "express";
var router2, eventsRoute;
var init_events_route = __esm({
  "src/modules/events/events.route.ts"() {
    "use strict";
    init_events_controller();
    init_auth();
    init_userRole();
    router2 = Router2();
    router2.post("/", auth(USER_ROLE.organizer), eventsController.createEvent);
    router2.get("/", eventsController.getAllEvents);
    router2.get("/:id", eventsController.getEventById);
    router2.patch("/:id", auth(USER_ROLE.organizer), eventsController.updateEventById);
    router2.delete("/:id", auth(USER_ROLE.organizer), eventsController.deleteEventById);
    eventsRoute = router2;
  }
});

// src/middleware/globalErrorHandler.ts
var globalErrorHandler, globalErrorHandler_default;
var init_globalErrorHandler = __esm({
  "src/middleware/globalErrorHandler.ts"() {
    "use strict";
    globalErrorHandler = ((err, req, res, next) => {
      console.error(err.stack);
      res.status(500).json({
        success: false,
        message: err.message || "Internal Server Error"
      });
    });
    globalErrorHandler_default = globalErrorHandler;
  }
});

// src/modules/bookings/bookings.service.ts
var bookingEventIntoDB, getBookingByIdFromDB, cancelBookingByIdFromDB, bookingService;
var init_bookings_service = __esm({
  "src/modules/bookings/bookings.service.ts"() {
    "use strict";
    init_db();
    init_ApiError();
    bookingEventIntoDB = async (payload, user) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { event_id, tickets_booked } = payload;
        const event = await client.query(`
        SELECT price, organizer_id ,available_seats, date, (date < CURRENT_DATE) AS is_expired FROM events 
        WHERE id=$1 FOR UPDATE
        `, [event_id]);
        if (event.rowCount === 0) {
          throw new ApiError(404, "Event not found!");
        }
        if (event.rows[0].is_expired) {
          throw new ApiError(400, "Event date has already passed");
        }
        if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
          throw new ApiError(400, "Invalid Ticket Quantiy!");
        }
        if (event.rows[0].organizer_id === user.id) {
          throw new ApiError(403, "organizers cannot book their own events");
        }
        if (event.rows[0].available_seats < tickets_booked) {
          throw new ApiError(400, "Sold Out / Insufficient seats");
        }
        await client.query(`
        UPDATE events
        SET available_seats = available_seats - $1
        WHERE id=$2
    `, [tickets_booked, event_id]);
        const result = await client.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES($1, $2, $3, $4) RETURNING *
        `, [event_id, user.id, tickets_booked, event.rows[0].price * tickets_booked]);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    getBookingByIdFromDB = async (user) => {
      const result = await pool.query(`
        SELECT
            bookings.id,

            json_build_object(
            'id', events.id,
            'title', events.title,
            'price', events.price,
            'date', events.date,
            'location', events.location
            ) AS event,
            bookings.tickets_booked,
            bookings.total_price,
            bookings.status,
            bookings.created_at
            FROM bookings
            JOIN events
            ON bookings.event_id = events.id
            WHERE bookings.attendee_id = $1
            ORDER BY bookings.created_at DESC
        `, [user.id]);
      return result.rows;
    };
    cancelBookingByIdFromDB = async (user, id) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const booking = await client.query(`
        SELECT * FROM bookings WHERE id=$1 FOR UPDATE
        `, [id]);
        if (booking.rowCount === 0) {
          throw new ApiError(404, "Booking not found!");
        }
        if (user.id !== booking.rows[0].attendee_id) {
          throw new ApiError(403, "Booking belongs to another user");
        }
        if (booking.rows[0].status === "cancelled") {
          throw new ApiError(409, "Booking already cancelled");
        }
        const event = await client.query(`
        SELECT available_seats, date , (date < CURRENT_DATE) AS is_expired 
        FROM events WHERE id= $1 FOR UPDATE
        `, [booking.rows[0].event_id]);
        if (event.rowCount === 0) {
          throw new ApiError(404, "Event not found!");
        }
        if (event.rows[0].is_expired) {
          throw new ApiError(400, "Event already passed");
        }
        const updateBookingStatus = await client.query(`
        UPDATE bookings SET status='cancelled' WHERE id=$1 RETURNING *
        `, [booking.rows[0].id]);
        const updateEventSeat = await client.query(`
        UPDATE events SET available_seats=$1 WHERE id=$2 
        `, [event.rows[0].available_seats + booking.rows[0].tickets_booked, booking.rows[0].event_id]);
        await client.query("COMMIT");
        return updateBookingStatus.rows[0];
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    bookingService = {
      bookingEventIntoDB,
      getBookingByIdFromDB,
      cancelBookingByIdFromDB
    };
  }
});

// src/modules/bookings/bookings.controller.ts
var bookingEvent, getBookingById, cancelBookingById, bookingController;
var init_bookings_controller = __esm({
  "src/modules/bookings/bookings.controller.ts"() {
    "use strict";
    init_ResponseApi();
    init_bookings_service();
    bookingEvent = async (req, res) => {
      try {
        const result = await bookingService.bookingEventIntoDB(req.body, req.user);
        sendResponse(res, {
          statusCode: 201,
          success: true,
          message: "Tickets booked successfully",
          data: result.rows[0]
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode || 500,
          success: false,
          message: error.message,
          error
        });
      }
    };
    getBookingById = async (req, res) => {
      try {
        const result = await bookingService.getBookingByIdFromDB(req.user);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Bookings retrieved successfully",
          data: result
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode,
          success: false,
          message: error.message,
          error
        });
      }
    };
    cancelBookingById = async (req, res) => {
      const id = Number(req.params.id);
      try {
        const result = await bookingService.cancelBookingByIdFromDB(req.user, id);
        sendResponse(res, {
          statusCode: 200,
          success: true,
          message: "Booking cancelled successfully",
          data: result
        });
      } catch (error) {
        sendResponse(res, {
          statusCode: error.statusCode,
          success: false,
          message: error.message,
          error
        });
      }
    };
    bookingController = {
      bookingEvent,
      getBookingById,
      cancelBookingById
    };
  }
});

// src/modules/bookings/bookings.route.ts
import { Router as Router3 } from "express";
var router3, bookingRoute;
var init_bookings_route = __esm({
  "src/modules/bookings/bookings.route.ts"() {
    "use strict";
    init_bookings_controller();
    init_auth();
    init_userRole();
    router3 = Router3();
    router3.post("/", auth([USER_ROLE.attendee, USER_ROLE.organizer]), bookingController.bookingEvent);
    router3.get("/", auth([USER_ROLE.organizer, USER_ROLE.attendee]), bookingController.getBookingById);
    router3.patch("/:id/cancel", auth([USER_ROLE.attendee, USER_ROLE.organizer]), bookingController.cancelBookingById);
    bookingRoute = router3;
  }
});

// src/app.ts
import express from "express";
var app2, app_default;
var init_app = __esm({
  "src/app.ts"() {
    "use strict";
    init_auth_route();
    init_events_route();
    init_globalErrorHandler();
    init_bookings_route();
    app2 = express();
    app2.use(express.json());
    app2.use(express.urlencoded({ extended: true }));
    app2.get("/", (req, res) => {
      res.send("Hello World!");
    });
    app2.use("/api/v1/auth", authroute);
    app2.use("/api/v1/events", eventsRoute);
    app2.use("/api/v1/bookings", bookingRoute);
    app2.use(globalErrorHandler_default);
    app_default = app2;
  }
});

// src/server.ts
var require_server = __commonJS({
  "src/server.ts"() {
    init_app();
    init_env();
    init_db();
    var main = async () => {
      initDB();
      app_default.listen(env_default.port, () => {
        console.log(`Server Running on ${env_default.port}`);
      });
    };
    main();
  }
});
export default require_server();
//# sourceMappingURL=server.mjs.map
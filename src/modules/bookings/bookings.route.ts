import { Router } from "express";
import { bookingController } from "./bookings.controller";
import { auth } from "../../middleware/auth";
import { USER_ROLE, type Role } from "../../types/userRole";

const router = Router()

router.post("/", auth([USER_ROLE.attendee, USER_ROLE.organizer] as Role[]), bookingController.bookingEvent)
router.get("/", auth([USER_ROLE.organizer, USER_ROLE.attendee] as Role[]), bookingController.getBookingById)
router.patch("/:id/cancel", auth([USER_ROLE.attendee, USER_ROLE.organizer] as Role[]), bookingController.cancelBookingById)

export const bookingRoute = router;
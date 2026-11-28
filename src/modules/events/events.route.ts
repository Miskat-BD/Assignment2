import { Router } from "express";
import { eventsController } from "./events.controller";
import { auth } from "../../middleware/auth";
import { USER_ROLE, type Role } from "../../types/userRole";

const router = Router()

router.post('/',auth(USER_ROLE.organizer as Role), eventsController.createEvent)
export const eventsRoute = router
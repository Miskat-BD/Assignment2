import { Router } from "express";
import { eventsController } from "./events.controller";

const router = Router()

router.post('/', eventsController.createEvent)
export const eventsRoute = router
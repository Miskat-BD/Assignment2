import { Router } from "express";
import app from "../../app";
import { authHandler } from "./auth.controller";

const router = Router()

router.post("/signup", authHandler.registerUser)
router.post("/login", authHandler.loginUser)

export const authroute = router;
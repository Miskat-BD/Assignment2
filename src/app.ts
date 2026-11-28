import express, { type Application, type Request, type Response } from "express"
import { authroute } from "./modules/auth/auth.route";
import { eventsRoute } from "./modules/events/events.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
const app: Application = express()

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/', (req: Request, res: Response) => {
    res.send('Hello World!')
})

app.use("/api/v1/auth", authroute)
app.use("/api/v1/events", eventsRoute)

app.use(globalErrorHandler)

export default app;
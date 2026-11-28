import express, { type Application, type Request, type Response } from "express"
import { authroute } from "./modules/auth/auth.route";
const app: Application = express()

app.use(express.json())
app.use(express.urlencoded({extended: true}))

app.get('/', (req: Request, res: Response) => {
    res.send('Hello World!')
})

app.use("/api/v1/auth", authroute)




export default app;
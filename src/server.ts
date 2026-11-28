import app from "./app";
import config from "./config/env";
import { initDB } from "./db/db";
const main = async () => {
    initDB()
    app.listen(config.port, () => {
        console.log(`Server Running on ${config.port}`)
    })
}

main()
import app from "./app";
import config from "./config/env";
const main = () => {
    app.listen(config.port, () => {
        console.log(`Server Running on ${config.port}`)
    })
}

main()
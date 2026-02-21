const mongoose = require("mongoose");
async function dbConnected() {
    try {
        await mongoose.connect(process.env.dbUrl)
    } catch (error) {
        console.log(`DB connection error:${error.message}`)
        throw new Error(`DB connection error:${error.message}`)
    }
}

module.exports = dbConnected;
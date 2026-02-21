require("dotenv").config();
const express = require("express");
const cors = require("cors");              // ← qo'shildi
const mainRouter = require("./router/main.routes");
const dbConnected = require("./lib/db.service");

dbConnected().catch(() => process.exit(1));

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5500",           
    "http://127.0.0.1:5500",
    "http://localhost:3000",           
    "http://127.0.0.1:3000"
  ],
  credentials: true,                   
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept"]
}));



app.use(express.json());
app.use("/api", mainRouter);
app.use('/uploads', express.static('public/uploads'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server is running on ${PORT}-port`));
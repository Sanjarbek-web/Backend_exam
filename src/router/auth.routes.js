const { Router } = require("express");
const authController = require("../controller/auth.controller");  

const authRouter = Router();

authRouter.post("/register", authController.REGISTER);
authRouter.post("/login", authController.LOGIN);
authRouter.post("/verify", authController.VERIFY);
authRouter.post("/resend-otp", authController.RESEND_OTP);
authRouter.post("/forgot-password", authController.FORGOT_PASSWORD);
authRouter.post("/reset-password", authController.RESET_PASSWORD);
authRouter.post("/refresh", authController.REFRESH);

module.exports = authRouter;
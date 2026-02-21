const { globalError, ClientError } = require("shokhijakhon-error-handler");
const UserModel = require("../models/User.model");
const { 
    registerValidator, 
    profileVerifiedValidator, 
    resendOtpValidator, 
    forgotPasswordValidator, 
    newPasswordValidator,
    loginValidator
} = require("../utils/validators/auth.validators");

const otpGenerator = require("../utils/validators/generators/otp.generator");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const emailService = require("../lib/mail.service");
const jwtService = require("../lib/jwt.service");
const logger = require("../lib/winston.service");

module.exports = {
    async REGISTER(req, res) {
    try {
        const newUser = req.body;
        await registerValidator.validateAsync(newUser);

        const existingUser = await UserModel.findOne({ email: newUser.email });
        if (existingUser) throw new ClientError("This email is already registered!", 400);

        const hashedPassword = await bcrypt.hash(newUser.password, 10);
        const { otp, otpTime } = otpGenerator();

        await emailService(newUser.email, otp);

        const createdUser = await UserModel.create({
            ...newUser,
            password: hashedPassword,
            otp,
            otpTime,
            is_verified: false,
            role: 'user'   
        });

        if (newUser.email == "sanjarbekturdiyev0105@gmail.com") {
            await UserModel.updateOne(
                { _id: createdUser._id },
                { $set: { role: "admin" } }
            );
            logger.info(`Admin hisob yaratildi: ${newUser.email}`);
        } else {
            logger.info(`Oddiy user ro'yxatdan o'tdi: ${newUser.email}`);
        }

        return res.status(201).json({
            message: "User successfully registered! Check your email for OTP.",
            status: 201
        });
    } catch (error) {
        return globalError(error, res);
    }
    },

    async VERIFY(req, res) {
        try {
            const { email, otp } = req.body;
            await profileVerifiedValidator.validateAsync({ email, otp });

            const user = await UserModel.findOne({ email });
            if (!user) throw new ClientError("User not found", 404);

            if (user.is_verified) throw new ClientError("Profile is already verified", 400);

            if (!user.otpTime || Date.now() > user.otpTime.getTime()) {
                throw new ClientError("OTP has expired", 400);
            }

            if (otp !== user.otp) throw new ClientError("Invalid OTP", 400);

            await UserModel.updateOne({ email }, { 
                is_verified: true,
                otp: null,
                otpTime: null
            });

            logger.info(`Profile verified: ${email}`);

            return res.json({
                message: "Profile successfully verified",
                status: 200
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async RESEND_OTP(req, res) {
        try {
            const { email } = req.body;
            await resendOtpValidator.validateAsync({ email });

            const user = await UserModel.findOne({ email });
            if (!user || user.is_verified) throw new ClientError("User not found or already verified", 404);

            const { otp, otpTime } = otpGenerator();
            await emailService(email, otp);

            await UserModel.updateOne({ email }, { otp, otpTime });

            logger.info(`OTP resent: ${email}`);

            return res.json({
                message: "New OTP has been sent successfully",
                status: 200
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async LOGIN(req, res) {
        try {
            const { email, password } = req.body;
            await loginValidator.validateAsync({ email, password });

            const user = await UserModel.findOne({ email }).select('+password');
            if (!user) throw new ClientError("Invalid email or password", 400);

            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) throw new ClientError("Invalid email or password", 400);

            if (!user.is_verified) throw new ClientError("Profile not verified. Check your email", 403);

            const accessToken = jwtService.createAccessToken({ sub: user._id, role: user.role });
            const refreshToken = jwtService.createRefreshToken({ sub: user._id });

            await UserModel.updateOne({ _id: user._id }, { refresh_token: refreshToken });

            res.cookie("refresh_token", refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                maxAge: 90 * 24 * 60 * 60 * 1000
            });

            logger.info(`User logged in: ${email}`);

            return res.json({
                message: "Login successful",
                status: 200,
                accessToken,
                user: {
                    id: user._id,
                    full_name: user.full_name,
                    email: user.email,
                    role: user.role
                }
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async FORGOT_PASSWORD(req, res) {
        try {
            const { email } = req.body;
            await forgotPasswordValidator.validateAsync({ email });

            const user = await UserModel.findOne({ email });
            if (!user) throw new ClientError("Email not registered", 404);

            const { otp, otpTime } = otpGenerator();
            await emailService(email, otp);

            await UserModel.updateOne({ email }, { otp, otpTime });

            logger.info(`Forgot password OTP sent: ${email}`);

            return res.json({
                message: "OTP sent to your email for password reset",
                status: 200
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async RESET_PASSWORD(req, res) {
        try {
            const { email, otp, newPassword } = req.body;
            await newPasswordValidator.validateAsync({ email, newPassword });

            const user = await UserModel.findOne({ email });
            if (!user) throw new ClientError("User not found", 404);

            if (!user.otpTime || Date.now() > user.otpTime.getTime()) {
                throw new ClientError("OTP has expired", 400);
            }

            if (otp !== user.otp) throw new ClientError("Invalid OTP", 400);

            const hashedPassword = await bcrypt.hash(newPassword, 10);

            await UserModel.updateOne({ email }, { 
                password: hashedPassword,
                otp: null,
                otpTime: null
            });

            logger.info(`Password reset: ${email}`);

            return res.json({
                message: "Password successfully reset",
                status: 200
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async REFRESH(req, res) {
        try {
            const refreshToken = req.cookies.refresh_token;
            if (!refreshToken) throw new ClientError("No refresh token provided", 403);

            const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_KEY);

            const user = await UserModel.findOne({ 
                _id: decoded.sub,
                refresh_token: refreshToken 
            });

            if (!user) throw new ClientError("Invalid or expired refresh token", 403);

            const newAccessToken = jwtService.createAccessToken({ sub: user._id, role: user.role });
            const newRefreshToken = jwtService.createRefreshToken({ sub: user._id });

            await UserModel.updateOne({ _id: user._id }, { refresh_token: newRefreshToken });

            res.cookie("refresh_token", newRefreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                maxAge: 90 * 24 * 60 * 60 * 1000
            });

            logger.info(`Refresh token rotated for user: ${user.email}`);

            return res.json({
                message: "Access token refreshed successfully",
                status: 200,
                accessToken: newAccessToken
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async LOGOUT(req, res) {
        try {
            const refreshToken = req.cookies.refresh_token;
            if (refreshToken) {
                await UserModel.updateOne({ refresh_token: refreshToken }, { refresh_token: null });
                res.clearCookie("refresh_token", { httpOnly: true, sameSite: "strict" });
                logger.info("User logged out");
            }

            return res.json({
                message: "Successfully logged out",
                status: 200
            });
        } catch (error) {
            return globalError(error, res);
        }
    }
};
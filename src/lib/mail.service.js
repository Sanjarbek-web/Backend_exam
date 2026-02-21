require("dotenv").config();
const nodemailer = require("nodemailer");

const emailService = async (email, otp) => {
    const transport = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.SMTP_EMAIL,
            pass: process.env.SMTP_PASS 
        }
    });

    await transport.sendMail({
        from: process.env.SMTP_EMAIL,
        to: email,
        subject: `Stadium project: library email verify`,
        text: `OTP: ${otp}, ushbu password faqat 2 daqiqa amal qiladi`
    });
}

module.exports = emailService;
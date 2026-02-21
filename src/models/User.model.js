const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    full_name: {
        type: String,
        required: true,
        trim: true,
        
    },
    age: {
        type: Number,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
       match: [
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            "To'g'ri email manzilini kiriting"
        ]
    }, 
    password: {
        type: String,
        required: true,
        minlength: 6,
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },
    otp: {
        type: String
    },
    otpTime: {
        type: Date
    },
    is_verified: {
        type: Boolean
    },
    refresh_token: {
        type: String
    },
    resetPasswordToken: {
        type: String
    },
    resetPasswordExpire: {
        type: Date
    }
}, {
    versionKey: false,
    timestamps: true
});


module.exports = mongoose.model("users", userSchema);
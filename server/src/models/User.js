const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,   
        lowercase: true,
    },
    password: {
        type: String,
        required: true,
        minlength: 6    
    },
    phone: {
        type: String,
        default: "",
        trim: true
    },
    avatar: {
        type: String,
        default: ""
    },
    targetJobRole: {
        type: String,
        default: "",
        trim: true
    },
    experienceLevel: {
        type: String,
        enum: ["", "Fresher", "Junior", "Mid", "Senior"],
        default: ""
    },
    weeklyGoal: {
        type: Number,
        default: 5,
        min: 1,
        max: 30
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10);
});
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};
module.exports = mongoose.model('User', userSchema);
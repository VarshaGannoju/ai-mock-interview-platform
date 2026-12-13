const jwt = require("jsonwebtoken");
const User = require("../models/User.js");

const ALLOWED_EXPERIENCE_LEVELS = ["", "Fresher", "Junior", "Mid", "Senior"];

const signToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const formatUserResponse = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  avatar: user.avatar || "",
  targetJobRole: user.targetJobRole || "",
  experienceLevel: user.experienceLevel || "",
  createdAt: user.createdAt,
});

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    const exists = await User.findOne({ email });
    if (exists)
      return res.status(409).json({ message: "Email already in use" });

    const user = await User.create({ name, email, password });
    const token = signToken(user._id.toString());

    res.status(201).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken(user._id.toString());

    res.json({
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user: formatUserResponse(user) });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

const updateProfile = async (req, res) => {
  try {
    const {
      name,
      phone = "",
      avatar = "",
      targetJobRole = "",
      experienceLevel = "",
    } = req.body;

    const trimmedName = String(name || "").trim();
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 80) {
      return res
        .status(400)
        .json({ message: "Full name must be between 2 and 80 characters" });
    }

    const trimmedPhone = String(phone || "").trim();
    if (trimmedPhone && !/^[+\d\s().-]{7,20}$/.test(trimmedPhone)) {
      return res
        .status(400)
        .json({ message: "Please enter a valid phone number" });
    }

    const trimmedRole = String(targetJobRole || "").trim();
    if (trimmedRole.length > 100) {
      return res
        .status(400)
        .json({ message: "Target job role must be 100 characters or fewer" });
    }

    const normalizedLevel = String(experienceLevel || "").trim();
    if (!ALLOWED_EXPERIENCE_LEVELS.includes(normalizedLevel)) {
      return res.status(400).json({
        message: "Experience level must be Fresher, Junior, Mid, or Senior",
      });
    }

    const avatarValue = String(avatar || "").trim();
    if (avatarValue) {
      const isValidDataUrl =
        /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
          avatarValue,
        );
      const isValidHttpUrl = /^https?:\/\/.+/i.test(avatarValue);
      if (!isValidDataUrl && !isValidHttpUrl) {
        return res
          .status(400)
          .json({ message: "Invalid profile picture format" });
      }
      if (avatarValue.length > 1_400_000) {
        return res
          .status(400)
          .json({ message: "Profile picture is too large (max ~1MB)" });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      {
        name: trimmedName,
        phone: trimmedPhone,
        avatar: avatarValue,
        targetJobRole: trimmedRole,
        experienceLevel: normalizedLevel,
      },
      { new: true, runValidators: true },
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      message: "Profile updated successfully",
      user: formatUserResponse(updatedUser),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res
        .status(400)
        .json({ message: "All password fields are required" });
    }

    if (String(newPassword).length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    if (newPassword !== confirmPassword) {
      return res
        .status(400)
        .json({ message: "New password and confirm password do not match" });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from current password",
      });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    return res.json({ message: "Password changed successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
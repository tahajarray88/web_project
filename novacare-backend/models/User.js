const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
    },

    role: {
      type: String,
      enum: ["patient", "doctor", "nurse", "receptionist", "admin"],
      default: "patient",
    },

    status: {
      type: String,
      enum: ["active", "pending", "rejected"],
      default: "active",
    },

    phone: {
      type: String,
      default: "",
    },

    dateOfBirth: {
      type: Date,
    },

    gender: {
      type: String,
      enum: ["female", "male", "other", "prefer_not_to_say"],
      default: "prefer_not_to_say",
    },

    country: {
      type: String,
      default: "",
    },

    city: {
      type: String,
      default: "",
    },

    specialty: {
      type: String,
      default: "",
    },

    qualification: {
      type: String,
      default: "",
    },

    licenseNumber: {
      type: String,
      default: "",
      trim: true,
    },

    yearsExperience: {
      type: Number,
      default: 0,
      min: 0,
      max: 70,
    },

    clinic: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// ==========================================
// PASSWORD HASHING
// ==========================================

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);

  this.password = await bcrypt.hash(this.password, salt);
});

// ==========================================
// PASSWORD COMPARISON
// ==========================================

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model("User", userSchema);

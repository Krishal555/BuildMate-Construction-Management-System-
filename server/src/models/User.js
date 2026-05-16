import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Core User Information
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name must not exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, "Please provide a valid email"],
    },
    passwordHash: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Don't return by default
    },

    // Contact Information
    phone: {
      type: String,
      trim: true,
    },
    countryCode: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },

    // Professional Details
    company: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    profilePicture: {
      type: String,
      default: "",
    },

    // Verification & Professional Credentials
    verified: {
      type: Boolean,
      default: false,
      index: true,
    },
    certificationPhoto: String,
    licenseNumber: {
      type: String,
      trim: true,
    },

    // Role & Access Control
    role: {
      type: String,
      enum: {
        values: ["client", "project_manager", "engineer", "supplier", "contractor", "admin"],
        message: "Invalid role specified",
      },
      default: "client",
      index: true,
    },
    customRole: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      sparse: true,
    },

    // Account Status & Security
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    loginAttempts: {
      type: Number,
      default: 0,
      min: [0, "Login attempts cannot be negative"],
    },
    lockedUntil: {
      type: Date,
      default: null,
    },

    // User Preferences
    notificationSettings: {
      emailAlerts: {
        type: Boolean,
        default: true,
      },
      orderUpdates: {
        type: Boolean,
        default: true,
      },
      securityAlerts: {
        type: Boolean,
        default: true,
      },
      marketing: {
        type: Boolean,
        default: false,
      },
    },

    accessibilitySettings: {
      darkMode: {
        type: Boolean,
        default: true,
      },
      highContrast: {
        type: Boolean,
        default: false,
      },
      fontSize: {
        type: String,
        enum: {
          values: ["small", "medium", "large"],
          message: "Font size must be small, medium, or large",
        },
        default: "medium",
      },
      animations: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for Performance Optimization
userSchema.index({ createdAt: -1 });

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  return this.name || "";
});

// Pre-save hook for data normalization
userSchema.pre("save", function (next) {
  // Ensure email is lowercase
  if (this.isModified("email")) {
    this.email = this.email.toLowerCase();
  }

  // Trim string fields
  if (this.name) this.name = this.name.trim();
  if (this.company) this.company = this.company.trim();
  if (this.address) this.address = this.address.trim();

  next();
});

// Method to check if account is locked
userSchema.methods.isAccountLocked = function () {
  return this.lockedUntil && this.lockedUntil > new Date();
};

// Method to increment login attempts
userSchema.methods.incrementLoginAttempts = function () {
  // If account was previously locked, reset attempts
  if (this.lockedUntil && this.lockedUntil < new Date()) {
    this.loginAttempts = 1;
    this.lockedUntil = null;
  } else {
    this.loginAttempts += 1;

    // Lock account after 5 attempts for 15 minutes
    if (this.loginAttempts >= 5) {
      this.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    }
  }
};

// Method to reset login attempts on successful login
userSchema.methods.resetLoginAttempts = function () {
  this.loginAttempts = 0;
  this.lockedUntil = null;
  this.lastLogin = new Date();
};

// Middleware to exclude passwordHash from queries by default
userSchema.query.withoutPassword = function () {
  return this.select("-passwordHash");
};

// Method to check if user is super admin
userSchema.methods.isAdmin = function () {
  return this.role === "admin";
};

// Method to check if user has permission
userSchema.methods.hasPermission = function (requiredRole) {
  const roleHierarchy = {
    admin: 5,
    project_manager: 4,
    engineer: 3,
    contractor: 2,
    supplier: 1,
    client: 0,
  };

  return roleHierarchy[this.role] >= roleHierarchy[requiredRole];
};

export default mongoose.model("User", userSchema);

import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { fileTypeFromBuffer } from "file-type";
import { products as catalog } from "../src/data/products.js";



const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());




const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

dotenv.config({
  path: [
    path.join(projectRoot, ".env.local"),
    path.join(projectRoot, ".env"),
  ],
});

// ==========================================
// CLOUDINARY CONFIGURATION
// ==========================================

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ==========================================
// PROFILE IMAGE UPLOAD CONFIGURATION
// ==========================================

const profileUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },

  fileFilter: (request, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Only JPG, PNG and WEBP images are allowed.");
      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  },
});

const port = Number(process.env.PORT || 4000);
const isProduction = process.env.NODE_ENV === "production";
const sessionCookie = "blz_session";

const orderReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const mongoUri = process.env.MONGODB_URI?.trim();

if (!mongoUri) {
  throw new Error("MONGODB_URI is missing from .env.local");
}

if (/<[^>]+>|replace-with|db_password/i.test(mongoUri)) {
  throw new Error("MONGODB_URI still contains placeholder values.");
}

// JWT security
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters.");
}

// const mongoUri = process.env.MONGODB_URI?.trim();
// if (!mongoUri) {
//   throw new Error("MONGODB_URI must be configured before starting the API.");
// }
// if (/<[^>]+>|replace-with|db_password/i.test(mongoUri)) {
//   throw new Error("MONGODB_URI still contains placeholder values.");
// }
// try {
//   const parsedMongoUri = new URL(mongoUri);
//   if (
//     !["mongodb:", "mongodb+srv:"].includes(parsedMongoUri.protocol) ||
//     !parsedMongoUri.hostname ||
//     parsedMongoUri.hash
//   ) {
//     throw new Error();
//   }
// } catch {
//   throw new Error("MONGODB_URI is invalid. URL-encode reserved characters in credentials.");
// }
// if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
//   throw new Error("Set JWT_SECRET to a random secret of at least 32 characters.");
// }
// Logged-in customer: only their own orders

app.get(
  "/api/orders/my",
  orderReadLimiter,
  requireUser,
  async (request, response, next) => {
    try {
      if (request.user.role !== "customer") {
        return response.status(403).json({
          message: "Customer account access is required.",
        });
      }

      const requestedLimit = Number.parseInt(request.query.limit, 10);
      const limit = Number.isInteger(requestedLimit)
        ? Math.min(Math.max(requestedLimit, 1), 10)
        : 5;

      // Never accept customerId from the browser.
      const customerId = request.user._id;

      const orders = await Order.find({ customerId })
        .select(
          "orderNumber items productTotal deliveryCharge discount amount currency status paymentMethod createdAt"
        )
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit)
        .lean();

      const [totalOrders, pendingOrders, deliveredOrders] =
        await Promise.all([
          Order.countDocuments({ customerId }),
          Order.countDocuments({
            customerId,
            status: { $in: ["Pending", "Confirmed", "Processing"] },
          }),
          Order.countDocuments({ customerId, status: "Delivered" }),
        ]);

      return response.json({
        orders: orders.map((order) => ({
          id: String(order._id),
          orderNumber: order.orderNumber,
          items: order.items.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
          productTotal: order.productTotal,
          deliveryCharge: order.deliveryCharge,
          discount: order.discount,
          amount: order.amount,
          currency: order.currency,
          status: order.status,
          paymentMethod: order.paymentMethod,
          createdAt: order.createdAt,
        })),
        summary: {
          totalOrders,
          pendingOrders,
          deliveredOrders,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
        // PROFILE PICTURE
    profileImage: {
      type: String,
      default: "",
    },

    profileImagePublicId: {
      type: String,
      default: "",
      select: false,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["customer", "seller", "admin"],
      default: "customer",
      required: true,
    },
    sessionVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
  },
  { timestamps: true },
);
const User = mongoose.model("User", userSchema);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: [{
      productId: { type: Number, required: true },
      name: { type: String, required: true },
      unitPrice: { type: Number, required: true },
      quantity: { type: Number, required: true, min: 1 },
    }],
    productTotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, required: true, default: 0, min: 0 },
    discount: { type: Number, required: true, default: 0, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "BDT" },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled", "Refunded"],
      default: "Pending",
    },
    paymentMethod: { type: String, required: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true },
);
const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true },
    paymentMethod: {
      type: String,
      enum: ["Cash on Delivery", "bKash", "Nagad", "Visa", "Mastercard"],
      required: true,
    },
    gateway: { type: String, enum: ["COD", "SSLCommerz", "bKash", "Nagad"], required: true },
    transactionId: { type: String, unique: true, sparse: true, index: true },
    gatewaySessionId: { type: String, index: true },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Processing", "Paid", "Failed", "Cancelled", "Refunded", "Partially Refunded"],
      default: "Pending",
      index: true,
    },
    gatewayResponse: { type: mongoose.Schema.Types.Mixed, default: {} },
    paidAt: { type: Date },
  },
  { timestamps: true },
);
const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);

const paymentAuditSchema = new mongoose.Schema(
  {
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", required: true, index: true },
    action: { type: String, required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);
const PaymentAudit = mongoose.models.PaymentAudit || mongoose.model("PaymentAudit", paymentAuditSchema);


const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

// ==========================================
// PUBLIC USER INFORMATION
// ==========================================

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profileImage: user.profileImage || "",
    role: user.role,
  };
}

function setSessionCookie(response, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role, sv: user.sessionVersion },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
  response.cookie(sessionCookie, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function clearSessionCookie(response) {
  response.clearCookie(sessionCookie, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
  });
}

async function requireUser(request, response, next) {
  try {
    const token = request.cookies?.[sessionCookie];

    console.log("AUTH CHECK:", {
      cookieParserLoaded: Boolean(request.cookies),
      cookieNames: Object.keys(request.cookies || {}),
      sessionCookieFound: Boolean(token),
    });

    if (!token) {
      return response.status(401).json({
        message: "Please sign in. Session cookie missing.",
      });
    }

    const claims = jwt.verify(token, process.env.JWT_SECRET);

    if (!claims?.sub) {
      clearSessionCookie(response);
      return response.status(401).json({
        message: "Invalid login session.",
      });
    }

    const user = await User.findById(claims.sub);

    if (!user) {
      clearSessionCookie(response);
      return response.status(401).json({
        message: "User account not found.",
      });
    }

    if (claims.sv !== user.sessionVersion) {
      clearSessionCookie(response);
      return response.status(401).json({
        message: "Session expired. Please sign in again.",
      });
    }

    request.user = user;
    return next();

  } catch (error) {
    console.error("AUTH ERROR:", error.name, error.message);

    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.NotBeforeError
    ) {
      clearSessionCookie(response);
      return response.status(401).json({
        message: "Invalid or expired session. Please sign in again.",
      });
    }

    return next(error);
  }
}

async function requireAdmin(request, response, next) {
  return requireUser(request, response, (error) => {
    if (error) return next(error);
    if (request.user.role !== "admin") {
      return response.status(403).json({ message: "Administrator access is required." });
    }
    return next();
  });
}

app.post("/api/auth/register", authLimiter, async (request, response, next) => {
  try {
    const { name, email, password } = request.body || {};
    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    ) {
      return response.status(400).json({
        message: "Enter a valid name, email, and password (8–72 characters).",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.exists({ email: normalizedEmail });
    if (existing) {
      return response.status(409).json({ message: "An account with that email already exists." });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role: "customer",
    });
    setSessionCookie(response, user);
    return response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "An account with that email already exists." });
    }
    return next(error);
  }
});

app.post("/api/auth/login", authLimiter, async (request, response, next) => {
  try {
    const { email, password } = request.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return response.status(400).json({ message: "Enter your email and password." });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    setSessionCookie(response, user);
    return response.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/auth/become-seller", requireUser, async (request, response, next) => {
  try {
    if (request.user.role === "admin") {
      return response.status(403).json({ message: "Administrator accounts cannot become seller accounts." });
    }

    if (request.user.role !== "seller") {
      request.user.role = "seller";
      await request.user.save();
    }
    setSessionCookie(response, request.user);
    return response.json({ user: publicUser(request.user) });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/auth/me", requireUser, (request, response) => {
  response.json({ user: publicUser(request.user) });
});

// ==========================================
// UPLOAD / UPDATE PROFILE PICTURE
// ==========================================

app.post(
  "/api/auth/profile/photo",
  requireUser,
  profileUpload.single("profileImage"),
  async (request, response, next) => {
    try {
      // Check uploaded image
      if (!request.file) {
        return response.status(400).json({
          message: "Please select a profile picture.",
        });
      }

      // Verify actual image file signature
      const detectedType = await fileTypeFromBuffer(request.file.buffer);

      const allowedExtensions = ["jpg", "png", "webp"];

      if (
        !detectedType ||
        !allowedExtensions.includes(detectedType.ext) ||
        !["image/jpeg", "image/png", "image/webp"].includes(
          detectedType.mime
        )
      ) {
        return response.status(400).json({
          message: "Invalid image file. Upload JPG, PNG or WEBP.",
        });
      }

      // Check Cloudinary configuration
      if (
        !process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET
      ) {
        return response.status(503).json({
          message: "Image storage is not configured.",
        });
      }

      // Upload image to Cloudinary
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "better-life-zone/profiles",
            resource_type: "image",
            allowed_formats: ["jpg", "png", "webp"],
            transformation: [
              {
                width: 500,
                height: 500,
                crop: "fill",
                gravity: "face",
              },
            ],
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );

        Readable.from(request.file.buffer).pipe(uploadStream);
      });

      // Get previous image Public ID
      const previousImageId = await User.findById(request.user._id)
        .select("+profileImagePublicId")
        .then((user) => user?.profileImagePublicId);

      // Save new image in MongoDB
      request.user.profileImage = uploadResult.secure_url;
      request.user.profileImagePublicId = uploadResult.public_id;

      await request.user.save();

      // Delete previous image after successful update
      if (
        previousImageId &&
        previousImageId !== uploadResult.public_id
      ) {
        try {
          await cloudinary.uploader.destroy(previousImageId, {
            resource_type: "image",
          });
        } catch (deleteError) {
          console.error("Old profile image cleanup failed.");
        }
      }

      return response.json({
        success: true,
        message: "Profile picture uploaded successfully!",

        user: {
          id: request.user.id,
          name: request.user.name,
          email: request.user.email,
          profileImage: request.user.profileImage,
          role: request.user.role,
        },
      });

    } catch (error) {
      console.error("Profile picture upload failed.");

      return next(error);
    }
  }
);

// ==========================================
// REMOVE PROFILE PICTURE
// ==========================================

app.delete(
  "/api/auth/profile/photo",
  requireUser,
  async (request, response, next) => {
    try {
      const user = await User.findById(request.user._id)
        .select("+profileImagePublicId");

      if (!user) {
        return response.status(404).json({
          message: "User not found.",
        });
      }

      const previousImageId = user.profileImagePublicId;

      // Remove image information from MongoDB
      user.profileImage = "";
      user.profileImagePublicId = "";

      await user.save();

      // Delete image from Cloudinary
      if (previousImageId) {
        try {
          await cloudinary.uploader.destroy(previousImageId, {
            resource_type: "image",
          });
        } catch (deleteError) {
          console.error("Cloudinary image deletion failed.");
        }
      }

      return response.json({
        success: true,
        message: "Profile picture removed successfully.",
        user: publicUser(user),
      });

    } catch (error) {
      return next(error);
    }
  }
);

app.put("/api/auth/profile", requireUser, async (request, response, next) => {
  try {
    const { name, email } = request.body || {};
    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return response.status(400).json({ message: "Enter a valid name and email address." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const duplicate = await User.exists({
      email: normalizedEmail,
      _id: { $ne: request.user._id },
    });
    if (duplicate) {
      return response.status(409).json({ message: "That email is already used by another account." });
    }

    request.user.name = name.trim();
    request.user.email = normalizedEmail;
    await request.user.save();
    return response.json({ user: publicUser(request.user) });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "That email is already used by another account." });
    }
    return next(error);
  }
});

app.post("/api/auth/logout", (request, response) => {
  clearSessionCookie(response);
  response.json({ message: "Signed out." });
});

app.post("/api/auth/forgot-password", authLimiter, async (request, response, next) => {
  try {
    const body = request.body || {};
    const email = typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) {
      return response.status(503).json({
        message: "Password reset email is not configured yet. Contact the site administrator.",
      });
    }

    const user = await User.findOne({ email });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      user.resetTokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
          : undefined,
      });
      const resetUrl = new URL("/reset-password", process.env.FRONTEND_URL || "http://localhost:3000");
      resetUrl.searchParams.set("token", rawToken);
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: user.email,
        subject: "Reset your Better Life Zone password",
        text: `Use this link within one hour to reset your password: ${resetUrl.toString()}`,
        html: `<p>Use this link within one hour to reset your password:</p><p><a href="${resetUrl.toString()}">Reset password</a></p>`,
      });
    }

    return response.json({
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/auth/reset-password", authLimiter, async (request, response, next) => {
  try {
    const { token, password } = request.body || {};
    if (typeof token !== "string" || typeof password !== "string" || password.length < 8 || password.length > 72) {
      return response.status(400).json({
        message: "The reset link or password is invalid. Passwords must be 8–72 characters.",
      });
    }
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOneAndUpdate(
      {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: new Date() },
      },
      {
        $set: { passwordHash: await bcrypt.hash(password, 12) },
        $inc: { sessionVersion: 1 },
        $unset: { resetTokenHash: "", resetTokenExpiresAt: "" },
      },
    );
    if (!user) {
      return response.status(400).json({ message: "This reset link has expired or was already used." });
    }
    return response.json({ message: "Password updated. You can now sign in." });
  } catch (error) {
    return next(error);
  }
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

function money(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function sslCommerzUrls() {
  const live = process.env.SSLCOMMERZ_IS_LIVE === "true";
  return {
    live,
    sessionBase: live
      ? "https://securepay.sslcommerz.com"
      : "https://sandbox.sslcommerz.com",
  };
}

async function validateSslTransaction(payment, valId) {
  if (!process.env.SSLCOMMERZ_STORE_ID || !process.env.SSLCOMMERZ_STORE_PASSWORD) {
    throw Object.assign(new Error("SSLCommerz credentials are not configured."), { status: 503 });
  }
  if (!valId) throw Object.assign(new Error("Gateway validation ID is missing."), { status: 400 });

  const { sessionBase } = sslCommerzUrls();
  const validationUrl = new URL(`${sessionBase}/validator/api/validationserverAPI.php`);
  validationUrl.searchParams.set("store_id", process.env.SSLCOMMERZ_STORE_ID);
  validationUrl.searchParams.set("store_passwd", process.env.SSLCOMMERZ_STORE_PASSWORD);
  validationUrl.searchParams.set("val_id", valId);

  const gatewayResponse = await fetch(validationUrl);
  if (!gatewayResponse.ok) throw new Error("SSLCommerz validation request failed.");
  const data = await gatewayResponse.json();
  const validStatus = ["VALID", "VALIDATED"].includes(String(data.status).toUpperCase());
  const validAmount = money(data.amount) === money(payment.amount);
  const validCurrency = String(data.currency || "").toUpperCase() === String(payment.currency).toUpperCase();
  const validTransaction = String(data.tran_id || "") === String(payment.transactionId || "");
  if (!validStatus || !validAmount || !validCurrency || !validTransaction) {
    throw Object.assign(
      new Error("Transaction validation failed: status, amount, currency, or transaction ID mismatch."),
      { status: 400, gatewayResponse: data },
    );
  }
  if (String(data.risk_level || "0") !== "0") {
    throw Object.assign(new Error("SSLCommerz flagged the transaction as risky."), {
      status: 400,
      gatewayResponse: data,
    });
  }
  return data;
}

app.post("/api/payments/create", paymentLimiter, requireUser, async (request, response, next) => {
  try {
    const { items, paymentMethod, idempotencyKey } = request.body || {};
    const allowedMethods = ["Cash on Delivery", "bKash", "Nagad", "Visa", "Mastercard"];
    if (!Array.isArray(items) || items.length === 0 || !allowedMethods.includes(paymentMethod)) {
      return response.status(400).json({ message: "Provide a cart and a supported payment method." });
    }
    if (typeof idempotencyKey !== "string" || idempotencyKey.length < 8 || idempotencyKey.length > 100) {
      return response.status(400).json({ message: "An idempotency key is required." });
    }

    const existing = await Order.findOne({ idempotencyKey, customerId: request.user.id });
    if (existing) {
      const existingPayment = await Payment.findOne({ orderId: existing.id });
      return response.json({
        order: {
          id: existing.id,
          orderNumber: existing.orderNumber,
          amount: existing.amount,
          currency: existing.currency,
        },
        payment: existingPayment
          ? { id: existingPayment.id, paymentStatus: existingPayment.paymentStatus }
          : null,
        idempotent: true,
      });
    }

    const normalizedItems = [];
    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);
      const product = catalog.find((entry) => entry.id === productId);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return response.status(400).json({ message: "The cart contains an invalid product or quantity." });
      }
      normalizedItems.push({
        productId: product.id,
        name: product.name,
        unitPrice: money(product.price),
        quantity,
      });
    }

    const currency = String(process.env.PAYMENT_CURRENCY || "BDT").toUpperCase();
    if (currency !== "BDT") {
      return response.status(500).json({ message: "Only BDT payments are supported." });
    }
    const productTotal = money(normalizedItems.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    ));
    const deliveryCharge = productTotal >= 5000 ? 0 : 500;
    const discount = 0;
    const amount = money(productTotal - discount + deliveryCharge);
    const orderNumber = `BLZ-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    const order = await Order.create({
      orderNumber,
      customerId: request.user.id,
      items: normalizedItems,
      productTotal,
      deliveryCharge,
      discount,
      amount,
      currency,
      paymentMethod,
      idempotencyKey,
    });
    const gateway = paymentMethod === "Cash on Delivery" ? "COD" : "SSLCommerz";
    const payment = await Payment.create({
      orderId: order.id,
      customerId: request.user.id,
      amount,
      currency,
      paymentMethod,
      gateway,
      paymentStatus: "Pending",
    });
    await PaymentAudit.create({
      paymentId: payment.id,
      action: "Payment created",
      actorId: request.user.id,
      details: { orderNumber, paymentMethod, gateway },
    });

    return response.status(201).json({
      order: { id: order.id, orderNumber, amount, currency },
      payment: { id: payment.id, paymentStatus: payment.paymentStatus },
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/payments/sslcommerz/init", paymentLimiter, requireUser, async (request, response, next) => {
  try {
    const { orderId } = request.body || {};
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return response.status(400).json({ message: "A valid order ID is required." });
    }
    const order = await Order.findOne({ _id: orderId, customerId: request.user.id });
    if (!order) return response.status(404).json({ message: "Order not found." });
    const payment = await Payment.findOne({ orderId: order.id });
    if (!payment) return response.status(404).json({ message: "Payment not found." });
    if (!process.env.SSLCOMMERZ_STORE_ID || !process.env.SSLCOMMERZ_STORE_PASSWORD) {
      return response.status(503).json({ message: "SSLCommerz sandbox credentials are not configured." });
    }
    if (payment.gateway !== "SSLCommerz") {
      return response.status(400).json({ message: "This order does not use SSLCommerz." });
    }

    const transactionId = `BLZ-${order.orderNumber}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    if (transactionId.length > 30) {
      return response.status(500).json({ message: "The transaction ID exceeds the gateway limit." });
    }
    const publicUrl = (process.env.PAYMENT_PUBLIC_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
    const { sessionBase } = sslCommerzUrls();
    const gatewayMap = {
      "bKash": "bkash",
      Nagad: "nagad",
      Visa: "visacard",
      Mastercard: "mastercard",
    };
    const params = new URLSearchParams({
      store_id: process.env.SSLCOMMERZ_STORE_ID,
      store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
      total_amount: String(money(order.amount)),
      currency: order.currency,
      tran_id: transactionId,
      product_category: "general",
      success_url: `${publicUrl}/api/payments/sslcommerz/success`,
      fail_url: `${publicUrl}/api/payments/sslcommerz/fail`,
      cancel_url: `${publicUrl}/api/payments/sslcommerz/cancel`,
      ipn_url: `${publicUrl}/api/payments/sslcommerz/ipn`,
      cus_name: request.user.name,
      cus_email: request.user.email,
      cus_add1: "Address provided at checkout",
      cus_city: "Bangladesh",
      cus_country: "Bangladesh",
      cus_phone: "01700000000",
      shipping_method: "Courier",
      ship_name: request.user.name,
      ship_add1: "Address provided at checkout",
      ship_city: "Bangladesh",
      ship_country: "Bangladesh",
      emi_option: "0",
    });
    if (gatewayMap[order.paymentMethod]) {
      params.set("multi_card_name", gatewayMap[order.paymentMethod]);
    }

    const gatewayResponse = await fetch(`${sessionBase}/gw-process/v4/api.php`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params,
    });
    if (!gatewayResponse.ok) throw new Error("SSLCommerz session creation failed.");
    const data = await gatewayResponse.json();
    if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
      return response.status(502).json({ message: "SSLCommerz could not create a payment session." });
    }

    payment.transactionId = transactionId;
    payment.gatewaySessionId = data.sessionkey;
    payment.paymentStatus = "Processing";
    payment.gatewayResponse = { status: data.status, sessionCreated: true };
    await payment.save();
    order.status = "Pending";
    await order.save();
    await PaymentAudit.create({
      paymentId: payment.id,
      action: "Gateway session created",
      actorId: request.user.id,
      details: { gateway: "SSLCommerz", transactionId },
    });

    return response.json({
      gatewayPageUrl: data.GatewayPageURL,
      orderId: order.id,
      transactionId,
    });
  } catch (error) {
    return next(error);
  }
});

async function completeSslCallback(request, response) {
  const payload = { ...(request.query || {}), ...(request.body || {}) };
  const payment = await Payment.findOne({
    $or: [
      { transactionId: payload.tran_id },
      { gatewaySessionId: payload.sessionkey },
    ],
  }).populate("orderId");
  if (!payment) {
    return response.redirect("/checkout/result?status=failed&reason=invalid-transaction");
  }
  try {
    const data = await validateSslTransaction(payment, payload.val_id);
    payment.paymentStatus = "Paid";
    payment.paidAt = new Date();
    payment.gatewayResponse = data;
    await payment.save();
    await Order.updateOne({ _id: payment.orderId }, { $set: { status: "Confirmed" } });
    await PaymentAudit.create({
      paymentId: payment.id,
      action: "Payment verified and marked paid",
      actorId: payment.customerId,
      details: { source: "sslcommerz-success", transactionId: payment.transactionId },
    });
    return response.redirect(`/checkout/result?status=success&orderId=${payment.orderId._id || payment.orderId}`);
  } catch (error) {
    payment.gatewayResponse = error.gatewayResponse || { callback: payload };
    if (payment.paymentStatus !== "Paid") payment.paymentStatus = "Failed";
    await payment.save();
    return response.redirect(`/checkout/result?status=failed&reason=validation-failed&orderId=${payment.orderId._id || payment.orderId}`);
  }
}

app.all("/api/payments/sslcommerz/success", completeSslCallback);
app.all("/api/payments/sslcommerz/fail", async (request, response) => {
  const payload = { ...(request.query || {}), ...(request.body || {}) };
  await Payment.updateOne(
    { transactionId: payload.tran_id },
    { $set: { paymentStatus: "Failed", gatewayResponse: payload } },
  );
  return response.redirect(`/checkout/result?status=failed&reason=gateway-failed&transactionId=${encodeURIComponent(payload.tran_id || "")}`);
});
app.all("/api/payments/sslcommerz/cancel", async (request, response) => {
  const payload = { ...(request.query || {}), ...(request.body || {}) };
  await Payment.updateOne(
    { transactionId: payload.tran_id },
    { $set: { paymentStatus: "Cancelled", gatewayResponse: payload } },
  );
  return response.redirect(`/checkout/result?status=cancelled&transactionId=${encodeURIComponent(payload.tran_id || "")}`);
});
app.post("/api/payments/sslcommerz/ipn", async (request, response) => {
  const payload = request.body || {};
  const payment = await Payment.findOne({ transactionId: payload.tran_id });
  if (!payment) return response.status(404).json({ message: "Unknown transaction." });
  try {
    const data = await validateSslTransaction(payment, payload.val_id);
    if (payment.paymentStatus !== "Paid") {
      payment.paymentStatus = "Paid";
      payment.paidAt = new Date();
      await payment.save();
      await Order.updateOne({ _id: payment.orderId }, { $set: { status: "Confirmed" } });
    }
    payment.gatewayResponse = data;
    await payment.save();
    return response.status(200).json({ message: "Payment verified." });
  } catch (error) {
    payment.gatewayResponse = error.gatewayResponse || payload;
    await payment.save();
    return response.status(400).json({ message: "Payment validation failed." });
  }
});

app.post("/api/payments/bkash/init", paymentLimiter, requireUser, (request, response) => {
  const configured = process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET &&
    process.env.BKASH_USERNAME && process.env.BKASH_PASSWORD;
  if (!configured) {
    return response.status(503).json({ message: "Direct bKash integration is not configured. Use SSLCommerz instead." });
  }
  return response.status(501).json({ message: "Direct bKash API module requires merchant-approved endpoint configuration." });
});

app.post("/api/payments/nagad/init", paymentLimiter, requireUser, (request, response) => {
  const configured = process.env.NAGAD_MERCHANT_ID && process.env.NAGAD_MERCHANT_NUMBER &&
    process.env.NAGAD_PUBLIC_KEY && process.env.NAGAD_PRIVATE_KEY;
  if (!configured) {
    return response.status(503).json({ message: "Direct Nagad integration is not configured. Use SSLCommerz instead." });
  }
  return response.status(501).json({ message: "Direct Nagad API module requires merchant-approved endpoint configuration." });
});

app.all("/api/payments/bkash/callback", (request, response) => {
  return response.status(501).json({ message: "Direct bKash callback is not configured. Use SSLCommerz callbacks." });
});
app.post("/api/payments/bkash/ipn", (request, response) => {
  return response.status(501).json({ message: "Direct bKash IPN is not configured." });
});
app.all("/api/payments/nagad/callback", (request, response) => {
  return response.status(501).json({ message: "Direct Nagad callback is not configured. Use SSLCommerz callbacks." });
});
app.post("/api/payments/nagad/ipn", (request, response) => {
  return response.status(501).json({ message: "Direct Nagad IPN is not configured." });
});

app.get("/api/payments/verify/:transactionId", requireUser, async (request, response) => {
  const payment = await Payment.findOne({ transactionId: request.params.transactionId })
    .populate("orderId");
  if (!payment || String(payment.customerId) !== String(request.user.id)) {
    return response.status(404).json({ message: "Transaction not found." });
  }
  return response.json({
    transactionId: payment.transactionId,
    orderId: payment.orderId?.orderNumber,
    amount: payment.amount,
    currency: payment.currency,
    paymentMethod: payment.paymentMethod,
    gateway: payment.gateway,
    paymentStatus: payment.paymentStatus,
    paidAt: payment.paidAt,
  });
});

app.get("/api/payments/history", requireUser, async (request, response) => {
  const payments = await Payment.find({ customerId: request.user.id })
    .populate("orderId")
    .sort({ createdAt: -1 })
    .lean();
  return response.json({
    payments: payments.map((payment) => ({
      id: payment._id,
      transactionId: payment.transactionId,
      orderId: payment.orderId?.orderNumber,
      paymentMethod: payment.paymentMethod,
      gateway: payment.gateway,
      amount: payment.amount,
      currency: payment.currency,
      paymentStatus: payment.paymentStatus,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
    })),
  });
});

app.get("/api/admin/payments", requireAdmin, async (_request, response) => {
  const [payments, totals] = await Promise.all([
    Payment.find().populate("orderId").populate("customerId", "name email").sort({ createdAt: -1 }).lean(),
    Payment.aggregate([
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          amount: { $sum: "$amount" },
        },
      },
    ]),
  ]);
  const summary = { totalAmount: 0, paidCount: 0, pendingCount: 0, failedCount: 0, refundedAmount: 0 };
  for (const row of totals) {
    if (row._id === "Paid") {
      summary.totalAmount = money(row.amount);
      summary.paidCount = row.count;
    }
    if (row._id === "Pending" || row._id === "Processing") summary.pendingCount += row.count;
    if (row._id === "Failed" || row._id === "Cancelled") summary.failedCount += row.count;
    if (row._id === "Refunded" || row._id === "Partially Refunded") summary.refundedAmount += row.amount;
  }
  return response.json({
    summary,
    payments: payments.map((payment) => ({
      id: payment._id,
      transactionId: payment.transactionId,
      orderId: payment.orderId?.orderNumber,
      customer: payment.customerId ? { name: payment.customerId.name, email: payment.customerId.email } : null,
      paymentMethod: payment.paymentMethod,
      gateway: payment.gateway,
      amount: payment.amount,
      currency: payment.currency,
      paymentStatus: payment.paymentStatus,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
    })),
  });
});

app.post("/api/admin/payments/refund", paymentLimiter, requireAdmin, async (request, response, next) => {
  try {
    const { paymentId, amount, reason } = request.body || {};
    if (!mongoose.Types.ObjectId.isValid(paymentId) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return response.status(400).json({ message: "Provide a valid payment and refund amount." });
    }
    const payment = await Payment.findById(paymentId);
    if (!payment || payment.paymentStatus !== "Paid") {
      return response.status(400).json({ message: "Only paid transactions are eligible for refund." });
    }
    const refundAmount = money(amount);
    if (refundAmount > money(payment.amount)) {
      return response.status(400).json({ message: "Refund amount cannot exceed the paid amount." });
    }

    if (!process.env.SSLCOMMERZ_STORE_ID || !process.env.SSLCOMMERZ_STORE_PASSWORD) {
      return response.status(503).json({ message: "Gateway credentials are required to initiate a refund." });
    }
    const { sessionBase } = sslCommerzUrls();
    const refundParams = new URLSearchParams({
      store_id: process.env.SSLCOMMERZ_STORE_ID,
      store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
      bank_tran_id: payment.transactionId,
      refund_amount: String(refundAmount),
      refund_remarks: typeof reason === "string" ? reason.slice(0, 200) : "Administrative refund",
      referrer: "Better Life Zone",
    });
    const gatewayResponse = await fetch(`${sessionBase}/validator/api/merchantTransIDvalidationAPI.php`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: refundParams,
    });
    const data = await gatewayResponse.json();
    if (!gatewayResponse.ok || String(data.status).toUpperCase() !== "SUCCESS") {
      await PaymentAudit.create({
        paymentId: payment.id,
        action: "Refund attempt failed",
        actorId: request.user.id,
        details: { refundAmount, reason: typeof reason === "string" ? reason.slice(0, 200) : "" },
      });
      return response.status(502).json({ message: "The gateway did not accept the refund request." });
    }
    payment.paymentStatus = refundAmount === money(payment.amount) ? "Refunded" : "Partially Refunded";
    payment.gatewayResponse = { ...payment.gatewayResponse, refund: data };
    await payment.save();
    await PaymentAudit.create({
      paymentId: payment.id,
      action: "Refund initiated",
      actorId: request.user.id,
      details: { refundAmount, reason: typeof reason === "string" ? reason.slice(0, 200) : "" },
    });
    return response.json({ message: "Refund initiated.", paymentStatus: payment.paymentStatus });
  } catch (error) {
    return next(error);
  }
});

app.use("/api", (request, response) => {
  response.status(404).json({ message: "API endpoint not found." });
});

if (isProduction) {
  const webRoot = path.resolve(__dirname, "../dist");
  app.use(express.static(webRoot));
  app.use((request, response, next) => {
    if (request.path.startsWith("/api/")) return next();
    return response.sendFile(path.join(webRoot, "index.html"), (error) => {
      if (error) next(error);
    });
  });
}

app.use((error, request, response, _next) => {
  if (!error.status || error.status >= 500) {
    console.error("API request failed.", {
      method: request.method,
      path: request.path,
      errorName: typeof error.name === "string" ? error.name : "Error",
      errorCode: typeof error.code === "string" || typeof error.code === "number"
        ? error.code
        : undefined,
    });
  }
  if (error.code === "LIMIT_FILE_SIZE") {
  return response.status(400).json({
    message: "Image size must not exceed 5 MB.",
  });
  }
  const errorStatus = Number(error.status || error.statusCode);
  const status = Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus < 500
    ? errorStatus
    : 500;
  response.status(status).json({
    message: status === 400
      ? "The request body is invalid."
      : status === 500
        ? "An unexpected server error occurred."
        : "The request could not be processed.",
  });
});



async function start() {
  try {
    console.log("==================================");
    console.log("BETTER LIFE ZONE API STARTING...");
    console.log("==================================");

    console.log("Connecting to MongoDB...");

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB connected successfully!");

    // Initial admin creation only when real credentials are configured
    if (
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      !process.env.ADMIN_PASSWORD.includes("replace-with")
    ) {
      const email = process.env.ADMIN_EMAIL.trim().toLowerCase();

      let admin = await User.findOne({ email });

      if (!admin) {
        admin = await User.create({
          name: process.env.ADMIN_NAME || "Administrator",
          email,
          passwordHash: await bcrypt.hash(
            process.env.ADMIN_PASSWORD,
            12
          ),
          role: "admin",
        });

        console.log("Initial admin account created.");
      } else if (admin.role !== "admin") {
        throw new Error(
          "ADMIN_EMAIL belongs to a non-admin user."
        );
      }
    }

    app.listen(port, () => {
      console.log("==================================");
      console.log(
        `Better Life Zone API running on port ${port}`
      );
      console.log("==================================");
    });
  } catch (error) {
    console.error("BACKEND STARTUP FAILED");
    console.error("Error name:", error.name);
    console.error("Error message:", error.message);

    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

start();


// async function start() {
//   await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
//   if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
//     const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
//     let admin = await User.findOne({ email });
//     if (!admin) {
//       admin = await User.create({
//         name: process.env.ADMIN_NAME || "Administrator",
//         email,
//         passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
//         role: "admin",
//       });
//       console.log(`Created initial admin account for ${email}`);
//     } else if (admin.role !== "admin") {
//       throw new Error("ADMIN_EMAIL belongs to a non-admin user; use a dedicated admin email.");
//     }
//   }
//   app.listen(port, () => console.log(`Better Life Zone API listening on port ${port}`));
// }

// start().catch((error) => {
//   const message = error?.code === 8000 || error?.codeName === "AtlasError"
//     ? "MongoDB authentication failed. Check the Atlas Database Access username and password."
//     : error?.name === "MongooseServerSelectionError"
//       ? "MongoDB is unreachable. Check Atlas cluster status, network access, and DNS."
//       : error?.name === "MongoParseError"
//         ? "MONGODB_URI could not be parsed. Check the URI format and URL-encode credentials."
//         : "Check the API environment configuration.";
//   console.error(`Could not start the API: ${message}`);
//   process.exitCode = 1;
// });



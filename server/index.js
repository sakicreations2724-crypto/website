import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import catalog from "../src/catalog.js";
import defaultCategories from "../src/default-categories.js";
import { config, validateProductionConfig } from "./config/env.js";
import {
  Admin,
  Category,
  HamperItem,
  Order,
  Product,
  SiteSettings,
} from "./database/models.js";
import { connectToDatabase, mongoose } from "./database/connection.js";
import {
  deleteProductImage,
  hasCloudinaryCredentials,
  uploadImage,
} from "./services/cloudinary.js";
const app = express(),
  PORT = config.port,
  ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  DATA = path.join(ROOT, "server", "data.json"),
  isProd = config.isProduction;
const DEFAULT_CONTACT_SETTINGS = {
  whatsappNumber: "",
  contactEmail: "hello@saki.in",
  instagramHandle: "saki.bywomen",
};
// Netlify terminates HTTPS and forwards requests through one proxy hop.
app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    callback(
      file.mimetype.startsWith("image/")
        ? null
        : new Error("Choose an image file."),
      file.mimetype.startsWith("image/"),
    );
  },
});
let dbOnline = false;
let store = {
  products: [],
  orders: [],
  admins: [],
  categories: [],
  hamperItems: [],
    catalogSeeded: false,
  mediaDeletionQueue: [],
  contactSettings: { ...DEFAULT_CONTACT_SETTINGS },
};
async function persist() {
  if (!dbOnline)
    await fs.writeFile(DATA, JSON.stringify(store, null, 2), "utf8");
}
async function boot() {
  validateProductionConfig();
  if (config.mongoUri) {
    try {
      await connectToDatabase();
      dbOnline = true;
      console.log("MongoDB connected.");
      await Product.updateMany(
        {
          name: {
            $in: [
              "Kundan Bloom Bangles",
              "Lotus Jeda Billas",
              "Rose Garden Combo",
              "Little Joy Mini Hamper",
              "A Little More Hamper",
              "Build Your Own Hamper",
            ],
          },
          image: /^https:\/\/images\.unsplash\.com\//,
        },
        { $set: { active: false } },
      );
      const metadata = mongoose.connection.db.collection("app_metadata");
      const catalogSeed = await metadata.findOne({ _id: "catalog-seed-v1" });
      if (!catalogSeed) {
        if (!(await Product.exists({})))
          for (const item of catalog)
            await Product.updateOne(
              { catalogId: item.id },
              { $setOnInsert: { ...item, catalogId: item.id } },
              { upsert: true },
            );
        for (const category of defaultCategories)
          await Category.updateOne(
            { name: category.name },
            { $setOnInsert: category },
            { upsert: true },
          );
        await metadata.updateOne(
          { _id: "catalog-seed-v1" },
          { $setOnInsert: { completedAt: new Date() } },
          { upsert: true },
        );
      }
      const email = config.adminEmail.trim().toLowerCase(),
        password = config.adminPassword;
      if (!(await Admin.exists({ email })))
        await Admin.create({
          email,
          passwordHash: await bcrypt.hash(password, 12),
        });
      console.log(
        "Initial admin created when absent. Set ADMIN_EMAIL and ADMIN_PASSWORD before first production start.",
      );
    } catch (e) {
      if (isProd) throw e;
      console.error(
        "MongoDB unavailable; using the development JSON store:",
        e.message,
      );
    }
  }
  if (!dbOnline) {
    try {
      store = JSON.parse(await fs.readFile(DATA, "utf8"));
    } catch {
      store = {
        products: [],
        orders: [],
        admins: [],
        categories: [],
        hamperItems: [],
        catalogSeeded: false,
        mediaDeletionQueue: [],
        contactSettings: { ...DEFAULT_CONTACT_SETTINGS },
      };
    }
    store.contactSettings = {
      ...DEFAULT_CONTACT_SETTINGS,
      ...(store.contactSettings || {}),
    };
    store.mediaDeletionQueue = store.mediaDeletionQueue || [];
    store.products = store.products.filter(
      (p) =>
        !String(p.id || "").startsWith("seed-") &&
        ![
          "Kundan Bloom Bangles",
          "Lotus Jeda Billas",
          "Rose Garden Combo",
          "Little Joy Mini Hamper",
          "A Little More Hamper",
          "Build Your Own Hamper",
        ].includes(p.name),
    );
    if (!store.catalogSeeded) {
      if (!store.products.length)
        for (const item of catalog)
          store.products.push({ ...item, catalogId: item.id });
      store.catalogSeeded = true;
    }
    const savedCategories = store.categories || [];
    const savedCategoriesByName = new Map(
      savedCategories.map((category) => [category.name, category]),
    );
    const defaultCategoryNames = new Set(
      defaultCategories.map((category) => category.name),
    );
    store.categories = [
      ...defaultCategories.map((category) => {
        const saved = savedCategoriesByName.get(category.name);
        return {
          ...category,
          ...saved,
          id: saved?.id || crypto.randomUUID(),
        };
      }),
      ...savedCategories.filter(
        (category) => !defaultCategoryNames.has(category.name),
      ),
    ];
    const email = config.adminEmail.trim().toLowerCase();
    if (!store.admins.some((a) => a.email === email))
      store.admins.push({
        id: crypto.randomUUID(),
        email,
        passwordHash: await bcrypt.hash(config.adminPassword, 12),
      });
    await persist();
    console.log(
      "Local development store active. Configure MONGODB_URI for MongoDB persistence.",
    );
  }
  await retryPendingMediaDeletions().catch((error) =>
    console.error("Could not retry pending media cleanup:", error.message),
  );
  const cleanupTimer = setInterval(
    () =>
      retryPendingMediaDeletions().catch((error) =>
        console.error("Could not retry pending media cleanup:", error.message),
      ),
    5 * 60 * 1000,
  );
  cleanupTimer.unref();
}
function clean(x) {
  if (!x) return x;
  const o = x.toObject ? x.toObject() : x;
  return { ...o, id: String(o._id || o.id), _id: undefined };
}
async function saveLocalImage(file, collection) {
  const uploadDirectory = path.join(ROOT, "public", "uploads", collection);
  await fs.mkdir(uploadDirectory, { recursive: true });
  const extension = path.extname(file.originalname).toLowerCase();
  const safeExtension = /^(\.jpe?g|\.png|\.webp|\.gif|\.avif)$/.test(extension)
    ? extension
    : ".img";
  const fileName = `${crypto.randomUUID()}${safeExtension}`;
  await fs.writeFile(path.join(uploadDirectory, fileName), file.buffer);
  return { url: `/uploads/${collection}/${fileName}`, publicId: "" };
}
function productMedia(product) {
  return [
    ...(product?.images || []),
    ...(product?.image ? [{ url: product.image }] : []),
  ];
}
function mediaKey(media) {
  return media?.publicId || media?.url || "";
}
function mediaMatches(image, requested) {
  return requested.publicId
    ? image.publicId === requested.publicId
    : image.url === requested.url;
}
async function mediaIsReferenced(media) {
  if (!media?.publicId && !media?.url) return false;
  if (dbOnline) {
    const productConditions = [];
    const categoryConditions = [];
    if (media.publicId) {
      const escapedPublicId = media.publicId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const cloudinaryUrl = new RegExp(
        `${escapedPublicId}(?:\\.[^/?#]+)?(?:$|[?#])`,
      );
      productConditions.push({ "images.publicId": media.publicId });
      productConditions.push(
        { image: cloudinaryUrl },
        { "images.url": cloudinaryUrl },
      );
      categoryConditions.push({ imagePublicId: media.publicId });
      categoryConditions.push({ image: cloudinaryUrl });
    }
    if (media.url) {
      productConditions.push(
        { image: media.url },
        { "images.url": media.url },
      );
      categoryConditions.push({ image: media.url });
    }
    const [product, category] = await Promise.all([
      productConditions.length
        ? Product.exists({ $or: productConditions })
        : null,
      categoryConditions.length
        ? Category.exists({ $or: categoryConditions })
        : null,
    ]);
    return Boolean(product || category);
  }
  return [...store.products, ...store.categories].some((item) => {
    const images = productMedia(item);
    return images.some(
      (image) =>
        (media.publicId && image.publicId === media.publicId) ||
        (media.publicId && item.imagePublicId === media.publicId) ||
        (media.url && image.url === media.url),
    );
  });
}
async function deleteLocalUpload(url) {
  if (
    !url?.startsWith("/uploads/products/") &&
    !url?.startsWith("/uploads/collections/")
  )
    return;
  const uploadsRoot = path.resolve(ROOT, "public", "uploads") + path.sep;
  const filePath = path.resolve(ROOT, "public", url.slice(1));
  if (!filePath.startsWith(uploadsRoot)) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
async function cleanupUnusedMedia(mediaItems, { queueOnFailure = true } = {}) {
  const unique = new Map(
    mediaItems
      .filter((item) => item?.publicId || item?.url)
      .map((item) => [mediaKey(item), item]),
  );
  const warnings = [];
  for (const media of unique.values()) {
    try {
      if (await mediaIsReferenced(media)) continue;
      if (media.publicId) {
        if (!hasCloudinaryCredentials()) {
          warnings.push(`Cloudinary is not configured for ${media.publicId}.`);
          continue;
        }
        await deleteProductImage(media.publicId);
      } else {
        await deleteLocalUpload(media.url);
      }
    } catch (error) {
      console.error("Could not remove an unused media asset:", error.message);
      warnings.push(media.publicId || media.url);
      if (queueOnFailure) {
        const queued = {
          key: mediaKey(media),
          publicId: media.publicId || "",
          url: media.url || "",
          lastError: String(error.message || "Delete failed"),
          updatedAt: new Date(),
        };
        if (dbOnline) {
          await mongoose.connection.db
            .collection("media_deletion_queue")
            .updateOne(
              { key: queued.key },
              { $set: queued, $setOnInsert: { createdAt: new Date() } },
              { upsert: true },
            )
            .catch((queueError) =>
              console.error("Could not queue media cleanup:", queueError.message),
            );
        } else {
          store.mediaDeletionQueue = store.mediaDeletionQueue || [];
          const existing = store.mediaDeletionQueue.findIndex(
            (item) => item.key === queued.key,
          );
          if (existing >= 0)
            store.mediaDeletionQueue[existing] = queued;
          else store.mediaDeletionQueue.push(queued);
          await persist().catch((queueError) =>
            console.error("Could not persist media cleanup:", queueError.message),
          );
        }
      }
    }
  }
  return warnings;
}
async function retryPendingMediaDeletions() {
  const queue = dbOnline
    ? mongoose.connection.db.collection("media_deletion_queue")
    : null;
  const pending = dbOnline
    ? await queue.find({}).limit(50).toArray()
    : (store.mediaDeletionQueue || []).slice(0, 50);
  for (const media of pending) {
    if (await mediaIsReferenced(media)) {
      if (dbOnline) await queue.deleteOne({ _id: media._id });
      else
        store.mediaDeletionQueue = store.mediaDeletionQueue.filter(
          (item) => item.key !== media.key,
        );
      continue;
    }
    const warnings = await cleanupUnusedMedia([media], { queueOnFailure: false });
    if (!warnings.length) {
      if (dbOnline) await queue.deleteOne({ _id: media._id });
      else
        store.mediaDeletionQueue = store.mediaDeletionQueue.filter(
          (item) => item.key !== media.key,
        );
    }
  }
  if (!dbOnline && pending.length) await persist();
}
async function listProducts() {
  return dbOnline
    ? (await Product.find({ active: true }).lean()).map(clean)
    : store.products.filter((p) => p.active !== false);
}
async function listCategories({ includeHidden = false } = {}) {
  const categories = dbOnline
    ? await Category.find(
        includeHidden ? {} : { active: { $ne: false } },
      ).lean()
    : store.categories.filter(
        (category) => includeHidden || category.active !== false,
      );
  const defaults = new Map(
    defaultCategories.map((category) => [category.name, category]),
  );
  return categories.map((category) => ({
    ...defaults.get(category.name),
    ...clean(category),
    active: category.active !== false,
  }));
}
function normalizeContactSettings(settings = {}) {
  return {
    whatsappNumber: String(settings.whatsappNumber || ""),
    contactEmail: String(
      settings.contactEmail ?? DEFAULT_CONTACT_SETTINGS.contactEmail,
    ),
    instagramHandle: String(
      settings.instagramHandle ?? DEFAULT_CONTACT_SETTINGS.instagramHandle,
    ).replace(/^@/, ""),
  };
}
async function getContactSettings() {
  if (!dbOnline) return normalizeContactSettings(store.contactSettings);
  const settings = await SiteSettings.findOne({ key: "contact" }).lean();
  return normalizeContactSettings(settings);
}
function publicContactSettings(settings) {
  const normalized = normalizeContactSettings(settings);
  const number = normalized.whatsappNumber.replace(/\D/g, "");
  return {
    whatsappLink: number ? `https://wa.me/${number}` : "",
    contactEmail: normalized.contactEmail,
    instagramHandle: normalized.instagramHandle,
  };
}
const tokenSecret = () =>
  config.jwtSecret || "dev-only-change-this-secret-before-production-8d7c";
function issueCookie(res, admin) {
  const token = jwt.sign(
    { id: String(admin._id || admin.id), email: admin.email },
    tokenSecret(),
    { expiresIn: "8h" },
  );
  res.cookie("saki_admin", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    maxAge: 8 * 60 * 60 * 1000,
    path: "/",
  });
}
async function requireAdmin(req, res, next) {
  try {
    const t = req.cookies.saki_admin;
    if (!t) throw Error();
    req.admin = jwt.verify(t, tokenSecret());
    const exists = dbOnline
      ? await Admin.exists({ _id: req.admin.id })
      : store.admins.some((a) => a.id === req.admin.id);
    if (!exists) throw Error();
    next();
  } catch {
    return res.status(401).json({ message: "Admin sign-in required." });
  }
}
app.get("/api/health", (req, res) =>
  res.json({ ok: true, database: dbOnline ? "mongodb" : "development-json" }),
);
app.get("/api/contact-details", async (_req, res) => {
  try {
    res.json(publicContactSettings(await getContactSettings()));
  } catch {
    res.status(500).json({ message: "Unable to load contact details." });
  }
});
app.get("/api/admin/contact-details", requireAdmin, async (_req, res) => {
  try {
    res.json(await getContactSettings());
  } catch {
    res.status(500).json({ message: "Unable to load contact settings." });
  }
});
app.patch("/api/admin/contact-details", requireAdmin, async (req, res) => {
  const whatsappNumber = String(req.body.whatsappNumber || "").replace(/\D/g, "");
  const contactEmail = String(req.body.contactEmail || "").trim();
  const instagramHandle = String(req.body.instagramHandle || "")
    .trim()
    .replace(/^@/, "");
  if (whatsappNumber && (whatsappNumber.length < 7 || whatsappNumber.length > 15))
    return res.status(400).json({ message: "Enter a valid WhatsApp number with country code." });
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))
    return res.status(400).json({ message: "Enter a valid contact email address." });
  if (instagramHandle && !/^[\w.]{1,30}$/.test(instagramHandle))
    return res.status(400).json({ message: "Enter a valid Instagram handle." });
  const settings = {
    whatsappNumber,
    contactEmail,
    instagramHandle,
  };
  try {
    if (dbOnline) {
      const saved = await SiteSettings.findOneAndUpdate(
        { key: "contact" },
        { $set: settings, $setOnInsert: { key: "contact" } },
        { new: true, upsert: true, runValidators: true },
      ).lean();
      return res.json(normalizeContactSettings(saved));
    }
    store.contactSettings = settings;
    await persist();
    res.json(normalizeContactSettings(settings));
  } catch {
    res.status(500).json({ message: "Could not save contact settings." });
  }
});
app.get("/api/categories", async (req, res) => {
  try {
    res.json(await listCategories());
  } catch {
    res.status(500).json({ message: "Unable to load collections." });
  }
});
app.get("/api/products", async (req, res) => {
  try {
    res.json(await listProducts());
  } catch {
    res.status(500).json({ message: "Unable to load products." });
  }
});
app.get("/api/products/:id", async (req, res) => {
  const p = (await listProducts()).find((x) => x.id === req.params.id);
  p ? res.json(p) : res.status(404).json({ message: "Product not found." });
});
app.use("/api/orders", async (req, res, next) => {
  if (req.method !== "POST") return next();
  try {
    const products = await listProducts();
    let extrasAvailable = dbOnline
      ? await HamperItem.find().lean()
      : store.hamperItems;
    if (!extrasAvailable.length)
      extrasAvailable = [
        { name: "Bracelet", price: 99, available: true },
        { name: "Flower clip", price: 49, available: true },
        { name: "Keychain", price: 59, available: true },
        { name: "Mini clips", price: 39, available: true },
        { name: "Mini scrunchies", price: 79, available: true },
        { name: "Locket", price: 149, available: true },
        { name: "Chain", price: 129, available: true },
        { name: "Chocolate", price: 35, available: true },
      ];
    let computed = 0;
    for (const item of req.body.items || []) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
        return res
          .status(400)
          .json({ message: "Choose a valid item quantity." });
      const product = products.find(
        (x) => x.id === item.product || x._id === item.product,
      );
      const isCustomHamper =
        String(item.product).startsWith("custom-hamper-") &&
        item.name === "Custom SAKI hamper";
      if (!product && !isCustomHamper)
        return res
          .status(409)
          .json({ message: "A selected item is no longer available." });
      if (product?.pricePending)
        return res.status(409).json({
          message: `${product.name} needs a price before it can be purchased.`,
        });
      let unit = isCustomHamper ? 0 : product.price;
      if (isCustomHamper) {
        if (!Array.isArray(item.customExtras) || !item.customExtras.length)
          return res
            .status(400)
            .json({ message: "Your custom hamper is empty." });
        for (const extra of item.customExtras) {
          const selected = products.find((x) => x.id === extra.product);
          const extraQuantity = Number(extra.quantity);
          if (
            !selected ||
            selected.pricePending ||
            !Number.isInteger(extraQuantity) ||
            extraQuantity < 1 ||
            extraQuantity > 99
          )
            return res.status(400).json({
              message: "A hamper item is no longer available.",
            });
          const choice = selected.variants?.find(
            (x) => x.label === extra.variant,
          );
          if (selected.variants?.length && !choice)
            return res.status(400).json({
              message: `Choose a valid set for ${selected.name}.`,
            });
          const extraPrice = choice?.price ?? selected.price;
          unit += extraPrice * extraQuantity;
          extra.name = selected.name;
          extra.price = extraPrice;
        }
      }
      if (!Number.isFinite(unit) || unit < 0)
        return res
          .status(400)
          .json({ message: "An item has an invalid price." });
      if (product?.variants?.length) {
        const variant = product.variants.find(
          (choice) =>
            item.variant === choice.label ||
            String(item.variant || "").startsWith(`${choice.label} ·`),
        );
        if (!variant)
          return res
            .status(400)
            .json({ message: `Choose a valid set for ${product.name}.` });
        unit = variant.price;
      }
      if (product?.category === "Customisable Hampers") {
        for (const extra of item.customExtras || []) {
          const match = extrasAvailable.find(
            (x) => x.name === extra[0] && x.available !== false,
          );
          if (!match)
            return res.status(400).json({
              message: `${extra[0]} is not an available hamper item.`,
            });
          unit += Number(match.price);
        }
      }
      item.price = unit;
      computed += unit * quantity;
    }
    req.body.total = computed;
    next();
  } catch (e) {
    next(e);
  }
});
app.post("/api/orders", async (req, res) => {
  try {
    const { customer, address, items, paymentMethod } = req.body;
    if (
      !customer?.name ||
      !customer?.phone ||
      !Array.isArray(items) ||
      !items.length
    )
      return res.status(400).json({
        message: "Please provide your contact details and at least one item.",
      });
    let total = 0;
    const availableProducts = await listProducts();
    for (const item of items) {
      const p = availableProducts.find(
        (x) => x.id === item.product || x._id === item.product,
      );
      if (
        !p &&
        String(item.product).startsWith("custom-hamper-") &&
        item.name === "Custom SAKI hamper"
      ) {
        total += Number(item.price) * item.quantity;
        continue;
      }
      if (!p || (!p.stockPending && p.stock < item.quantity))
        return res.status(409).json({
          message: `${p?.name || "An item"} is no longer available in that quantity.`,
        });
      total += Number(item.price) * item.quantity;
    }
    const order = {
      orderNumber: `SK${Date.now().toString().slice(-8)}`,
      customer,
      address,
      items: items.map((i) => {
        const product = availableProducts.find(
          (p) => p.id === i.product || p._id === i.product,
        );
        return {
          ...i,
          image: product?.image || product?.images?.[0]?.url || "",
          product:
            dbOnline && mongoose.isValidObjectId(i.product)
              ? i.product
              : undefined,
        };
      }),
      total,
      orderDate: new Date(),
      transactionId: "",
      deliveryDate: null,
      paymentMethod: "WhatsApp",
      status: "Pending",
      paymentStatus: "Pending",
    };
    if (dbOnline) {
      const created = await Order.create(order);
      for (const item of items)
        if (
          mongoose.isValidObjectId(item.product) &&
          !availableProducts.find((p) => p.id === item.product)?.stockPending
        )
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: -item.quantity } },
          );
      res
        .status(201)
        .json({ orderNumber: created.orderNumber, id: created._id });
    } else {
      order._id = crypto.randomUUID();
      order.createdAt = new Date().toISOString();
      store.orders.unshift(order);
      for (const item of items) {
        const p = store.products.find((x) => x.id === item.product);
        if (p && !p.stockPending) p.stock -= item.quantity;
      }
      await persist();
      res.status(201).json({ orderNumber: order.orderNumber, id: order._id });
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Could not save the order." });
  }
});
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});
app.post("/api/admin/login", limiter, async (req, res) => {
  const email = String(req.body.email || "")
      .trim()
      .toLowerCase(),
    password = String(req.body.password || "");
  const admin = dbOnline
    ? await Admin.findOne({ email })
    : store.admins.find((a) => a.email === email);
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash)))
    return res.status(401).json({ message: "Invalid email or password." });
  issueCookie(res, admin);
  res.json({ ok: true });
});
app.get("/api/admin/me", requireAdmin, (req, res) =>
  res.json({ email: req.admin.email }),
);
app.get("/api/admin/status", requireAdmin, (req, res) =>
  res.json({
    database: dbOnline ? "connected" : "development-json",
    cloudinary: hasCloudinaryCredentials()
      ? "configured"
      : "missing-credentials",
    environment: isProd ? "production" : "development",
  }),
);
app.post("/api/admin/logout", requireAdmin, (req, res) => {
  res.clearCookie("saki_admin", {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
  });
  res.json({ ok: true });
});
app.get("/api/admin/dashboard", requireAdmin, async (req, res) => {
  const products = dbOnline ? await Product.find().lean() : store.products,
    orders = dbOnline
      ? await Order.find().sort({ createdAt: -1 }).lean()
      : store.orders;
  res.json({
    products: products.map(clean),
    orders: orders.map(clean),
    stats: {
      products: products.length,
      orders: orders.length,
      sales: orders
        .filter((o) => o.status !== "Cancelled")
        .reduce((s, o) => s + o.total, 0),
      pending: orders.filter((o) => o.status === "Pending").length,
      lowStock: products.filter((p) => p.stock < 6).length,
    },
  });
});
app.post("/api/admin/products", requireAdmin, async (req, res) => {
  try {
    const body = { ...req.body };
    delete body.id;
    let p;
    if (dbOnline) p = await Product.create(body);
    else {
      p = { ...body, id: crypto.randomUUID(), active: body.active !== false };
      store.products.unshift(p);
      await persist();
    }
    res.status(201).json(clean(p));
  } catch (e) {
    res.status(400).json({ message: e.message || "Invalid product." });
  }
});
app.patch("/api/admin/products/:id", requireAdmin, async (req, res) => {
  try {
    let p;
    if (dbOnline)
      p = await Product.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
    else {
      p = store.products.find((x) => x.id === req.params.id);
      if (p) Object.assign(p, req.body);
      await persist();
    }
    p
      ? res.json(clean(p))
      : res.status(404).json({ message: "Product not found." });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});
app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
  try {
    let removed;
    if (dbOnline) {
      removed = await Product.findByIdAndDelete(req.params.id).lean();
    } else {
      const index = store.products.findIndex((p) => p.id === req.params.id);
      if (index >= 0) removed = store.products.splice(index, 1)[0];
      if (removed) await persist();
    }
    if (!removed) return res.status(404).json({ message: "Product not found." });
    const cleanupWarnings = await cleanupUnusedMedia(productMedia(removed));
    res.json({ ok: true, cleanupWarnings });
  } catch (error) {
    console.error("Product deletion failed:", error.message);
    res.status(500).json({ message: "Could not delete the product." });
  }
});
app.delete(
  "/api/admin/products/:id/images",
  requireAdmin,
  async (req, res) => {
    const requested = {
      publicId: String(req.body.publicId || ""),
      url: String(req.body.url || ""),
    };
    if (!requested.publicId && !requested.url)
      return res.status(400).json({ message: "Choose an image to remove." });
    try {
      let product;
      if (dbOnline) {
        product = await Product.findById(req.params.id);
        if (!product)
          return res.status(404).json({ message: "Product not found." });
        const current = productMedia(product);
        const removed = current.find((image) => mediaMatches(image, requested));
        if (!removed)
          return res.status(404).json({ message: "Product image not found." });
        const images = (product.images || []).filter(
          (image) => !mediaMatches(image, requested),
        );
        const image =
          product.image === removed.url
            ? images[0]?.url || ""
            : product.image;
        product.images = images;
        product.image = image;
        await product.save();
        const cleanupWarnings = await cleanupUnusedMedia([removed]);
        return res.json({
          ...clean(product),
          cleanupWarnings,
        });
      }

      product = store.products.find((p) => p.id === req.params.id);
      if (!product)
        return res.status(404).json({ message: "Product not found." });
      const current = productMedia(product);
      const removed = current.find((image) => mediaMatches(image, requested));
      if (!removed)
        return res.status(404).json({ message: "Product image not found." });
      product.images = (product.images || []).filter(
        (image) => !mediaMatches(image, requested),
      );
      if (product.image === removed.url)
        product.image = product.images[0]?.url || "";
      await persist();
      const cleanupWarnings = await cleanupUnusedMedia([removed]);
      res.json({ ...product, cleanupWarnings });
    } catch (error) {
      console.error("Product image deletion failed:", error.message);
      res.status(500).json({ message: "Could not remove the product image." });
    }
  },
);
app.get("/api/admin/categories", requireAdmin, async (req, res) =>
  res.json(await listCategories({ includeHidden: true })),
);
app.post(
  "/api/admin/categories/upload",
  requireAdmin,
  imageUpload.single("image"),
  async (req, res) => {
    if (!req.file)
      return res.status(400).json({ message: "Choose a collection image." });
    if (!hasCloudinaryCredentials() && isProd)
      return res
        .status(503)
        .json({ message: "Configure Cloudinary environment settings first." });
    try {
      const result = hasCloudinaryCredentials()
        ? await uploadImage(req.file.buffer, "saki/collections")
        : await saveLocalImage(req.file, "collections");
      if (!result.secure_url) return res.json(result);
      res.json({ url: result.secure_url, publicId: result.public_id });
    } catch {
      res.status(502).json({ message: "Collection image upload failed." });
    }
  },
);
app.post("/api/admin/categories", requireAdmin, async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) return res.status(400).json({ message: "Name required." });
  const category = { ...req.body, name, active: true };
  try {
    if (dbOnline) return res.status(201).json(await Category.create(category));
    const x = { ...category, id: crypto.randomUUID() };
    store.categories.push(x);
    await persist();
    res.status(201).json(x);
  } catch (e) {
    res.status(400).json({
      message:
        e.code === 11000
          ? "A collection with that name already exists."
          : "Could not save collection.",
    });
  }
});
app.patch("/api/admin/categories/:id", requireAdmin, async (req, res) => {
  try {
    let previous;
    let updated;
    if (dbOnline) {
      previous = await Category.findById(req.params.id).lean();
      if (!previous) return res.status(404).end();
      updated = await Category.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
    } else {
      previous = store.categories.find((c) => c.id === req.params.id);
      if (!previous) return res.status(404).end();
      previous = { ...previous };
      updated = store.categories.find((c) => c.id === req.params.id);
      Object.assign(updated, req.body);
      await persist();
    }
    const cleanupWarnings = await cleanupUnusedMedia([
      { publicId: previous.imagePublicId, url: previous.image },
    ]);
    res.json({ ...clean(updated), cleanupWarnings });
  } catch (error) {
    console.error("Collection update failed:", error.message);
    res.status(400).json({ message: "Could not update the collection." });
  }
});
app.delete("/api/admin/categories/:id", requireAdmin, async (req, res) => {
  if (dbOnline)
    await Category.findByIdAndUpdate(req.params.id, { active: false });
  else {
    const category = store.categories.find((c) => c.id === req.params.id);
    if (category) category.active = false;
    await persist();
  }
  res.json({ ok: true });
});
app.get("/api/admin/hampers", requireAdmin, async (req, res) =>
  res.json(dbOnline ? await HamperItem.find().lean() : store.hamperItems),
);
app.post("/api/admin/hampers", requireAdmin, async (req, res) => {
  if (dbOnline) return res.status(201).json(await HamperItem.create(req.body));
  const x = { ...req.body, id: crypto.randomUUID() };
  store.hamperItems.push(x);
  await persist();
  res.status(201).json(x);
});
app.patch("/api/admin/hampers/:id", requireAdmin, async (req, res) => {
  if (dbOnline)
    return res.json(
      await HamperItem.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
      }),
    );
  const x = store.hamperItems.find((c) => c.id === req.params.id);
  if (!x) return res.status(404).end();
  Object.assign(x, req.body);
  await persist();
  res.json(x);
});
app.delete("/api/admin/hampers/:id", requireAdmin, async (req, res) => {
  if (dbOnline) await HamperItem.findByIdAndDelete(req.params.id);
  else {
    store.hamperItems = store.hamperItems.filter((c) => c.id !== req.params.id);
    await persist();
  }
  res.json({ ok: true });
});
app.patch("/api/admin/orders/:id", requireAdmin, async (req, res) => {
  const allowedStatuses = [
    "Pending",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
  try {
    const order = dbOnline
      ? await Order.findById(req.params.id)
      : store.orders.find((x) => x._id === req.params.id);
    if (!order) return res.status(404).end();

    const updates = {};
    if (Object.hasOwn(req.body, "status")) {
      if (!allowedStatuses.includes(req.body.status))
        return res.status(400).json({ message: "Invalid status." });
      updates.status = req.body.status;
    }
    for (const field of ["orderDate", "deliveryDate"]) {
      if (!Object.hasOwn(req.body, field)) continue;
      if (field === "deliveryDate" && !req.body[field]) {
        updates[field] = null;
        continue;
      }
      const parsed = new Date(req.body[field]);
      if (!req.body[field] || Number.isNaN(parsed.getTime()))
        return res.status(400).json({ message: `Enter a valid ${field === "orderDate" ? "order" : "delivery"} date.` });
      updates[field] = parsed;
    }
    if (Object.hasOwn(req.body, "transactionId"))
      updates.transactionId = String(req.body.transactionId || "").trim().slice(0, 100);

    if (Object.hasOwn(req.body, "items")) {
      if (!Array.isArray(req.body.items) || req.body.items.length !== order.items.length)
        return res.status(400).json({ message: "Keep the same number of order items." });
      updates.items = order.items.map((oldItem, index) => {
        const next = req.body.items[index];
        const quantity = Number(next.quantity);
        const price = Number(next.price);
        const name = String(next.name || "").trim();
        if (!name || name.length > 160 || !Number.isInteger(quantity) || quantity < 1 || quantity > 99 || !Number.isFinite(price) || price < 0)
          throw Error("Enter a product name, quantity from 1 to 99, and a valid price.");
        return {
          ...oldItem.toObject?.() ?? oldItem,
          name,
          variant: String(next.variant || "").trim().slice(0, 120),
          quantity,
          price,
        };
      });
      updates.total = updates.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    }

    if (dbOnline) {
      if (updates.items) {
        for (let i = 0; i < updates.items.length; i++) {
          const oldItem = order.items[i];
          if (!oldItem.product) continue;
          const product = await Product.findById(oldItem.product);
          if (!product || product.stockPending) continue;
          const newStock = product.stock + oldItem.quantity - updates.items[i].quantity;
          if (newStock < 0)
            return res.status(409).json({ message: `Not enough stock to set ${product.name} to that quantity.` });
          product.stock = newStock;
          await product.save();
        }
      }
      Object.assign(order, updates);
      await order.save();
      return res.json(clean(order));
    }
    Object.assign(order, updates);
    await persist();
    return res.json(order);
  } catch (error) {
    return res.status(400).json({ message: error.message || "Could not update the order." });
  }
});
app.patch("/api/admin/password", requireAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8)
    return res.status(400).json({ message: "Use at least 8 characters." });
  const admin = dbOnline
    ? await Admin.findById(req.admin.id)
    : store.admins.find((a) => a.id === req.admin.id);
  if (
    !admin ||
    !(await bcrypt.compare(currentPassword || "", admin.passwordHash))
  )
    return res.status(400).json({ message: "Current password is incorrect." });
  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  if (dbOnline) await admin.save();
  else await persist();
  res.json({ ok: true });
});
app.post(
  "/api/admin/upload",
  requireAdmin,
  imageUpload.single("image"),
  async (req, res) => {
    if (!req.file)
      return res.status(400).json({ message: "Choose an image to upload." });
    if (!hasCloudinaryCredentials() && isProd)
      return res
        .status(503)
        .json({ message: "Configure Cloudinary environment settings first." });
    try {
      const result = hasCloudinaryCredentials()
        ? await uploadImage(req.file.buffer)
        : await saveLocalImage(req.file, "products");
      if (!result.secure_url) return res.json(result);
      res.json({ url: result.secure_url, publicId: result.public_id });
    } catch (e) {
      res.status(502).json({ message: "Image upload failed." });
    }
  },
);
app.delete("/api/admin/upload", requireAdmin, async (req, res) => {
  const media = {
    publicId: String(req.body.publicId || ""),
    url: String(req.body.url || ""),
  };
  if (!media.publicId && !media.url)
    return res.status(400).json({ message: "Choose an uploaded image to remove." });
  try {
    if (await mediaIsReferenced(media))
      return res.status(409).json({
        message: "This image is still used by a product or collection.",
      });
    const cleanupWarnings = await cleanupUnusedMedia([media]);
    if (cleanupWarnings.length)
      return res.status(502).json({ message: "The stored image could not be deleted." });
    res.json({ ok: true });
  } catch {
    res.status(502).json({ message: "Image delete failed." });
  }
});
app.delete("/api/admin/upload/:publicId(*)", requireAdmin, async (req, res) => {
  if (!hasCloudinaryCredentials())
    return res.status(503).json({ message: "Cloudinary is not configured." });
  try {
    const publicId = req.params.publicId;
    if (await mediaIsReferenced({ publicId }))
      return res.status(409).json({
        message: "This image is still used by a product or collection.",
      });
    res.json(await deleteProductImage(publicId));
  } catch {
    res.status(502).json({ message: "Image delete failed." });
  }
});
if (config.isProduction) {
  app.use(express.static(path.join(ROOT, "dist")));
  app.get("*", (req, res) =>
    res.sendFile(path.join(ROOT, "dist", "index.html")),
  );
}

export { app, boot };

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun)
  boot().then(() =>
    app.listen(PORT, () => console.log(`SAKI server listening on ${PORT}`)),
  );

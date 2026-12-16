import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    catalogId: { type: String, index: true, sparse: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    pricePending: { type: Boolean, default: false },
    oldPrice: Number,
    variant: String,
    variants: [{ label: String, price: Number }],
    colors: [String],
    hamperEligible: [String],
    stockPending: { type: Boolean, default: false },
    image: String,
    images: [{ url: String, publicId: String }],
    description: String,
    stock: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: String,
    customer: { name: String, phone: String },
    address: { line: String, city: String, pincode: String },
    items: [
      {
        product: mongoose.Schema.Types.ObjectId,
        name: String,
        image: String,
        variant: String,
        price: Number,
        quantity: Number,
        customExtras: [mongoose.Schema.Types.Mixed],
        personalMessage: String,
      },
    ],
    total: Number,
    orderDate: { type: Date, default: Date.now },
    transactionId: { type: String, default: "" },
    deliveryDate: { type: Date, default: null },
    paymentMethod: String,
    paymentStatus: { type: String, default: "Pending" },
    status: { type: String, default: "Pending" },
  },
  { timestamps: true },
);

const adminSchema = new mongoose.Schema(
  { email: { type: String, unique: true }, passwordHash: String },
  { timestamps: true },
);
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, unique: true },
    description: String,
    image: String,
    imagePublicId: String,
    icon: String,
    showIcon: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
const hamperSchema = new mongoose.Schema(
  { name: String, price: Number, available: { type: Boolean, default: true } },
  { timestamps: true },
);
const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, required: true },
    whatsappNumber: { type: String, default: "" },
    contactEmail: { type: String, default: "hello@saki.in" },
    instagramHandle: { type: String, default: "saki.bywomen" },
  },
  { timestamps: true },
);

export const Product = mongoose.model("Product", productSchema);
export const Order = mongoose.model("Order", orderSchema);
export const Admin = mongoose.model("Admin", adminSchema);
export const Category = mongoose.model("Category", categorySchema);
export const HamperItem = mongoose.model("HamperItem", hamperSchema);
export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);

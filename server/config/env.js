import "dotenv/config";

const environment = process.env;

export const config = {
  port: Number(environment.PORT || 4000),
  nodeEnv: environment.NODE_ENV || "development",
  isProduction: environment.NODE_ENV === "production",
  mongoUri: environment.MONGODB_URI || "",
  jwtSecret: environment.JWT_SECRET || "",
  adminEmail: environment.ADMIN_EMAIL || "admin@1113",
  adminPassword: environment.ADMIN_PASSWORD || "admin1234",
  clientOrigin: environment.CLIENT_ORIGIN || "http://localhost:5173",
  cloudinary: {
    cloudName: environment.CLOUDINARY_CLOUD_NAME || "",
    apiKey: environment.CLOUDINARY_API_KEY || "",
    apiSecret: environment.CLOUDINARY_API_SECRET || "",
  },
};

export function validateProductionConfig() {
  if (
    config.isProduction &&
    (!config.mongoUri ||
      config.jwtSecret.length < 32 ||
      config.jwtSecret.startsWith("replace-with") ||
      config.adminEmail === "admin@1113" ||
      !config.adminPassword ||
      config.adminPassword.length < 12 ||
      config.adminPassword === "admin1234" ||
      !config.cloudinary.cloudName ||
      !config.cloudinary.apiKey ||
      !config.cloudinary.apiSecret)
  ) {
    throw Error(
      "Production requires MongoDB, Cloudinary, a custom ADMIN_EMAIL, an ADMIN_PASSWORD of at least 12 characters, and a JWT_SECRET of at least 32 characters.",
    );
  }
}

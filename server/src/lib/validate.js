import { z } from "zod";
import { CATEGORIES } from "./categories.js";
import { STATES } from "./delivery.js";

// Photos must come from our own Cloudinary account
const imagePrefix = () =>
  process.env.CLOUDINARY_CLOUD_NAME
    ? `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`
    : "https://res.cloudinary.com/";

// Videos must come from our own Cloudinary account too
const videoPrefix = () =>
  process.env.CLOUDINARY_CLOUD_NAME
    ? `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload/`
    : "https://res.cloudinary.com/";
const video = z
  .string()
  .max(500)
  .refine(
    (u) => u === "" || u.startsWith(videoPrefix()),
    "Videos must be uploaded through the app",
  );

const name = z
  .string()
  .trim()
  .min(2, "Name is too short")
  .max(80, "Name is too long");
const description = z.string().trim().max(1000, "Description is too long");
const price = z.coerce
  .number()
  .int("Price must be a whole number of naira")
  .min(100, "Price must be at least ₦100")
  .max(10_000_000, "Price is too high");
const images = z
  .array(
    z
      .string()
      .refine(
        (u) => u.startsWith(imagePrefix()),
        "Photos must be uploaded through the app",
      ),
  )
  .max(5, "Maximum 5 photos");

// One photo per color. Keys are lowercase color names, values must be our own Cloudinary photos.
const colorImages = z
  .record(
    z.string().max(30, "Color is too long"),
    z
      .string()
      .refine(
        (u) => u.startsWith(imagePrefix()),
        "Photos must be uploaded through the app",
      ),
  )
  .refine((o) => Object.keys(o).length <= 20, "Too many color photos");

// Empty means "no collection": the product only shows under All
const category = z.enum(CATEGORIES).or(z.literal(""));

const variant = z.object({
  size: z
    .string()
    .trim()
    .min(1, "Every row needs a size")
    .max(20, "Size is too long"),
  color: z
    .string()
    .trim()
    .min(1, "Every row needs a color")
    .max(30, "Color is too long"),
  stock: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .min(0, "Quantity can't be negative")
    .max(100000, "Quantity is too high"),
});

const hasNoDuplicates = (rows) =>
  new Set(rows.map((r) => `${r.size}|${r.color}`.toLowerCase())).size ===
  rows.length;
const DUPLICATE_MESSAGE =
  "Two rows have the same size and color. Combine them into one row.";

export const createProductSchema = z
  .object({
    name,
    description: description.optional(),
    price,
    images: images.default([]),
    colorImages: colorImages.default({}),
    category: category.default(""),
    video: video.default(""),
    variants: z
      .array(variant)
      .min(1, "Add at least one size and color")
      .max(60, "Too many size and color rows"),
  })
  .refine((p) => hasNoDuplicates(p.variants), {
    message: DUPLICATE_MESSAGE,
    path: ["variants"],
  });

// For edits: every field is optional. A row with an id updates that row. A row without one is new.
export const updateProductSchema = z
  .object({
    name: name.optional(),
    description: description.nullable().optional(),
    price: price.optional(),
    images: images.optional(),
    colorImages: colorImages.optional(),
    category: category.optional(),
    video: video.optional(),
    isActive: z.boolean().optional(),
    variants: z
      .array(variant.extend({ id: z.number().int().positive().optional() }))
      .max(60, "Too many size and color rows")
      .optional(),
  })
  .refine((p) => !p.variants || hasNoDuplicates(p.variants), {
    message: DUPLICATE_MESSAGE,
    path: ["variants"],
  });

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name is too short")
    .max(60, "Name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email")
    .max(120, "Email is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(120),
  password: z.string().min(1).max(100),
});

export const firstError = (error) =>
  error.issues[0]?.message ?? "Invalid request";

export const checkoutSchema = z
  .object({
    items: z
      .array(
        z.object({
          variantId: z.number().int().positive(),
          quantity: z
            .number()
            .int()
            .min(1, "Quantity must be at least 1")
            .max(10, "Maximum 10 per item"),
        }),
      )
      .min(1, "Your bag is empty")
      .max(10),
    customerName: z.string().trim().min(2, "Enter your full name").max(80),
    customerPhone: z
      .string()
      .trim()
      .regex(/^\+?[0-9][0-9\s-]{6,17}$/, "Enter a valid phone number"),
    customerEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email")
      .max(120),
    discountCode: z.string().trim().max(30).default(""),
    deliveryMethod: z.enum(["DELIVERY", "PICKUP"]).default("DELIVERY"),
    address: z.string().trim().max(200).default(""),
    city: z.string().trim().max(60).default(""),
    state: z.string().trim().max(60).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.deliveryMethod !== "DELIVERY") return;
    if (v.address.length < 5)
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Enter your full delivery address",
      });
    if (v.city.length < 2)
      ctx.addIssue({
        code: "custom",
        path: ["city"],
        message: "Enter your city",
      });
    if (!STATES.includes(v.state))
      ctx.addIssue({
        code: "custom",
        path: ["state"],
        message: "Choose your state",
      });
  });

export const deliverySettingsSchema = z
  .object({
    fees: z.record(
      z.string(),
      z.number().int("Fees must be whole naira").min(0).max(200000),
    ),
    freeAbove: z.number().int().min(0).max(100000000),
    pickupEnabled: z.boolean(),
    pickupAddress: z.string().trim().max(200),
  })
  .refine(
    (o) => Object.keys(o.fees).every((s) => STATES.includes(s)),
    "Unknown state in the fee list",
  );

// The size chart is typed by the seller as lines of comma-separated values
export const sizeGuideSchema = z.object({
  text: z.string().max(3000, "That is too long"),
});

export const discountSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z0-9]{3,20}$/,
        "Use 3 to 20 letters or numbers, with no spaces",
      ),
    type: z.enum(["PERCENT", "FIXED"]),
    value: z.number().int("Use a whole number").min(1),
    minSubtotal: z.number().int().min(0).max(100000000).default(0),
    maxUses: z.number().int().min(1).max(1000000).nullable().default(null),
    expiresAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date")
      .nullable()
      .default(null),
  })
  .superRefine((v, ctx) => {
    if (v.type === "PERCENT" && v.value > 90)
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Percent must be between 1 and 90",
      });
    if (v.type === "FIXED" && (v.value < 100 || v.value > 1000000)) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Amount must be between ₦100 and ₦1,000,000",
      });
    }
    if (
      v.expiresAt &&
      Number.isNaN(new Date(`${v.expiresAt}T23:59:59+01:00`).getTime())
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Choose a valid date",
      });
    }
  });

export const bannerSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the banner a title")
    .max(60, "Title is too long"),
  subtitle: z.string().trim().max(120, "Subtitle is too long").default(""),
  buttonText: z.string().trim().max(24, "Button text is too long").default(""),
  link: z
    .string()
    .trim()
    .max(200)
    .refine(
      (l) => l === "" || l.startsWith("/") || l.startsWith("https://"),
      "The link must start with / or https://",
    )
    .default(""),
  image: z
    .string()
    .max(500)
    .refine(
      (u) => u === "" || u.startsWith(imagePrefix()),
      "Photos must be uploaded through the app",
    )
    .default(""),
});

export const announcementSchema = z.object({
  text: z.string().trim().max(120, "That is too long"),
});

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long");

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9][0-9\s-]{6,17})?$/, "Enter a valid phone number")
    .default(""),
  password,
});

export const customerLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  password: z.string().min(1, "Enter your password").max(72),
});

export const passwordChangeSchema = z.object({
  current: z.string().min(1).max(72),
  next: password,
});

export const checkoutSettingsSchema = z.object({ requireAccount: z.boolean() });

export const customerPushSchema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({
    p256dh: z.string().min(10).max(300),
    auth: z.string().min(10).max(300),
  }),
  orderReference: z.string().trim().max(60).optional(),
});

export const broadcastSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Write a title")
    .max(50, "Title is too long (50 letters at most)"),
  body: z
    .string()
    .trim()
    .min(1, "Write a message")
    .max(120, "Message is too long (120 letters at most)"),
  url: z
    .string()
    .trim()
    .max(200)
    .refine(
      (u) => u === "" || u.startsWith("/"),
      "The link must start with /, for example /shop",
    )
    .default(""),
});

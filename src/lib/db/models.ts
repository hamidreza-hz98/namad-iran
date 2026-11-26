import mongoose, { Schema } from "mongoose";

const text = (maxLength: number, required = false) => ({
  type: String,
  trim: true,
  maxlength: maxLength,
  required,
});
const slug = {
  ...text(160, true),
  match: /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u,
};
const ref = (name: string) => ({ type: Schema.Types.ObjectId, ref: name });
const refs = (name: string) => ({ type: [ref(name)], default: [] });
const seo = new Schema(
  { title: text(160), description: text(320), shareImage: ref("Media") },
  { _id: false },
);
const common = {
  title: text(200, true),
  slug,
  status: {
    type: String,
    enum: ["draft", "published", "inactive"],
    default: "draft",
    required: true,
  },
  order: { type: Number, default: 0, min: 0 },
  seo: { type: seo, default: () => ({}) },
  searchTokens: { type: [String], default: undefined },
};
const options = { timestamps: true, bufferCommands: false } as const;
const indexed = (schema: Schema) => {
  schema.index({ slug: 1 }, { unique: true });
  schema.index({ status: 1, order: 1, _id: 1 });
  return schema;
};
const attributes = {
  packagingTypes: refs("Taxonomy"),
  applications: refs("Taxonomy"),
  materials: refs("Taxonomy"),
  industries: refs("Industry"),
  printTechniques: refs("Taxonomy"),
};

const categorySchema = indexed(
  new Schema(
    {
      ...common,
      description: text(6000),
      image: ref("Media"),
      motionVariant: {
        type: String,
        enum: ["box", "cylinder", "pouch"],
        default: "box",
      },
    },
    options,
  ),
);
const industrySchema = indexed(
  new Schema(
    { ...common, description: text(6000), image: ref("Media") },
    options,
  ),
);
for (const schema of [categorySchema])
  schema.index({ status: 1, searchTokens: 1 });
const taxonomySchema = new Schema(
  {
    ...common,
    kind: {
      type: String,
      enum: ["packagingType", "application", "material", "printTechnique"],
      required: true,
    },
  },
  options,
);
taxonomySchema.index({ kind: 1, slug: 1 }, { unique: true });
taxonomySchema.index({ kind: 1, status: 1, order: 1 });
const productSchema = indexed(
  new Schema(
    {
      ...common,
      shortDescription: text(500),
      description: text(12000),
      category: ref("Category"),
      ...attributes,
      images: refs("Media"),
      featuredImage: ref("Media"),
      badges: { type: [String], default: [] },
      catalogColor: {
        type: String,
        default: "#243e35",
        match: /^#[0-9a-fA-F]{6}$/,
      },
      catalogMaterial: {
        type: String,
        enum: ["matte", "metallic"],
        default: "matte",
      },
      featured: { type: Boolean, default: false },
    },
    options,
  ),
);
const projectSchema = indexed(
  new Schema(
    {
      ...common,
      shortDescription: text(500),
      description: text(12000),
      category: ref("Category"),
      ...attributes,
      images: refs("Media"),
      featuredImage: ref("Media"),
      services: refs("Service"),
      badges: { type: [String], default: [] },
      catalogColor: {
        type: String,
        default: "#243e35",
        match: /^#[0-9a-fA-F]{6}$/,
      },
      catalogMaterial: {
        type: String,
        enum: ["matte", "metallic"],
        default: "matte",
      },
      problem: text(6000),
      solution: text(6000),
      result: text(6000),
      featured: { type: Boolean, default: false },
    },
    options,
  ),
);
const serviceSchema = indexed(
  new Schema(
    {
      ...common,
      shortDescription: text(500),
      description: text(12000),
      category: ref("Category"),
      ...attributes,
      images: refs("Media"),
      featuredImage: ref("Media"),
      badges: { type: [String], default: [] },
      featured: { type: Boolean, default: false },
      stages: { type: [String], default: [] },
    },
    options,
  ),
);
for (const schema of [productSchema, projectSchema, serviceSchema]) {
  schema.index({ status: 1, searchTokens: 1 });
  schema.index({ status: 1, category: 1, order: 1 });
  schema.index({ status: 1, industries: 1, order: 1 });
}
for (const schema of [productSchema, projectSchema]) {
  for (const field of [
    "packagingTypes",
    "applications",
    "materials",
    "printTechniques",
  ])
    schema.index({ status: 1, [field]: 1 });
  schema.index({ status: 1, createdAt: -1, _id: -1 });
  schema.index({ status: 1, featured: -1, order: 1, _id: 1 });
}
const bannerSchema = new Schema(
  { ...common, image: ref("Media"), body: text(1000), link: text(2048) },
  options,
);
bannerSchema.index({ slug: 1 }, { unique: true });
bannerSchema.index({ status: 1, order: 1 });
const settingsSchema = new Schema(
  {
    key: { type: String, required: true, enum: ["site"], default: "site" },
    home: { title: text(200), description: text(6000) },
    homeCopy: { type: Map, of: text(1000), default: {} },
    siteCopy: { type: Map, of: text(1000), default: {} },
    navigation: {
      type: [
        {
          _id: false,
          path: text(100, true),
          label: text(80, true),
          active: { type: Boolean, default: true },
          order: { type: Number, default: 0, min: 0 },
        },
      ],
      default: undefined,
    },
    footer: { text: text(1000) },
    faqs: {
      type: [
        {
          _id: false,
          question: text(300, true),
          answer: text(4000, true),
          active: { type: Boolean, default: true },
          order: { type: Number, default: 0, min: 0 },
        },
      ],
      default: [],
    },
    logos: {
      type: [
        {
          _id: false,
          name: text(200, true),
          image: ref("Media"),
          permitted: { type: Boolean, default: false },
          active: { type: Boolean, default: false },
          order: { type: Number, default: 0, min: 0 },
        },
      ],
      default: [],
    },
    about: { title: text(200), description: text(12000) },
    contact: {
      address: text(1000),
      phone: text(100),
      email: text(254),
      hours: text(1000),
      mapUrl: text(2048),
      messengerUrl: text(2048),
      title: text(200),
      description: text(6000),
      messengers: {
        type: [{ _id: false, label: text(100, true), url: text(2048, true) }],
        default: [],
      },
    },
    staticSeo: { type: Map, of: seo, default: {} },
  },
  options,
);
settingsSchema.index({ key: 1 }, { unique: true });
const messageSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["contact", "consultation", "inquiry"],
      required: true,
    },
    name: text(200, true),
    contact: text(254, true),
    body: text(10000, true),
    industry: ref("Industry"),
    industryName: text(200),
    productType: text(200),
    product: ref("Product"),
    service: ref("Service"),
    sourcePath: text(2048),
    attachments: refs("MessageAttachment"),
    sms: {
      type: new Schema(
        {
          state: {
            type: String,
            enum: [
              "disabled",
              "pending",
              "sending",
              "sent",
              "failed",
              "unknown",
            ],
            required: true,
          },
          attempts: { type: Number, default: 0 },
          attemptId: text(64),
          startedAt: Date,
          finishedAt: Date,
          reason: {
            type: String,
            enum: ["", "disabled", "configuration", "rejected", "uncertain"],
            default: "",
          },
          provider: {
            type: String,
            enum: ["", "mock", "kavenegar"],
            default: "",
          },
        },
        { _id: false },
      ),
      default: undefined,
    },
    status: {
      type: String,
      enum: ["new", "in_progress", "answered"],
      default: "new",
      required: true,
    },
  },
  options,
);
messageSchema.index({ status: 1, createdAt: -1 });

// Reuse models during Next.js development hot reload; no connection is opened at import.
export const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);
export const Industry =
  mongoose.models.Industry || mongoose.model("Industry", industrySchema);
export const Taxonomy =
  mongoose.models.Taxonomy || mongoose.model("Taxonomy", taxonomySchema);
export const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);
export const Project =
  mongoose.models.Project || mongoose.model("Project", projectSchema);
export const Service =
  mongoose.models.Service || mongoose.model("Service", serviceSchema);
export const Banner =
  mongoose.models.Banner || mongoose.model("Banner", bannerSchema);
export const SiteSettings =
  mongoose.models.SiteSettings ||
  mongoose.model("SiteSettings", settingsSchema);
export const Message =
  mongoose.models.Message || mongoose.model("Message", messageSchema);
export const models = [
  Category,
  Industry,
  Taxonomy,
  Product,
  Project,
  Service,
  Banner,
  SiteSettings,
  Message,
];

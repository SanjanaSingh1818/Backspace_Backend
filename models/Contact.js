import mongoose from "mongoose";
import { DEFAULT_LOCATION_ID, LOCATION_IDS } from "../config/locations.js";

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    message: { type: String, required: true },
    service_interest: { type: String },

    // Branch the enquiry is for, so the team knows where to follow up.
    location: {
      type: String,
      enum: LOCATION_IDS,
      default: DEFAULT_LOCATION_ID,
      index: true,
    },

    status: { type: String, default: "pending" },
    remark: { type: String, default: "" },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

export default mongoose.model("Contact", contactSchema);

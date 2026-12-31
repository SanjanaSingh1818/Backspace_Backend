import express from "express";
import Workspace from "../models/Workspace.js";
import { protect } from "../middleware/authMiddleware.js";
import upload from "../middleware/cloudinaryUpload.js";
import { deleteFromCloudinary } from "../utils/cloudinaryHelpers.js";
import { normalizeLocation } from "../config/locations.js";

const router = express.Router();

// Only the fields the cards actually render - keeps the public payload small.
const PUBLIC_FIELDS =
  "title description image_url price discount pricing_type location cta_text cta_url is_active";

const toBoolean = (value) => value === true || value === "true";

/* ==============================
   GET ALL WORKSPACES
============================== */
router.get("/", async (req, res) => {
  try {
    // Cache at the CDN/browser for 5 minutes and keep serving the stale copy
    // for a day while it revalidates, so a cold Render dyno never blocks
    // first paint on the website.
    res.set(
      "Cache-Control",
      "public, max-age=300, s-maxage=300, stale-while-revalidate=86400"
    );

    const filter = {};
    if (typeof req.query.location === "string" && req.query.location.trim()) {
      filter.location = normalizeLocation(req.query.location);
    }

    const workspaces = await Workspace.find(filter)
      .select(PUBLIC_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch workspaces" });
  }
});

/* ==============================
   GET SINGLE WORKSPACE
============================== */
router.get("/:id", async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id).lean();

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    res.json(workspace);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch workspace" });
  }
});

/* ==============================
   CREATE WORKSPACE
============================== */
router.post("/", protect, upload.single("image"), async (req, res) => {
  try {
    if (!req.file || !req.file.path) {
      return res.status(400).json({ message: "Image upload failed" });
    }

    if (!req.body.pricing_type) {
      return res.status(400).json({ message: "pricing_type is required" });
    }

    const workspace = await Workspace.create({
      title: req.body.title,
      description: req.body.description,
      image_url: req.file.path, // Cloudinary URL
      price: Number(req.body.price),
      discount: Number(req.body.discount) || 0,
      pricing_type: req.body.pricing_type,
      location: normalizeLocation(req.body.location),
      cta_text: req.body.cta_text || "Book Now",
      cta_url: req.body.cta_url || "#",
      is_active: toBoolean(req.body.is_active),
    });

    res.status(201).json(workspace);
  } catch (error) {
    console.error("CREATE WORKSPACE ERROR:", error);
    res.status(500).json({ message: "Failed to create workspace" });
  }
});

/* ==============================
   UPDATE WORKSPACE (WITH IMAGE CLEANUP)
============================== */
router.put("/:id", protect, upload.single("image"), async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    let imageUrl = workspace.image_url;

    // If a new image was uploaded, swap it in and drop the old one.
    if (req.file) {
      await deleteFromCloudinary(workspace.image_url);
      imageUrl = req.file.path;
    } else if (typeof req.body.image_url === "string" && req.body.image_url.trim()) {
      imageUrl = req.body.image_url.trim();
    }

    // Build the update from the fields actually sent, so a partial edit form
    // cannot silently blank out values it does not include (is_active was
    // being reset to false on every edit).
    const update = { image_url: imageUrl };

    if (typeof req.body.title === "string") update.title = req.body.title;
    if (typeof req.body.description === "string") update.description = req.body.description;
    if (req.body.price !== undefined) update.price = Number(req.body.price);
    if (req.body.discount !== undefined) update.discount = Number(req.body.discount) || 0;
    if (req.body.pricing_type) update.pricing_type = req.body.pricing_type;
    if (req.body.location !== undefined) update.location = normalizeLocation(req.body.location);
    if (typeof req.body.cta_text === "string") update.cta_text = req.body.cta_text;
    if (typeof req.body.cta_url === "string") update.cta_url = req.body.cta_url;
    if (req.body.is_active !== undefined) update.is_active = toBoolean(req.body.is_active);

    const updated = await Workspace.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });

    res.json(updated);
  } catch (error) {
    console.error("UPDATE ERROR:", error);
    res.status(500).json({ message: "Failed to update workspace" });
  }
});

/* ==============================
   DELETE WORKSPACE (WITH IMAGE DELETE)
============================== */
router.delete("/:id", protect, async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found.",
      });
    }

    await deleteFromCloudinary(workspace.image_url);
    await workspace.deleteOne();

    res.json({
      success: true,
      message: "Workspace and image deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error while deleting workspace.",
    });
  }
});

export default router;

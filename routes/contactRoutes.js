import express from "express";
import Contact from "../models/Contact.js";
import { protect } from "../middleware/authMiddleware.js";
import { normalizeLocation } from "../config/locations.js";

const router = express.Router();

const ALLOWED_STATUSES = ["pending", "contacted", "closed"];
const asTrimmedString = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

// CREATE new contact
router.post("/", async (req, res) => {
  try {
    // Only accept the fields the public form owns - status and remark are
    // set by the admin team, never by the submitter.
    const payload = {
      name: asTrimmedString(req.body.name, 120),
      email: asTrimmedString(req.body.email, 160).toLowerCase(),
      phone: asTrimmedString(req.body.phone, 32),
      message: asTrimmedString(req.body.message, 4000),
      service_interest: asTrimmedString(req.body.service_interest, 64),
      location: normalizeLocation(req.body.location),
    };

    if (!payload.name || !payload.email || !payload.phone || !payload.message) {
      return res
        .status(400)
        .json({ message: "Name, email, phone and message are all required." });
    }

    const contact = await Contact.create(payload);
    res.status(201).json(contact);
  } catch (err) {
    console.error("Error saving contact:", err);
    res.status(500).json({ message: "Error saving contact" });
  }
});

// GET all contacts
router.get("/", protect, async (req, res) => {
  try {
    const filter = {};
    if (typeof req.query.location === "string" && req.query.location.trim()) {
      filter.location = normalizeLocation(req.query.location);
    }

    const contacts = await Contact.find(filter).sort({ created_at: -1 }).lean();
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: "Error fetching contacts" });
  }
});

// UPDATE contact status
router.put("/:id", protect, async (req, res) => {
  try {
    const update = {};

    if (typeof req.body.status === "string") {
      if (!ALLOWED_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid status value." });
      }
      update.status = req.body.status;
    }

    if (typeof req.body.remark === "string") {
      update.remark = req.body.remark.trim().slice(0, 2000);
    }

    const contact = await Contact.findByIdAndUpdate(req.params.id, update, {
      new: true,
    });

    if (!contact) return res.status(404).json({ message: "Contact not found" });

    res.json({
      success: true,
      message: "Contact updated successfully",
      contact,
    });
  } catch (err) {
    res.status(500).json({ message: "Error updating contact" });
  }
});

export default router;

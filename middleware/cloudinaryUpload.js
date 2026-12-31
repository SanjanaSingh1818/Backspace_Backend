import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "backspace/workspaces",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    // Store a sensibly sized master instead of the raw camera file. Cards never
    // render wider than ~800px, so a 1600px master covers retina with room to
    // spare and cuts the delivered bytes dramatically.
    transformation: [
      { width: 1600, height: 1200, crop: "limit" },
      { quality: "auto:good", fetch_format: "auto" },
    ],
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype?.startsWith("image/")) return cb(null, true);
    cb(new Error("Only image uploads are allowed"));
  },
});

export default upload;

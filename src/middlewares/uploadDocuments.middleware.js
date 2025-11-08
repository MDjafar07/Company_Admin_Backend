
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import express from "express";
import fetch from "node-fetch";

const app = express();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(file.originalname.toLowerCase());
    if (extname) return cb(null, true);
    cb(new Error("Only images and PDFs are allowed"));
  },
}).array("documents", 10);

// Upload route
export const uploadDocuments = (req, res, next) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.files || req.files.length === 0) return next();

    try {
      const uploadPromises = req.files.map((file) => {
        return new Promise((resolve, reject) => {
           const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: "kycDocuments",
              resource_type: "auto", // auto detects PDF vs image  
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result.secure_url); // This works for images
            }
          );
          stream.end(file.buffer);
        });
      });

      const urls = await Promise.all(uploadPromises);
      req.files = urls;
      next();
    } catch (error) {
      console.error("Cloudinary error:", error);
      res.status(500).json({
        success: false,
        message: "Upload to Cloudinary failed",
        error: error.message,
      });
    }
  });
};
import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import { verifyToken } from "../middleware/authMiddleware.js";

dotenv.config();

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB, the size the tutor forms allow
  },
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadToCloudinary = async (file, folder) => {

  // VALID FILE TYPES
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "application/pdf",
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    throw Object.assign(new Error("This file type is not supported. Please upload a JPG, PNG or PDF."), { status: 400 });
  }

  const base64 = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;

  const result = await cloudinary.uploader.upload(base64, {
    folder,
    resource_type: "auto",
  });

  return result.secure_url;
};

/** Tutor documents are taken as PDF only, and the profile photo as an image only. */
const DOCUMENTS = { idProof: "ID proof", expCert: "Education certificate", otherDoc: "Resume" };
const isPdf = (file) => file.mimetype === "application/pdf" && file.buffer.subarray(0, 1024).includes("%PDF-");

const receiveFiles = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "idProof", maxCount: 1 },
  { name: "expCert", maxCount: 1 },
  { name: "otherDoc", maxCount: 1 },
  { name: "photo", maxCount: 1 },
]);

router.post(
  "/",
  (req, res, next) => receiveFiles(req, res, (err) => {
    if (!err) return next();
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    res.status(400).json({ message: tooBig ? "This file is too big. Please choose one under 8MB." : "We could not read this file. Please try again." });
  }),
  (req, res, next) => {
    // Only require authorization if uploading a blog cover image
    if (req.files && req.files.image) {
      return verifyToken(["admin", "blog-editor"])(req, res, next);
    }
    next();
  },
  async (req, res) => {
    try {

      const files = req.files || {};
      const uploadedFiles = {};

      if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).json({
          message: "No files received",
        });
      }

      // Checked before anything is stored
      for (const [key, label] of Object.entries(DOCUMENTS)) {
        if (files[key]?.[0] && !isPdf(files[key][0])) {
          return res.status(400).json({ message: `${label} must be a PDF file. Images are not accepted.` });
        }
      }

      if (files.photo?.[0] && !/^image\/(jpe?g|png)$/.test(files.photo[0].mimetype)) {
        return res.status(400).json({ message: "Profile photo must be a JPG or PNG image." });
      }

      // BLOG IMAGE
      if (files.image && files.image[0]) {
        uploadedFiles.imageUrl = await uploadToCloudinary(
          files.image[0],
          "saraswati-blogs"
        );
      }

      // ID PROOF
      if (files.idProof && files.idProof[0]) {
        uploadedFiles.idProof = await uploadToCloudinary(
          files.idProof[0],
          "saraswati-tutors"
        );
      }

      // EDUCATION CERTIFICATE
      if (files.expCert && files.expCert[0]) {
        uploadedFiles.expCert = await uploadToCloudinary(
          files.expCert[0],
          "saraswati-tutors"
        );
      }

      // OTHER DOC
      if (files.otherDoc && files.otherDoc[0]) {
        uploadedFiles.otherDoc = await uploadToCloudinary(
          files.otherDoc[0],
          "saraswati-tutors"
        );
      }

      // PROFILE PHOTO
      if (files.photo && files.photo[0]) {
        uploadedFiles.photo = await uploadToCloudinary(
          files.photo[0],
          "saraswati-tutors/profile"
        );
      }

      if (Object.keys(uploadedFiles).length === 0) {
        return res.status(400).json({
          message: "No valid files uploaded",
        });
      }

      res.json(uploadedFiles);

    } catch (error) {

      console.error("UPLOAD ERROR FULL:", {
        message: error.message,
        stack: error.stack,
      });

      res.status(error.status || 500).json({
        message: error.message || "Upload failed",
      });
    }
  }
);

export default router;
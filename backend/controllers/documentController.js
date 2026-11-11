const User = require("../models/User");
const { getBucket } = require("../gridfs");
const { asyncHandler, httpError } = require("../helper/utils");
const mongoose = require("mongoose");

const ALLOWED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/jpg",
];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// POST /api/documents/upload
// multipart/form-data: file + body fields (docType, name, issuingOrg, certNumber, issueDate, expiryDate)
// Validation is done here (after multer stores the buffer in memory)
exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) throw httpError(400, "No file uploaded");
  if (!ALLOWED_MIME.includes(req.file.mimetype))
    throw httpError(400, "Only PDF, JPEG and PNG files are allowed");
  if (req.file.size > MAX_SIZE_BYTES)
    throw httpError(400, "File is too large. Maximum size is 5 MB.");

  const user = await User.findById(req.user._id);

  // Stream the buffer into GridFS
  const bucket = getBucket();
  const uploadStream = bucket.openUploadStream(req.file.originalname, {
    contentType: req.file.mimetype,
    metadata: { uploadedBy: user._id, contentType: req.file.mimetype },
  });

  await new Promise((resolve, reject) => {
    uploadStream.on("finish", resolve);
    uploadStream.on("error", reject);
    uploadStream.end(req.file.buffer);
  });

  const fileId = uploadStream.id;

  // Save metadata on the User document
  const docMeta = {
    docType: req.body.docType || "other",
    name: req.body.name || req.file.originalname,
    issuingOrg: req.body.issuingOrg,
    certNumber: req.body.certNumber,
    issueDate: req.body.issueDate || null,
    expiryDate: req.body.expiryDate || null,
    gridfsFileId: fileId,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    uploadedAt: new Date(),
  };

  user.documents.push(docMeta);
  await user.save();

  res.status(201).json({
    message: "Document uploaded",
    document: user.documents[user.documents.length - 1],
  });
});

// GET /api/documents — list my documents (or any user's for owner)
exports.list = asyncHandler(async (req, res) => {
  let userId = req.user._id;
  // Owner can list any user's documents via ?userId=
  if (req.user.role === "owner" && req.query.userId) {
    userId = req.query.userId;
  }
  const user = await User.findById(userId).select("documents name surname");
  if (!user) throw httpError(404, "User not found");
  res.json({ count: user.documents.length, documents: user.documents });
});

// GET /api/documents/:fileId/view — stream the file from GridFS
exports.view = asyncHandler(async (req, res) => {
  const fileId = new mongoose.Types.ObjectId(req.params.fileId);
  const bucket = getBucket();

  // Find the file to get its metadata (contentType)
  const files = await bucket.find({ _id: fileId }).toArray();
  if (!files.length) throw httpError(404, "Document not found");

  const file = files[0];

  // RBAC: owner can view any; trainer/dietitian only their own; member blocked
  let owner = null;
  if (req.user.role !== "owner") {
    // Check the file belongs to the requesting user
    owner = await User.findOne({ "documents.gridfsFileId": fileId });
    if (!owner || !owner._id.equals(req.user._id))
      throw httpError(403, "Access denied");
  } else {
    owner = await User.findOne({ "documents.gridfsFileId": fileId });
  }

  const userDoc = owner?.documents?.find((d) => d.gridfsFileId && d.gridfsFileId.equals(fileId));
  const contentType =
    file.contentType ||
    file.metadata?.contentType ||
    userDoc?.mimeType ||
    "application/octet-stream";

  res.set("Content-Type", contentType);
  res.set(
    "Content-Disposition",
    `inline; filename="${file.filename}"`,
  );

  const downloadStream = bucket.openDownloadStream(fileId);
  downloadStream.on("error", () => res.status(404).json({ message: "File not found" }));
  downloadStream.pipe(res);
});

// DELETE /api/documents/:docId — remove document metadata + GridFS file
exports.remove = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const doc = user.documents.id(req.params.docId);
  if (!doc) throw httpError(404, "Document not found");

  const fileId = doc.gridfsFileId;
  doc.deleteOne();
  await user.save();

  // Delete from GridFS (best effort)
  try {
    const bucket = getBucket();
    await bucket.delete(fileId);
  } catch (_) {
    // File may already be gone; don't fail the request
  }

  res.json({ message: "Document deleted" });
});

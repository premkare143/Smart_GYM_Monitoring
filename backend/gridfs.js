const mongoose = require("mongoose");
const { GridFSBucket } = require("mongodb");

let bucket;

// Call this once after mongoose connects
function initGridFS() {
  const db = mongoose.connection.db;
  bucket = new GridFSBucket(db, { bucketName: "documents" });
  console.log("GridFS bucket initialised");
}

function getBucket() {
  if (!bucket) throw new Error("GridFS not initialised. Call initGridFS() first.");
  return bucket;
}

module.exports = { initGridFS, getBucket };

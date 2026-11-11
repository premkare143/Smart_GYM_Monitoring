const fs = require('fs');
const path = require('path');
const mongoose = require('../backend/node_modules/mongoose');

async function backup() {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_gym";
  console.log("Connecting to MongoDB for backup...");
  await mongoose.connect(uri);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(__dirname, '..', 'backups', timestamp);

  fs.mkdirSync(backupDir, { recursive: true });

  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`Found ${collections.length} collections.`);

  for (const col of collections) {
    const colName = col.name;
    const data = await mongoose.connection.db.collection(colName).find({}).toArray();
    const filePath = path.join(backupDir, `${colName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`Exported ${data.length} docs from ${colName} -> ${filePath}`);
  }

  await mongoose.disconnect();
  console.log(`Backup completed successfully at: ${backupDir}`);
}

backup().catch(err => {
  console.error("Backup failed:", err);
  process.exit(1);
});


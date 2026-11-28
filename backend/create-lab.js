const fs = require("fs");
const path = require("path");
const { PrivateKey } = require("@hashgraph/sdk");

const labsFile = path.join(__dirname, "data", "labs.json");

const labs = fs.existsSync(labsFile)
  ? JSON.parse(fs.readFileSync(labsFile, "utf8"))
  : [];

if (labs.length > 0) {
  console.log("A lab already exists. Nothing was changed.");
  process.exit(0);
}

const key = PrivateKey.generateECDSA();

labs.push({
  labId: "LAB-001",
  name: "Demo Accredited Laboratory",
  publicKey: key.publicKey.toStringRaw()
});

fs.writeFileSync(labsFile, JSON.stringify(labs, null, 4), "utf8");

console.log("Lab registered in backend/data/labs.json");
console.log("Add this line to your .env file (keep it secret):");
console.log("LAB_PRIVATE_KEY=" + key.toStringRaw());
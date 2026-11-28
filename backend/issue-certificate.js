require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { PrivateKey } = require("@hashgraph/sdk");
const { recordOnHedera, client } = require("./hedera");
const { certificateMessage } = require("./lab");

const dataFolder = path.join(__dirname, "data");
const offersFile = path.join(dataFolder, "offers.json");
const labsFile = path.join(dataFolder, "labs.json");
const certificatesFile = path.join(dataFolder, "certificates.json");

// DEMO VALUES: simulated laboratory results (not a real analysis)
const measurements = {
  ph: 7.2,
  tds: 300,
  conductivity: 600,
  bod5: 20,
  cod: 70,
  tss: 15
};

const offers = JSON.parse(fs.readFileSync(offersFile, "utf8"));
const offerId = process.argv[2];

// Without an offer ID: show the available offers
if (!offerId) {
  console.log("Usage: node backend/issue-certificate.js OFFER_ID");
  console.log("Available offers:");
  offers.forEach(offer => {
    console.log(" - " + offer.id + " | " + offer.supplierName + " | " + offer.location);
  });
  process.exit(0);
}

const offer = offers.find(item => item.id === offerId);

if (!offer) {
  console.log("Offer not found.");
  process.exit(1);
}

const labs = fs.existsSync(labsFile)
  ? JSON.parse(fs.readFileSync(labsFile, "utf8"))
  : [];

if (labs.length === 0 || !process.env.LAB_PRIVATE_KEY) {
  console.log("Run create-lab.js first and add LAB_PRIVATE_KEY to .env.");
  process.exit(1);
}

const lab = labs[0];
const labKey = PrivateKey.fromStringECDSA(process.env.LAB_PRIVATE_KEY);

// The private key in .env must match the public key in labs.json
if (labKey.publicKey.toStringRaw() !== lab.publicKey) {
  console.log("LAB_PRIVATE_KEY does not match the lab in labs.json.");
  process.exit(1);
}

const certificate = {
  certificateId: "CERT-" + Date.now(),
  labId: lab.labId,
  offerId: offer.id,
  analysisDate: new Date().toISOString().slice(0, 10),
  ...measurements
};

// The laboratory signs the certificate with its private key
const signature = Buffer.from(
  labKey.sign(Buffer.from(certificateMessage(certificate), "utf8"))
).toString("hex");

(async () => {
  const proof = await recordOnHedera("certificate", {
    ...certificate,
    signature
  });

  const certificates = fs.existsSync(certificatesFile)
    ? JSON.parse(fs.readFileSync(certificatesFile, "utf8"))
    : [];

  certificates.push({ ...certificate, signature, hedera: proof });

  fs.writeFileSync(
    certificatesFile,
    JSON.stringify(certificates, null, 4),
    "utf8"
  );

  console.log("Certificate " + certificate.certificateId + " recorded on Hedera.");
  console.log("Message number: " + proof.sequenceNumber);
  console.log("Transaction ID: " + proof.transactionId);

  client.close();
  process.exit(0);
})().catch(error => {
  console.error("Hedera error:", error.message);
  process.exit(1);
});
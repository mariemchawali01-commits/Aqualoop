require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { verifyCertificate } = require("./lab");

const offersFile = path.join(__dirname, "data", "offers.json");
const offers = JSON.parse(fs.readFileSync(offersFile, "utf8"));

const offerId = process.argv[2];

if (!offerId) {
  console.log("Usage: node backend/verify-certificate.js OFFER_ID");
  process.exit(0);
}

const offer = offers.find(item => item.id === offerId);

if (!offer) {
  console.log("Offer not found.");
  process.exit(1);
}

(async () => {
  const certificate = await verifyCertificate(offer);

  if (certificate) {
    console.log("VALID certificate");
    console.log("Laboratory: " + certificate.labName);
    console.log("Analysis date: " + certificate.analysisDate);
    console.log(
      "pH " + certificate.ph +
      " | TDS " + certificate.tds +
      " | Conductivity " + certificate.conductivity +
      " | BOD5 " + certificate.bod5 +
      " | COD " + certificate.cod +
      " | TSS " + certificate.tss
    );
  } else {
    console.log("NO VALID CERTIFICATE for this offer.");
  }

  process.exit(0);
})();
const fs = require("fs");
const path = require("path");
const { PublicKey } = require("@hashgraph/sdk");

const dataFolder = path.join(__dirname, "data");
const labsFile = path.join(dataFolder, "labs.json");
const certificatesFile = path.join(dataFolder, "certificates.json");

// Text signed by the laboratory (same field order everywhere)
function certificateMessage(certificate) {
  return [
    certificate.certificateId,
    certificate.labId,
    certificate.offerId,
    certificate.analysisDate,
    certificate.ph,
    certificate.tds,
    certificate.conductivity,
    certificate.bod5,
    certificate.cod,
    certificate.tss
  ].join("|");
}

function readJson(file) {
  return fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : [];
}

// Returns the verified certificate of an offer, or null if it is not valid
async function verifyCertificate(offer) {
  try {
    const stored = readJson(certificatesFile)
      .filter(certificate => certificate.offerId === offer.id)
      .pop();

    if (!stored || !stored.hedera) return null;

    // The laboratory must be in the list of accredited laboratories
    const lab = readJson(labsFile).find(item => item.labId === stored.labId);

    if (!lab) return null;

    // Read the certificate from Hedera (Mirror Node)
    const url =
      "https://testnet.mirrornode.hedera.com/api/v1/topics/" +
      process.env.HEDERA_TOPIC_ID +
      "/messages/" +
      stored.hedera.sequenceNumber;

    const response = await fetch(url);

    if (!response.ok) return null;

    const data = await response.json();

    const onChain = JSON.parse(
      Buffer.from(data.message, "base64").toString("utf8")
    );

    if (onChain.type !== "certificate") return null;
    if (onChain.offerId !== offer.id) return null;
    if (onChain.labId !== lab.labId) return null;

    // The local copy must be identical to what is recorded on Hedera
    if (certificateMessage(stored) !== certificateMessage(onChain)) {
      return null;
    }

    // The signature must come from the laboratory private key
    const signatureIsValid = PublicKey.fromStringECDSA(lab.publicKey).verify(
      Buffer.from(certificateMessage(onChain), "utf8"),
      Buffer.from(onChain.signature, "hex")
    );

    if (!signatureIsValid) return null;

    return {
      certificateId: onChain.certificateId,
      labId: lab.labId,
      labName: lab.name,
      analysisDate: onChain.analysisDate,
      ph: onChain.ph,
      tds: onChain.tds,
      conductivity: onChain.conductivity,
      bod5: onChain.bod5,
      cod: onChain.cod,
      tss: onChain.tss,
      hedera: stored.hedera
    };
  } catch (error) {
    return null;
  }
}

module.exports = { certificateMessage, verifyCertificate };
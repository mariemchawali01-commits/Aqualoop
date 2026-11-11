const { recordOnHedera } = require("./hedera");

(async () => {
  const proof = await recordOnHedera("test", {
    company: "EauPure Tunisie",
    role: "supplier",
    pricePerM3: 1.2,
  });
  console.log("Enregistré sur Hedera:", proof);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
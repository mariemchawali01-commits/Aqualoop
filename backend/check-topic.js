require("dotenv").config();
const acc = process.env.HEDERA_ACCOUNT_ID;
const base = "https://testnet.mirrornode.hedera.com/api/v1";

(async () => {
  const t = await fetch(`${base}/topics/${process.env.HEDERA_TOPIC_ID}`);
  console.log("Topic de .env:", JSON.stringify(await t.json()));

  const url = `${base}/transactions?account.id=${acc}&transactiontype=CONSENSUSCREATETOPIC&order=desc&limit=5`;
  const r = await (await fetch(url)).json();
  console.log("Topics créés par ton compte:");
  for (const x of r.transactions || []) {
    console.log(" -", x.entity_id, x.result, x.consensus_timestamp);
  }
})().catch(console.error);
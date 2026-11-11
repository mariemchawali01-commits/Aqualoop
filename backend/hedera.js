require("dotenv").config();
const { Client, PrivateKey, TopicMessageSubmitTransaction } = require("@hashgraph/sdk");

const client = Client.forTestnet();
client.setMaxAttempts(10);
client.setRequestTimeout(60000);

client.setOperator(
  process.env.HEDERA_ACCOUNT_ID,
  PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY)
);

async function recordOnHedera(type, data) {
  const tx = await new TopicMessageSubmitTransaction()
    .setTopicId(process.env.HEDERA_TOPIC_ID)
    .setMessage(JSON.stringify({ type, ...data, at: new Date().toISOString() }))
    .execute(client);
  const receipt = await tx.getReceipt(client);
  return {
    transactionId: tx.transactionId.toString(),
    sequenceNumber: receipt.topicSequenceNumber.toString(),
  };
}

async function isVerifiedOnHedera(offer) {
  try {
    if (!offer.hedera) return false;

    const url =
      "https://testnet.mirrornode.hedera.com/api/v1/topics/" +
      process.env.HEDERA_TOPIC_ID +
      "/messages/" +
      offer.hedera.sequenceNumber;

    const response = await fetch(url);
    if (!response.ok) return false;

    const data = await response.json();
    const onChain = JSON.parse(
      Buffer.from(data.message, "base64").toString("utf8")
    );

    return (
      onChain.type === "offer" &&
      onChain.id === offer.id &&
      onChain.pricePerM3 === offer.pricePerM3 &&
      onChain.availableQuantity === offer.availableQuantity &&
      onChain.transportationCost === offer.transportationCost &&
      onChain.ph === offer.ph &&
      onChain.tds === offer.tds &&
      onChain.conductivity === offer.conductivity
    );
  } catch (error) {
    return false;
  }
}

module.exports = { client, recordOnHedera, isVerifiedOnHedera };
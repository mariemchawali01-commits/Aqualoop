const { client } = require("./hedera");
const { TopicCreateTransaction } = require("@hashgraph/sdk");

(async () => {
  const tx = await new TopicCreateTransaction()
    .setTopicMemo("Aqualoop")
    .execute(client);
  const receipt = await tx.getReceipt(client);
  console.log("HEDERA_TOPIC_ID=" + receipt.topicId.toString());
  client.close();
})().catch(console.error);

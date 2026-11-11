const { Client, AccountBalanceQuery } = require("@hashgraph/sdk");
require("dotenv").config();

const client = Client.forNetwork({ "34.94.106.61:50211": "0.0.3" });
client.setMaxAttempts(5);
client.setRequestTimeout(30000);

(async () => {
  const b = await new AccountBalanceQuery()
    .setAccountId(process.env.HEDERA_ACCOUNT_ID)
    .execute(client);
  console.log("Balance:", b.hbars.toString());
  client.close();
})().catch(console.error);
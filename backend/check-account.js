require("dotenv").config();
const id = process.env.HEDERA_ACCOUNT_ID;

fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${id}`)
  .then((r) => r.json())
  .then((d) => {
    if (d.balance) {
      console.log("Compte trouvé:", d.account);
      console.log("Balance:", d.balance.balance / 1e8, "HBAR");
    } else {
      console.log("Réponse:", d);
    }
  })
  .catch(console.error);
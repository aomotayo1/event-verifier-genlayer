# ⚡ GenLayer Event Verifier

AI-powered claim verification using GenLayer Intelligent Contracts. Submit any claim and have it verified through decentralized validator consensus on-chain.

## Quick Start

### 1. Deploy the Contract
1. Go to **[GenLayer Studio](https://studio.genlayer.com)**
2. Create a new contract and paste the code from `event_verifier.py`
3. Deploy the contract
4. **Copy the Contract Address**

### 2. Run the Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Configure & Use
1. Open **http://127.0.0.1:3000**
2. Click the **network badge** (top-right) to open settings
3. Paste your contract address
4. Enter a claim and click **Verify Claim**

---

## How It Works

1. Your claim is submitted to the GenLayer smart contract via `writeContract`
2. The contract uses an LLM to analyze the claim
3. GenLayer validators reach consensus on the result
4. The app waits for the transaction receipt via `waitForTransactionReceipt`
5. The verdict (**TRUE** / **FALSE** / **UNCERTAIN**) is displayed

## Contract Functions

| Function | Type | Description |
|---|---|---|
| `verify_claim(claim)` | write | AI-verifies a claim through consensus |
| `check_claim(claim)` | view | Re-verifies a claim |

## Project Structure

```
├── event_verifier.py      # Main GenLayer smart contract
├── simple_verifier.py     # Basic contract (for testing)
├── hello_world.py         # Minimal test contract
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # React app with verifier logic
│   │   ├── index.css      # Crypto-themed dark UI styles
│   │   └── main.jsx       # Entry point
│   ├── index.html         # HTML with fonts & SEO
│   ├── vite.config.js     # Vite config (port 3000)
│   └── package.json       # Dependencies
└── README.md
```

## Troubleshooting

| Issue | Fix |
|---|---|
| Can't connect | Ensure GenLayer Studio is running; check RPC URL in settings |
| Contract not responding | Deploy a fresh contract and update the address in settings |
| Verdict always uncertain | The contract may still be processing; wait and retry |

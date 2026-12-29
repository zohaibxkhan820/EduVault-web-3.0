# EduVault 3.0

**A decentralized student data vault for issuing and verifying academic credentials.**

![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity)
![Hardhat](https://img.shields.io/badge/Hardhat-2.26-f7df1e)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react)
![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite)
![Network](https://img.shields.io/badge/Network-Sepolia-6f7cba?logo=ethereum)

Verifying a degree in Pakistan usually means manual attestation by universities and the Higher Education Commission (HEC), which can take weeks and leaves room for forged documents. EduVault 3.0 replaces that correspondence with a check anyone can run:

- **HEC** owns the smart contract and decides which universities may issue credentials.
- **Universities** upload certificates to IPFS, encrypt the reference for the student, sign it and record it on Ethereum.
- **Students** decrypt their own credentials and choose who sees them.
- **Verifiers** confirm the university's signature and whitelist status directly on-chain.

EduVault is a final-year BSIT project from Quaid-i-Azam University, Islamabad. It is a prototype running on the Sepolia test network; see [Known limitations](#known-limitations) before using it for anything real.

## Contents

- [How it works](#how-it-works)
- [Features by role](#features-by-role)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Deploying your own contract](#deploying-your-own-contract)
- [Using the app](#using-the-app)
- [Smart contract reference](#smart-contract-reference)
- [Backend API](#backend-api)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Team](#team)

## How it works

```mermaid
sequenceDiagram
    actor H as HEC
    actor U as University
    actor S as Student
    actor V as Verifier
    participant I as IPFS (Pinata)
    participant C as EduVault contract

    H->>C: addUniversity(wallet, name, contact)
    S->>U: Wallet address + encryption public key
    U->>I: Upload certificate file and metadata JSON
    I-->>U: CID
    U->>U: Sign CID, encrypt package for student
    U->>C: storeEncryptedCID(student, ciphertext, EIP-712 signature)
    S->>C: Load credentials
    S->>S: Decrypt package in the browser
    V->>S: Request credential
    S-->>V: Decrypted package
    V->>C: verifyAndGetCIDAt(student, certId)
    V->>V: Check university signature on the CID
    V->>I: Open certificate
```

Three things protect each credential:

| Layer | What it does |
|---|---|
| **Encryption** | The package holding the CID is encrypted to the student's Curve25519 key (`x25519-xsalsa20-poly1305`, via TweetNaCl). Only the ciphertext goes on-chain. |
| **On-chain signature** | The university signs `Credential(address student, string encryptedCID)` using EIP-712. The contract rejects the transaction unless the signer is the whitelisted sender. |
| **Signature on the CID** | The university also signs `EDUVAULT:CID:<cid>` inside the encrypted package, so a verifier can confirm that the CID a student shares is the one the university issued. |

A credential counts as valid only while its signature matches **and** its issuer is still whitelisted. If HEC removes a university, that university's credentials stop verifying.

## Features by role

| Role | Portal | What they can do |
|---|---|---|
| HEC | `/hec` | Add, update, remove and look up universities; browse issued credentials; deploy a contract or switch the active one |
| University | `/university_portal` | Upload certificates to IPFS, issue encrypted credentials, view local and on-chain history |
| Student | `/student` | Generate an encryption key, load and decrypt credentials, respond to verifier requests |
| Verifier | `/verifier` | Look up a student's credentials, verify them on-chain, validate a shared package, open the certificate |

A student can hold any number of credentials (BS, MS, PhD and so on). The issuer's name is saved with each one at issuance, so a later rename does not alter old records.

## Tech stack

| Area | Tools |
|---|---|
| Smart contract | Solidity 0.8.24, Hardhat, OpenZeppelin Contracts 5 (ECDSA) |
| Frontend | React 18, Vite 7, Tailwind CSS 3, React Router 7 |
| Blockchain access | ethers.js 5, MetaMask |
| Cryptography | TweetNaCl, EIP-712 typed signatures |
| Storage | IPFS through the Pinata API |
| Accounts backend | Node.js, Express 5, MongoDB (Mongoose), JWT, bcrypt |

## Project structure

```text
EduVault-web-3.0/
├── src/                        React frontend
│   ├── pages/                  Portals, sign-in/sign-up, IPFS file viewer
│   ├── crypto/eduvaultCrypto.js   Student keypair, encryption, decryption
│   ├── web3/contract.js        Provider, signer and contract instance
│   ├── signCredential.js       EIP-712 signing
│   ├── storeCredential.js      Whitelist check and on-chain storage
│   ├── config.js               Contract address used for signing
│   └── abi/EduVault.json       Contract ABI and bytecode
├── eduvault-contract/          Hardhat project
│   ├── contracts/EduVault.sol
│   └── scripts/                deploy.js, whoami.js
└── eduvault-backend/           Express API for sign-up and sign-in
    ├── controllers/  models/  routes/
    └── server.js
```

## Getting started

### Prerequisites

- Node.js 20.19+ or 22.12+
- MongoDB running locally, or a connection string
- The [MetaMask](https://metamask.io) browser extension, set to **Sepolia**, with some test ETH
- A [Pinata](https://pinata.cloud) account and API token (JWT)

### 1. Clone

```bash
git clone -c core.longpaths=true https://github.com/zohaibxkhan820/EduVault-web-3.0.git
cd EduVault-web-3.0
```

The `core.longpaths` option avoids "Filename too long" checkout errors on Windows. It is harmless elsewhere.

### 2. Start the backend

Set these values in `eduvault-backend/.env`, using a new random secret of your own:

```ini
MONGO_URI=mongodb://127.0.0.1:27017/eduvault
JWT_SECRET=replace-with-a-long-random-string
PORT=5000
```

```bash
cd eduvault-backend
npm install
npm run dev
```

Keep port 5000: the frontend calls `http://localhost:5000` directly.

### 3. Start the frontend

Create a `.env` file in the project root:

```ini
VITE_PINATA_JWT=your-pinata-jwt
```

Then, in a second terminal at the project root:

```bash
npm install
npm run dev
```

Open the URL Vite prints, normally `http://localhost:5173`, and approve the MetaMask connection.

## Deploying your own contract

The app points by default to this Sepolia deployment:

[`0x66936418191816e0fB420E9A75541a241526AFA8`](https://sepolia.etherscan.io/address/0x66936418191816e0fB420E9A75541a241526AFA8)

Only the wallet that deployed a contract can act as HEC on it, so to try the full workflow you need your own deployment.

1. Create `eduvault-contract/.env`. Use a test wallet only, and never commit this file.

   ```ini
   SEPOLIA_RPC=https://your-sepolia-rpc-url
   PRIVATE_KEY=your-test-wallet-private-key
   ETHERSCAN_KEY=optional-for-source-verification
   ```

2. Compile, check the deployer's balance, and deploy:

   ```bash
   cd eduvault-contract
   npm install
   npx hardhat compile
   npx hardhat run scripts/whoami.js --network sepolia
   npx hardhat run scripts/deploy.js --network sepolia
   ```

3. Put the new address in **both** places:
   - `contractAddress` in `src/config.js`
   - `DEFAULT_ADDR` in `src/web3/contract.js`

4. Replace `src/abi/EduVault.json` with `eduvault-contract/artifacts/contracts/EduVault.sol/EduVault.json`.

> [!IMPORTANT]
> The HEC portal can also deploy or switch contracts, but it saves the address only in that browser. Signing still uses `src/config.js`, so issuing fails with `EIP712 DOMAIN mismatch` until the two match. A saved address also overrides `DEFAULT_ADDR`; clear `EDUVAULT_ACTIVE_ADDRESS` from local storage to go back to the default.

## Using the app

Use a separate MetaMask account for HEC, the university and the student. On the sign-up form, verifiers choose the **Employer** role.

1. **HEC** connects the wallet that deployed the contract and adds the university's wallet address, name and contact.
2. **Student** generates an encryption public key and sends it to the university with their wallet address.
3. **University** uploads the certificate, enters the student's encryption key and issues the credential. MetaMask asks for two signatures and one transaction.
4. **Student** loads their credentials, decrypts one and shares the decrypted package.
5. **Verifier** enters the student's address, selects the credential, verifies it on-chain, then pastes the package to validate it and open the certificate.

> [!WARNING]
> The student's decryption key exists only in the browser that created it. Clearing site data or changing device makes credentials encrypted to that key unreadable.

## Smart contract reference

Source: [`eduvault-contract/contracts/EduVault.sol`](eduvault-contract/contracts/EduVault.sol)

| Function | Caller | Purpose |
|---|---|---|
| `addUniversity` | HEC | Whitelist a university |
| `updateUniversity` | HEC | Change a university's name or contact |
| `removeUniversity` | HEC | Remove a university from the whitelist |
| `removeStudentCredential` | HEC | Delete one credential |
| `storeEncryptedCID` | Whitelisted university | Store a signed, encrypted credential |
| `getCredentialCount` | Anyone | Count a student's credentials |
| `verifyAndGetCIDAt` | Anyone | Return a credential with its validity and issuer details |
| `verifySignature` | Anyone | Check a credential's signature only |
| `isWhitelisted` | Anyone | Check a university's status |

Events: `CredentialStored`, `UniversityAdded`, `UniversityUpdated`, `UniversityRemoved`.

`removeStudentCredential` moves the student's last credential into the freed slot, so that credential's `certId` changes.

## Backend API

Base URL: `http://localhost:5000/api/auth`

| Method | Path | Body | Returns |
|---|---|---|---|
| `POST` | `/signup` | `name`, `email`, `password`, `role` | `201` with a confirmation message |
| `POST` | `/signin` | `email`, `password` | A JWT valid for one day, and the user's details |

Roles used by the frontend are `student`, `hec`, `university` and `employer`. The backend handles accounts only; credentials never pass through it.

## Known limitations

- **Certificates on IPFS are not encrypted.** Only the CID is. Anyone who obtains the CID can read the certificate and its metadata.
- **The Pinata token is exposed to the browser.** Uploads happen client-side, so do not host the app publicly with a real token. Move uploads to the backend first.
- **Portals are not access-controlled.** Users pick their own role at sign-up, and the frontend routes are unguarded. The contract still enforces who can whitelist and issue.
- **Verifier requests are local.** They travel through browser storage, so they work only within one browser. Across devices, the student sends the package by another channel.
- **There is no revocation screen.** `removeStudentCredential` exists in the contract but has no button in the app.
- **The bundled ABI is older than the contract source.** It lacks `updateUniversity`, `getUniversityInfoOf` and `getCredentialWithIssuerName`. Step 4 of the deployment guide fixes this.
- **There are no EduVault contract tests yet.** `test/Lock.js` and `ignition/modules/Lock.js` are leftovers from the Hardhat template, and `npx hardhat test` fails because they need a `Lock` contract that is not in the project.
- **Lost keys cannot be recovered,** and integration with existing university databases is out of scope.

## Roadmap

- Encrypt certificate files before uploading them to IPFS
- Move Pinata uploads to the backend and enforce roles there
- Add automated tests for `EduVault.sol`
- Add credential revocation to the interface
- Support international universities and cross-border verification
- Explore analytics and machine-learning-based fraud detection

## Team

| | |
|---|---|
| **Developers** | Muhammad Zohaib, Samir Saeed |
| **Supervisor** | Dr. Madiha Haider Syed |
| **Co-supervisor** | Ms. Robina Rashid |

Institute of Information Technology, Quaid-i-Azam University, Islamabad. BS Information Technology, 2021–2025.

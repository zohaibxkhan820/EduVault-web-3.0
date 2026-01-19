// src/ipfsUpload.js
import axios from "axios";

const PIN_FILE_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS";
const PIN_JSON_URL = "https://api.pinata.cloud/pinning/pinJSONToIPFS";

/**
 * Upload a file (image/pdf/etc.) + metadata JSON to Pinata
 * Returns { imageCID, metaCID }
 */
export const handleUploadToIPFS = async (file, meta = {}) => {
  try {
    if (!file) throw new Error("Please select a file first.");
    const token = import.meta.env.VITE_PINATA_JWT;
    if (!token) throw new Error("Missing VITE_PINATA_JWT in .env");

    // 1) Upload the file/image
    const imageForm = new FormData();
    imageForm.append("file", file);
    imageForm.append(
      "pinataMetadata",
      JSON.stringify({ name: meta.filename || file.name || "eduvault_file" })
    );
    imageForm.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));

    const imgRes = await axios.post(PIN_FILE_URL, imageForm, {
      headers: { Authorization: `Bearer ${token}` },
      maxBodyLength: Infinity,
    });

    const imageCID = imgRes.data.IpfsHash;

    // 2) Upload JSON metadata that points to the image
    const metadata = {
      studentName: meta.studentName,
      publicKey: meta.studentAddress,
      degreeDetails: meta.degree,
      issueDate: meta.issueDate,
      certificateImage: `https://gateway.pinata.cloud/ipfs/${imageCID}`,
    };

    const jsonRes = await axios.post(
      PIN_JSON_URL,
      {
        pinataContent: metadata,
        pinataMetadata: { name: "EduVaultMeta.json" },
        pinataOptions: { cidVersion: 1 },
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const metaCID = jsonRes.data.IpfsHash;

    return { imageCID, metaCID };
  } catch (err) {
    console.error("IPFS upload failed:", err?.response?.data || err.message);
    throw err;
  }
};

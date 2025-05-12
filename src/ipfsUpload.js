// src/ipfsUpload.js
export async function uploadToIPFS(file, metadata = {}) {
    const formData = new FormData();
    formData.append("file", file);
  
    const metadataBlob = new Blob([JSON.stringify(metadata)], {
      type: "application/json",
    });
    formData.append("pinataMetadata", metadataBlob);
  
    try {
      const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
        method: "POST",
        headers: {
          Authorization: `Bearer YOUR_PIN`,
        },
        body: formData,
      });
  
      const data = await res.json();
      return data.IpfsHash;
    } catch (err) {
      console.error("Upload failed:", err);
      throw err;
    }
  }
  
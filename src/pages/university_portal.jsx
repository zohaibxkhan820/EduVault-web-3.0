import { useState } from "react";
import IpfsStorage from "./ipfs_storage"; // Make sure the path is correct
import axios from "axios";

export default function UniversityPortal() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [showIpfs, setShowIpfs] = useState(false);
  const [cid, setCid] = useState("");

  const [uploadForm, setUploadForm] = useState({
    studentName: "",
    publicAddress: "",
    degreeDetails: "",
    issueDate: "",
  });

  const [encryptForm, setEncryptForm] = useState({
    studentPublicAddress: "",
    cidFromIPFS: "",
  });

  const handleUploadFormChange = (e) => {
    const { name, value } = e.target;
    setUploadForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEncryptFormChange = (e) => {
    const { name, value } = e.target;
    setEncryptForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const [verificationHistory, setVerificationHistory] = useState([]);

  const handleUploadToIPFS = async () => {
    if (!selectedFile) {
      alert("Please select a certificate image first.");
      return;
    }

    // STEP 1: Upload the certificate image
    const imageForm = new FormData();
    imageForm.append("file", selectedFile);

    let imageCID;
    try {
      const imgRes = await axios.post(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        imageForm,
        {
          headers: {
            pinata_api_key: "c778c657c8f6f8fe743a",
            pinata_secret_api_key:
              "8e67929400052b61337d28a56095e4d65e24d09763c1c06cdd3e1b493e5852c5",
          },
        }
      );
      imageCID = imgRes.data.IpfsHash;
    } catch (err) {
      console.error("❌ Image upload failed:", err);
      alert("Image upload failed.");
      return;
    }

    // STEP 2: Create metadata JSON
    const metadata = {
      studentName: uploadForm.studentName,
      publicKey: uploadForm.publicAddress,
      degreeDetails: uploadForm.degreeDetails,
      issueDate: uploadForm.issueDate,
      certificateImage: `https://gateway.pinata.cloud/ipfs/${imageCID}`,
    };

    const jsonBlob = new Blob([JSON.stringify(metadata)], {
      type: "application/json",
    });

    const jsonForm = new FormData();
    jsonForm.append("file", jsonBlob, "metadata.json");

    // STEP 3: Upload metadata JSON to IPFS
    try {
      const jsonRes = await axios.post(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        jsonForm,
        {
          headers: {
            pinata_api_key: "c778c657c8f6f8fe743a",
            pinata_secret_api_key:
              "8e67929400052b61337d28a56095e4d65e24d09763c1c06cdd3e1b493e5852c5",
          },
        }
      );
      const finalCID = jsonRes.data.IpfsHash;
      const fileUrl = `https://gateway.pinata.cloud/ipfs/${finalCID}`;
      console.log("✅ JSON Uploaded:", fileUrl);
      setCid(finalCID);
      setShowIpfs(true);
      setVerificationHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          name: uploadForm.studentName,
          status: "Pending", // You can change to 'Verified' if needed
          cid: finalCID,
          issuedOn: uploadForm.issueDate,
        },
      ]);
    } catch (err) {
      console.error("❌ JSON upload failed:", err);
      alert("JSON upload failed.");
    }
  };

  return (
    <div
      className="min-h-screen flex relative"
      style={{ backgroundColor: "#1a2c5b" }}
    >
      <div className="w-64 bg-gray-900 p-4 text-white">
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">EduVault Portal</h2>
          <nav className="space-y-2">
            <a href="#" className="block py-2 px-4 bg-blue-700 rounded">
              Dashboard
            </a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">
              Upload Credentials
            </a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">
              Encrypt & Sign
            </a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">
              History & Verification
            </a>
          </nav>
        </div>
        <div className="mt-auto pt-8">
          <div className="flex items-center">
            <div className="mr-3">
              <svg
                className="w-8 h-8 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div>
              <p className="font-medium">User profile</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">EDUVAULT 3.0</h1>
          <p className="text-sm text-gray-300">
            Decentralized Student Data Wallet
          </p>
        </div>
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">
            Welcome to University Portal
          </h2>
          <h3 className="text-xl font-bold text-white mb-6">Dashboard</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-800 p-4 rounded">
              <h4 className="text-gray-300 mb-2">Uploaded Credentials</h4>
              <p className="text-2xl text-white font-bold">150</p>
            </div>
            <div className="bg-gray-800 p-4 rounded">
              <h4 className="text-gray-300 mb-2">Total Certificates Issued</h4>
              <p className="text-2xl text-white font-bold">100</p>
            </div>
            <div className="bg-gray-800 p-4 rounded">
              <h4 className="text-gray-300 mb-2">Pending Verifications</h4>
              <p className="text-2xl text-white font-bold">20</p>
            </div>
          </div>

          <button className="bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded">
            Quick Access
          </button>
        </div>

        {/* Upload Credentials Section */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">
            Upload Credentials
          </h2>
          <div className="bg-gray-800 p-6 rounded grid grid-cols-1 gap-4">
            <label className="block text-white">
              Student Name
              <input
                type="text"
                name="studentName"
                value={uploadForm.studentName}
                onChange={handleUploadFormChange}
                className="w-full p-2 rounded bg-gray-700 text-white mt-1"
              />
            </label>
            <label className="block text-white">
              Public Address
              <input
                type="text"
                name="publicAddress"
                value={uploadForm.publicAddress}
                onChange={handleUploadFormChange}
                className="w-full p-2 rounded bg-gray-700 text-white mt-1"
              />
            </label>
            <label className="block text-white">
              Degree Details
              <input
                type="text"
                name="degreeDetails"
                value={uploadForm.degreeDetails}
                onChange={handleUploadFormChange}
                className="w-full p-2 rounded bg-gray-700 text-white mt-1"
              />
            </label>
            <label className="block text-white">
              Issue Date
              <input
                type="date"
                name="issueDate"
                value={uploadForm.issueDate}
                onChange={handleUploadFormChange}
                className="w-full p-2 rounded bg-gray-700 text-white mt-1"
              />
            </label>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-white mr-2">File Chosen:</span>
                <span className="text-gray-300">
                  {selectedFile ? selectedFile.name : "No file chosen"}
                </span>
              </div>
              <div className="flex space-x-2">
                <input
                  type="file"
                  id="credential-file"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="credential-file"
                  className="bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded cursor-pointer"
                >
                  Choose File
                </label>
                <button
                  className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded"
                  onClick={handleUploadToIPFS}
                >
                  Upload Data to IPFS
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Encrypt & Sign */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">
            Encrypt & Sign Credentials
          </h2>
          <div className="bg-gray-800 p-6 rounded grid grid-cols-1 gap-4">
            <label className="block text-white">
              Student Public Address
              <input
                type="text"
                name="studentPublicAddress"
                value={encryptForm.studentPublicAddress}
                onChange={handleEncryptFormChange}
                className="w-full p-2 rounded bg-gray-700 text-white mt-1"
              />
            </label>
            <label className="block text-white">
              CID from IPFS
              <input
                type="text"
                name="cidFromIPFS"
                value={encryptForm.cidFromIPFS}
                onChange={handleEncryptFormChange}
                className="w-full p-2 rounded bg-gray-700 text-white mt-1"
              />
            </label>
            <button className="bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded">
              Store on Blockchain
            </button>
          </div>
        </div>

        {/* Verification History */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">
            History & Verification
          </h2>
          <input
            type="text"
            placeholder="Search student records..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full p-2 mb-4 rounded bg-gray-700 text-white"
          />
          <div className="bg-gray-800 rounded overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-700 text-white">
                  <th className="py-2 px-4 text-left">Student Name</th>
                  <th className="py-2 px-4 text-left">Status</th>
                  <th className="py-2 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {verificationHistory
                  .filter((record) =>
                    record.name.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map((record) => (
                    <tr
                      key={record.id}
                      className="border-t border-gray-700 text-white"
                    >
                      <td className="py-2 px-4">{record.name}</td>
                      <td className="py-2 px-4">{record.status}</td>
                      <td className="py-2 px-4 text-center">
                        <div className="flex justify-center space-x-2">
                          <button
                            className="bg-cyan-500 hover:bg-cyan-600 py-1 px-3 rounded text-sm"
                            onClick={() => alert(`CID: ${record.cid}`)}
                          >
                            Resend
                          </button>
                          <button
                            className="bg-red-500 hover:bg-red-600 py-1 px-3 rounded text-sm"
                            onClick={() =>
                              setVerificationHistory((prev) =>
                                prev.filter((r) => r.id !== record.id)
                              )
                            }
                          >
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* IPFS Overlay Modal */}
      {showIpfs && (
        <IpfsStorage show={true} cid={cid} onClose={() => setShowIpfs(false)} />
      )}
    </div>
  );
}

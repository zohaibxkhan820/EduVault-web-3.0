// src/pages/view_file.jsx

//----------------------------Function short def-----------------------------
// normalizeToGatewayURL(input)
// - Accepts: raw CID, "CID/path", "ipfs://CID[/path]" or full http(s) URL
// - Returns a usable https gateway URL (Pinata in this example).
//----------------------------------------------------------------------------
function normalizeToGatewayURL(input) {
  if (!input) return "";
  if (/^https?:\/\//i.test(input)) return input; // already a URL
  if (input.startsWith("ipfs://")) {
    const path = input.replace(/^ipfs:\/\//, "");
    return `https://gateway.pinata.cloud/ipfs/${path}`;
  }
  // raw CID or CID/path
  return `https://gateway.pinata.cloud/ipfs/${input}`;
}

import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

export default function ViewFile() {
  const location = useLocation();
  const navigate = useNavigate();

  //----------------------------Function short def-----------------------------
  // initialCid (memo)
  // - Prefer CID sent via router state, else check query string ?cid=...
  //----------------------------------------------------------------------------
  const initialCid = useMemo(() => {
    const fromState = location.state?.cid;
    if (fromState) return fromState;
    const q = new URLSearchParams(location.search).get("cid");
    return q || "";
  }, [location]);

  // UI state
  const [cid, setCid] = useState(initialCid);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Content state
  const [contentType, setContentType] = useState(""); // server-declared mime
  const [jsonData, setJsonData] = useState(null);     // parsed JSON (if any)
  const [objectURL, setObjectURL] = useState("");     // blob URL for img/pdf/other

  //----------------------------Function short def-----------------------------
  // fetchData(explicitCid?)
  // - Fetches content from IPFS via gateway.
  // - Auto-detects content-type and populates jsonData or objectURL.
  //----------------------------------------------------------------------------
  async function fetchData(explicitCid) {
    const useCid = (explicitCid ?? cid ?? "").trim();
    if (!useCid) {
      setError("Please provide a CID.");
      setStatus("");
      setJsonData(null);
      setObjectURL("");
      return;
    }

    setLoading(true);
    setError("");
    setStatus("Fetching from IPFS…");
    setJsonData(null);
    // Revoke previous object URL if any
    if (objectURL) {
      URL.revokeObjectURL(objectURL);
      setObjectURL("");
    }

    try {
      const url = normalizeToGatewayURL(useCid);
      // Use arraybuffer so we can render images/pdfs too
      const res = await axios.get(url, { responseType: "arraybuffer", timeout: 20000 });

      const ct = (res.headers["content-type"] || "").toLowerCase();
      setContentType(ct);

      if (ct.includes("application/json")) {
        // Decode and parse JSON
        const text = new TextDecoder("utf-8").decode(res.data);
        const parsed = JSON.parse(text);
        setJsonData(parsed);
        setStatus("✅ JSON loaded.");
      } else {
        // Create a blob URL for images/pdfs/other
        const blob = new Blob([res.data], { type: ct || "application/octet-stream" });
        const url = URL.createObjectURL(blob);
        setObjectURL(url);
        setStatus("✅ File loaded.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch data. Check the CID or try again.");
      setStatus("❌ Load failed.");
    } finally {
      setLoading(false);
    }
  }

  //----------------------------Effect short def------------------------------
  // Auto-fetch when we arrive here with a CID (state or ?cid=...)
  //----------------------------------------------------------------------------
  useEffect(() => {
    if (initialCid) fetchData(initialCid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCid]);

  //----------------------------Derived short def-----------------------------
  // imgSrc
  // - If JSON contains an image pointer (e.g., certificateImage),
  //   normalize it to a gateway URL so we can show it on the right.
  //----------------------------------------------------------------------------
  const imgSrc = useMemo(() => {
    if (!jsonData?.certificateImage) return "";
    return normalizeToGatewayURL(jsonData.certificateImage);
  }, [jsonData]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <h1 className="text-2xl font-bold mb-4">View Credential File</h1>

      {/* CID Input */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <input
          type="text"
          placeholder="Enter CID or ipfs://CID[/path] or https://..."
          value={cid}
          onChange={(e) => setCid(e.target.value)}
          className="flex-1 bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
        />
        <button
          onClick={() => fetchData()}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-60"
          disabled={loading}
        >
          {loading ? "Loading..." : "View File"}
        </button>
        <button
          onClick={() => navigate(-1)}
          className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded"
        >
          Back
        </button>
      </div>

      {/* Status */}
      {(status || error) && (
        <div className="mb-4 text-sm">
          {status && (
            <div className="mb-2 bg-gray-800 border border-gray-700 rounded p-3">
              {status}
              {contentType && (
                <span className="ml-2 text-gray-400">({contentType})</span>
              )}
            </div>
          )}
          {error && <div className="text-red-400">{error}</div>}
        </div>
      )}

      {/* RENDER: JSON schema (student/meta) */}
      {jsonData && (
        <div className="bg-gray-800 p-6 rounded shadow-lg flex flex-col md:flex-row gap-6 max-w-7xl mx-auto">
          {/* Left Panel - Meta / Student Info (best-effort field names) */}
          <div className="bg-gray-900 p-6 rounded w-full md:w-1/2 border border-gray-700">
            <h2 className="text-xl font-bold mb-4">
              {jsonData.title || "Credential Details"}
            </h2>

            {/* Student name */}
            {(jsonData.studentName || jsonData.name) && (
              <div className="mb-4">
                <h3 className="font-bold text-lg">Name:</h3>
                <p className="break-words">
                  {jsonData.studentName || jsonData.name}
                </p>
              </div>
            )}

            {/* Public key */}
            {jsonData.publicKey && (
              <div className="mb-4">
                <h3 className="font-bold text-lg">Public Key:</h3>
                <p className="break-words">{jsonData.publicKey}</p>
              </div>
            )}

            {/* Degree details */}
            {jsonData.degreeDetails && (
              <div className="mb-4">
                <h3 className="font-bold text-lg">Degree Details:</h3>
                <p className="break-words">{jsonData.degreeDetails}</p>
              </div>
            )}

            {/* Issue Date */}
            {jsonData.issueDate && (
              <div className="mb-4">
                <h3 className="font-bold text-lg">Issue Date:</h3>
                <p>{jsonData.issueDate}</p>
              </div>
            )}

            {/* Dump any extra JSON (collapsible could be added later) */}
            <div className="mt-6">
              <h3 className="font-bold text-lg mb-2">Raw JSON</h3>
              <pre className="text-xs bg-gray-950 p-3 rounded overflow-auto border border-gray-800">
                {JSON.stringify(jsonData, null, 2)}
              </pre>
            </div>
          </div>

          {/* Right Panel - Certificate Image if pointed by JSON */}
          <div className="bg-gray-900 p-4 rounded border border-gray-700 w-full md:w-1/2 flex items-center justify-center">
            {imgSrc ? (
              <img
                src={imgSrc}
                alt="Certificate"
                className="max-h-[500px] object-contain border border-gray-700 rounded"
              />
            ) : (
              <p className="text-gray-400 text-center">
                {jsonData.certificateImage
                  ? "Image failed to load."
                  : "No image found in JSON (certificateImage)."}
              </p>
            )}
          </div>
        </div>
      )}

      {/* RENDER: Non-JSON files */}
      {!jsonData && objectURL && (
        <div className="bg-gray-800 p-4 rounded max-w-6xl mx-auto">
          {contentType.startsWith("image/") && (
            <img
              src={objectURL}
              alt="Credential"
              className="max-w-full border border-gray-600 rounded"
            />
          )}

          {contentType === "application/pdf" && (
            <iframe
              src={objectURL}
              title="PDF Viewer"
              className="w-full h-[80vh] border border-gray-600 rounded"
            />
          )}

          {!contentType.startsWith("image/") &&
            contentType !== "application/pdf" && (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-300 mb-1">
                    Unsupported preview type.
                  </div>
                  <div className="text-xs text-gray-400">{contentType || "application/octet-stream"}</div>
                </div>
                <a
                  href={objectURL}
                  download={`credential.${(contentType.split("/")[1] || "bin").split(";")[0]}`}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
                >
                  Download file
                </a>
              </div>
            )}
        </div>
      )}
    </div>
  );
}

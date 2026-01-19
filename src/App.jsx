import { useState, useEffect } from 'react';
import "./index.css";
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Homepage from './pages/Homepage';
import Signin from './pages/signin';
import Signup from './pages/signup';
import UniversityIssue from "./pages/UniversityIssue";
import Student from './pages/student';
import Hec from './pages/hec';
import Verifier from './pages/verifier';
import IpfsStorage from './pages/ipfs_storage';
import ViewFile from './pages/view_file';
import Whitelist from './pages/whitelist';
import UniversityPortal from './pages/university_portal';

import { storeCredential } from "./storeCredential";

// ✅ Credential Storage Page
function StoreCredential() {
  const [studentAddress, setStudentAddress] = useState("");
  const [encryptedCID, setEncryptedCID] = useState("");

  const handleSubmit = async () => {
    try {
      await storeCredential(studentAddress, encryptedCID);
      alert("✅ Credential stored successfully");
    } catch (err) {
      alert("❌ Error: " + err.message);
    }
  };

  return (
    <div>
      <h2>Store Credential</h2>
      <input
        placeholder="Student Address"
        value={studentAddress}
        onChange={(e) => setStudentAddress(e.target.value)}
      />
      <input
        placeholder="Encrypted CID"
        value={encryptedCID}
        onChange={(e) => setEncryptedCID(e.target.value)}
      />
      <button onClick={handleSubmit}>Sign & Store</button>
    </div>
  );
}

// ✅ Main App Component with MetaMask and Routes
function App() {
  useEffect(() => {
    if (window.ethereum) {
      console.log("MetaMask detected ✅");
      window.ethereum.request({ method: 'eth_requestAccounts' });
    } else {
      alert("🦊 Please install MetaMask");
    }
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/signin" element={<Signin />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/student" element={<Student />} />
        <Route path="/hec" element={<Hec />} />
        <Route path="/verifier" element={<Verifier />} />
        <Route path="/ipfs_storage" element={<IpfsStorage />} />
        <Route path="/view_file" element={<ViewFile />} />
        <Route path="/whitelist" element={<Whitelist />} />
        <Route path="/university_issue" element={<UniversityIssue />} />
        <Route path="/university_portal" element={<UniversityPortal />} />
        <Route path="/store-credential" element={<StoreCredential />} />

        <Route path="*" element={<h1 style={{ color: "white", padding: "2rem" }}>404 - Page Not Found</h1>} />
      </Routes>
    </Router>
  );
}

export default App;

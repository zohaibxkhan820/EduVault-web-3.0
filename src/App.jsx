import { useState } from 'react'
import "./index.css";
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Homepage from './pages/Homepage';
import Signin from './pages/signin';
import Signup from './pages/signup';
import Student from './pages/student';
import Hec from './pages/hec';
import Verifier from './pages/verifier';
import IpfsStorage from './pages/ipfs_storage';
import ViewFile from './pages/view_file';
import Whitelist from './pages/whitelist';
import UniversityPortal from './pages/university_portal';
import MetaMaskConnect from './MetaMaskConnect';


function App() {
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
        <Route path="/university_portal" element={<UniversityPortal />} />
        <Route path="*" element={<h1 style={{ color: "white", padding: "2rem" }}>404 - Page Not Found</h1>} />
      </Routes>
    </Router>
  );
}

export default App;
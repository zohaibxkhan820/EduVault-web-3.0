// HEC.jsx
import { useState } from 'react';
import Whitelist from './whitelist'; // Ensure path is correct based on your file structure

export default function HEC() {
  const [searchTerm, setSearchTerm] = useState('');
  const [whitelistForm, setWhitelistForm] = useState({
    universityName: '',
    universityPublicKey: ''
  });
  const [viewFileCID, setViewFileCID] = useState('');
  const [universities, setUniversities] = useState([]);
  const [showWhitelist, setShowWhitelist] = useState(false);

  const handleWhitelistFormChange = (e) => {
    const { name, value } = e.target;
    setWhitelistForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleViewFileCIDChange = (e) => {
    setViewFileCID(e.target.value);
  };

  const handleAddUniversity = () => {
    setUniversities(prev => [
      ...prev,
      {
        name: whitelistForm.universityName,
        address: whitelistForm.universityPublicKey,
        contact: '051-xxxxxxx'
      }
    ]);
    setWhitelistForm({ universityName: '', universityPublicKey: '' });
  };

  const handleRemoveUniversity = () => {
    setUniversities(prev =>
      prev.filter(uni => uni.address !== whitelistForm.universityPublicKey)
    );
  };

  const handleViewList = () => {
    setShowWhitelist(true);
  };

  const handleCloseOverlay = () => {
    setShowWhitelist(false);
  };

  const handleViewFile = () => {
    console.log('Viewing file with CID:', viewFileCID);
  };

  const issuedCertificates = [
    { id: 1, name: 'M.ZOHAIB', cid: 'Qme4......8be', status: 'Verified', issuer: 'Quaid-e-Azam University, Islamabad' },
    { id: 2, name: 'SameeSAEED', cid: 'Qy5v......Be', status: 'Verified', issuer: 'National University of Management and Language, ISB' },
    { id: 3, name: 'Ali', cid: 'QmRh......8l', status: 'Rejected', issuer: 'Concept University, Sindh' }
  ];

  return (
    <div className="min-h-screen flex relative" style={{ backgroundColor: '#1a2c5b' }}>
      {showWhitelist && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center">
          <div className="bg-white text-black p-6 rounded-lg max-w-4xl w-full relative">
            <button
              onClick={handleCloseOverlay}
              className="absolute top-2 right-2 text-red-600 font-bold text-xl"
            >
              &times;
            </button>
            <Whitelist universities={universities} />
          </div>
        </div>
      )}

      {/* Sidebar */}
      <div className="w-64 bg-gray-900 p-4 text-white">
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">EduVault Portal</h2>
          <nav className="space-y-2">
            <a href="#" className="block py-2 px-4 bg-blue-700 rounded">Dashboard</a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">Manage Whitelist</a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">Issued Certificate</a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">Smart Contract Setting</a>
            <a href="#" className="block py-2 px-4 hover:bg-gray-800 rounded">View File</a>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">EDUVAULT 3.0</h1>
          <p className="text-sm text-gray-300">Decentralized Student Data Wallet</p>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">Welcome to HEC Portal</h2>
          <h3 className="text-xl font-bold text-white mb-6">Dashboard</h3>
        </div>

        {/* Manage Whitelist Section */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Manage Whitelist</h2>

          <div className="bg-gray-800 p-6 rounded">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-white mb-2">University Name</label>
                <input
                  type="text"
                  name="universityName"
                  value={whitelistForm.universityName}
                  onChange={handleWhitelistFormChange}
                  className="w-full p-2 rounded bg-gray-700 text-white"
                />
              </div>

              <div>
                <label className="block text-white mb-2">University Public key</label>
                <input
                  type="text"
                  name="universityPublicKey"
                  value={whitelistForm.universityPublicKey}
                  onChange={handleWhitelistFormChange}
                  className="w-full p-2 rounded bg-gray-700 text-white"
                />
              </div>

              <div className="flex space-x-2">
                <button onClick={handleAddUniversity} className="bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded">
                  ADD
                </button>
                <button onClick={handleRemoveUniversity} className="bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded">
                  Remove
                </button>
                <button onClick={handleViewList} className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded ml-auto">
                  VIEW LIST
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Issued Certificates Section */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Issued Certicates</h2>

          <div className="mb-4">
            <input
              type="text"
              placeholder="Search student records..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full p-2 rounded bg-gray-700 text-white"
            />
          </div>

          <div className="bg-gray-800 rounded overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-700">
                  <th className="py-2 px-4 text-left text-white">Student Name</th>
                  <th className="py-2 px-4 text-left text-white">CID</th>
                  <th className="py-2 px-4 text-left text-white">Status</th>
                  <th className="py-2 px-4 text-left text-white">Issuer</th>
                </tr>
              </thead>
              <tbody>
                {issuedCertificates.map(cert => (
                  <tr key={cert.id} className="border-t border-gray-700">
                    <td className="py-2 px-4 text-white">{cert.name}</td>
                    <td className="py-2 px-4 text-white">{cert.cid}</td>
                    <td className="py-2 px-4 text-white">{cert.status}</td>
                    <td className="py-2 px-4 text-white">{cert.issuer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Smart Contract Setting */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Smart Contract Setting</h2>

          <div className="bg-gray-800 p-6 rounded">
            <div className="space-y-4">
              <div className="flex items-center">
                <div className="mr-3 text-yellow-500">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">...</svg>
                </div>
                <p className="text-white">Deploy new Version of Smart Coontract</p>
              </div>

              <div className="flex items-center">
                <div className="mr-3 text-blue-400">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">...</svg>
                </div>
                <p className="text-white">Migrate Existing Data</p>
              </div>

              <div className="flex items-center">
                <div className="mr-3 text-yellow-400">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">...</svg>
                </div>
                <p className="text-white">Security & Access Control</p>
              </div>
            </div>
          </div>
        </div>

        {/* View File Section */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">View file</h2>

          <div className="bg-gray-800 p-6 rounded">
            <div className="space-y-4">
              <div>
                <label className="block text-white mb-2">CID</label>
                <input
                  type="text"
                  value={viewFileCID}
                  onChange={handleViewFileCIDChange}
                  className="w-full p-2 rounded bg-gray-700 text-white"
                />
              </div>

              <div>
                <button
                  onClick={handleViewFile}
                  className="bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded"
                >
                  View file
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

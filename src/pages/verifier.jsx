import { useState } from 'react';
import { useNavigate } from "react-router-dom";

export default function Verifier() {
  const [activeMenuItem, setActiveMenuItem] = useState('dashboard');
  const [certStatus, setCertStatus] = useState('Verifying');
  const [fraudStatus, setFraudStatus] = useState('Invalid/Rejected');
  const navigate = useNavigate();

  const handleMenuClick = (menuItem) => {
    setActiveMenuItem(menuItem);
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-gray-900 text-white">
        <div className="p-4 text-xl font-bold border-b border-gray-800">
          EDU<span className="text-blue-400">VAULT</span> 3.0
          <div className="text-xs font-normal text-gray-400">Decentralized Student Data Wallet</div>
        </div>
        
        <div className="p-4">
          <h2 className="text-lg font-semibold mb-4">EduVault Portal</h2>
          <ul>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'dashboard' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('dashboard')}
            >
              Dashboard
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'verify' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('verify')}
            >
              Verify Credential
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'request' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('request')}
            >
              Request Student to Decrypt CID
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'fraud' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('fraud')}
            >
              Fraud Prevention
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'view' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('view')}
            >
              View file
            </li>
          </ul>
        </div>

        <div className="absolute bottom-0 p-4 w-64 border-t border-gray-800">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-200" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-2">
              <p className="text-sm font-medium">User profile</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 bg-gray-900 text-white overflow-y-auto">
        <div className="p-8">
          <h1 className="text-2xl font-bold mb-2">Welcome to Verifier Portal</h1>
          
          {/* Dashboard section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Dashboard</h2>
          </div>

          {/* Verify Credential section */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Verify Credential</h2>
              <button onClick={() => navigate("/whitelist")} className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-4 rounded">
                Search Public Key
              </button>
            </div>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Wallet Address</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">University Public Key</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div className="flex items-center">
                <div className="flex items-center">
                  <div className={`w-4 h-4 rounded-full ${certStatus === 'Verifying' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="ml-2">Cert_Status</span>
                </div>
                <div className="ml-4">
                  <span className="bg-blue-500 text-white py-1 px-4 rounded">{certStatus}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Request Student section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Request Student to Decrypt encrypted CID</h2>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Student Public Address</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Encrypted CID</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div>
                <button className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-8 rounded">
                  Send
                </button>
              </div>
            </div>
          </div>

          {/* Fraud Prevention section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Fraud Prevention</h2>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Student's Public Address</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Decrypted CID (in hash)</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Encrypted CID</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div className="flex items-center">
                <div className="flex items-center">
                  <div className="w-4 h-4 rounded-full bg-red-500"></div>
                  <span className="ml-2">{fraudStatus}</span>
                </div>
                <div className="ml-4">
                  <button className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-4 rounded">
                    CHECKING
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* View file section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">View file</h2>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">CID</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div>
                <button className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-8 rounded">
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
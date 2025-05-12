import { useState } from 'react';

export default function Student() {
  const [activeMenuItem, setActiveMenuItem] = useState('dashboard');

  const handleMenuClick = (menuItem) => {
    setActiveMenuItem(menuItem);
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-gray-900 text-white">
        <div className="p-4 text-xl font-bold">
          <div className="text-white">EduVault Portal</div>
        </div>
        
        <div className="p-4">
          <ul>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'dashboard' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('dashboard')}
            >
              Dashboard
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'certificates' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('certificates')}
            >
              View & Manage Certificates
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'decryption' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('decryption')}
            >
              Perform Decryption and ver
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'share' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('share')}
            >
              Share Certificate with Employers/Verifiers
            </li>
            <li 
              className={`py-2 px-4 rounded mb-1 cursor-pointer ${activeMenuItem === 'activity' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
              onClick={() => handleMenuClick('activity')}
            >
              Activity Logs & Status Updates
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
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold mb-1">EDUVAULT 3.0</h1>
              <p className="text-gray-400">Decentralized Student Data Wallet</p>
            </div>
          </div>

          <h2 className="text-2xl font-semibold mb-2">Welcome to Student Portal</h2>
          
          {/* Dashboard section */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4">Dashboard</h3>
          </div>

          {/* View & Manage Certificates section */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4">View & Manage Certificates</h3>
            
            <div className="bg-gray-800 p-6 rounded-md mb-4">
              <div className="flex items-center mb-4">
                <div className="mr-2 text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">List of Certificates (Issued by Universities)</span>
              </div>
              
              <div className="flex items-center">
                <div className="mr-2 text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">View Certificate Details (CID, Issued Date, University)</span>
              </div>
            </div>
          </div>

          {/* Perform Decryption and Verification section */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4">Perform Decryption and Verification</h3>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="flex items-center mb-4">
                <div className="mr-2 text-yellow-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v-1l1-1 1-1 .257-.257A6 6 0 1118 8zm-6-4a1 1 0 100 2h2a1 1 0 100-2h-2z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">Enter Private Key (MetaMask Integration)</span>
              </div>
              
              <div className="flex items-center mb-4">
                <div className="mr-2 text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">Decrypt Encrypted CID (Access certificate content)</span>
              </div>
              
              <div className="flex items-center">
                <div className="mr-2 text-blue-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                    <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z" />
                  </svg>
                </div>
                <span className="font-semibold">Send Decrypted CID to Verifier (One-click sharing)</span>
              </div>
            </div>
          </div>

          {/* Activity Logs & Status Updates section */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4">Activity Logs & Status Updates</h3>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="flex items-center mb-4">
                <div className="mr-2 text-yellow-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">Pending Verifications (Requests from Verifiers)</span>
              </div>
              
              <div className="flex items-center">
                <div className="mr-2 text-green-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">Verified Certificates (Past verifications)</span>
              </div>
            </div>
          </div>

          {/* Share Certificate section */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4">Share Certificate with Employers/Verifiers</h3>
            
            <div className="bg-gray-800 p-6 rounded-md">
              <div className="flex items-center mb-4">
                <div className="mr-2 text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M8 2a1 1 0 000 2h2a1 1 0 100-2H8z" />
                    <path d="M3 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v6h-4.586l1.293-1.293a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L10.414 13H15v3a2 2 0 01-2 2H5a2 2 0 01-2-2V5zM15 11h2a1 1 0 110 2h-2v-2z" />
                  </svg>
                </div>
                <span className="font-semibold">Copy Decrypted CID & Send Link</span>
              </div>
              
              <div className="flex items-center">
                <div className="mr-2 text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="font-semibold">Generate a Shareable Verification Link</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
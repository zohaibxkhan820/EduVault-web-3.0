import { useState } from 'react';
import axios from 'axios';

export default function ViewFile() {
  const [cid, setCid] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const res = await axios.get(`https://gateway.pinata.cloud/ipfs/${cid}`);
      setData(res.data);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch data. Please check the CID.');
      setData(null);
    }
  };

  return (
    <div className="min-h-screen bg-blue-900 p-6 text-black">
      {/* CID Input */}
      <div className="flex flex-col items-center space-y-4 mb-8">
        <input
          type="text"
          placeholder="Enter CID to view certificate"
          value={cid}
          onChange={(e) => setCid(e.target.value)}
          className="w-full max-w-xl px-4 py-2 rounded border border-gray-400"
        />
        <button
          onClick={fetchData}
          className="bg-green-600 hover:bg-green-700 text-white py-2 px-6 rounded"
        >
          View File
        </button>
        {error && <p className="text-red-500">{error}</p>}
      </div>

      {/* Display Data */}
      {data && (
        <div className="bg-gray-100 p-6 rounded shadow-lg flex flex-col md:flex-row gap-6 max-w-7xl max-l-300px mx-auto">
          {/* Left Panel - Student Info */}
          <div className="bg-gray-200 p-6 rounded shadow w-full md:w-1/2">
            <h2 className="text-xl font-bold mb-4">Name: {data.studentName}</h2>
            <div className="mb-4">
              <h3 className="font-bold text-lg">Public Key:</h3>
              <p className="break-words">{data.publicKey}</p>
            </div>
            <div className="mb-4">
              <h3 className="font-bold text-lg">DEGREE Details:</h3>
              <p>{data.degreeDetails}</p>
            </div>
            <div className="mb-4">
              <h3 className="font-bold text-lg">Issue Date:</h3>
              <p>{data.issueDate}</p>
            </div>
           
          </div>

          {/* Right Panel - Certificate Image */}
          <div className="bg-white p-4 rounded shadow border w-full md:w-1/2 flex items-center justify-center">
            <img
              src={data.certificateImage}
              alt="Certificate"
              className="max-h-[500px] object-contain border"
            />
          </div>
        </div>
      )}
    </div>
  );
}

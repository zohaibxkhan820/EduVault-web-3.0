import { useState, useEffect } from 'react';
import { Search, ChevronDown } from 'lucide-react';

export default function Whitelist() {
  const [universities, setUniversities] = useState([
    { name: 'QAU, ISB', address: '0x45dcyb', contact: '051xxxxxxxx' },
    { name: 'NUST, RWP', address: '0xhfnux/49', contact: '051xxxxxxxx' },
    { name: 'NUML ISB', address: '0x732jhclxmv', contact: '051xxxxxxxx' },
    { name: 'PUNJAB University, LHR', address: '0x7anjical', contact: '023xxxxxxxx' },
    { name: 'Bahria University', address: '0x48dcybe', contact: '051xxxxxxxx' },
    { name: 'COMSATS', address: '0xvbnmu/21', contact: '051xxxxxxxx' },
    { name: 'FAST National University', address: '0x732axcmkv', contact: '051xxxxxxxx' },
    { name: 'UET Lahore', address: '0x7anjwety', contact: '023xxxxxxxx' },
  ]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [displayedUniversities, setDisplayedUniversities] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const itemsPerPage = expanded ? universities.length : 4;

  useEffect(() => {
    const filteredUniversities = universities.filter(uni => 
      uni.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setDisplayedUniversities(filteredUniversities.slice(startIndex, endIndex));
  }, [searchTerm, currentPage, universities, expanded, itemsPerPage]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const toggleExpanded = () => {
    setExpanded(!expanded);
    setCurrentPage(1);
  };

  return (
    <div className="bg-blue-900 p-6 rounded-md shadow-lg max-w-3xl mx-auto text-white">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">List Of HEC Recognized Universities</h1>
        <div className="relative">
          <span className="text-sm mr-2">Search by:</span>
          <div className="inline-flex items-center bg-white rounded-md">
            <input
              type="text"
              placeholder="University name"
              value={searchTerm}
              onChange={handleSearch}
              className="p-1 pl-2 rounded-l-md text-blue-900 text-sm focus:outline-none"
            />
            <button className="bg-blue-700 p-1 rounded-r-md">
              <Search size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-blue-700">
              <th className="text-left py-2 px-4">University Name</th>
              <th className="text-left py-2 px-4">Public Address</th>
              <th className="text-left py-2 px-4">Contact Info</th>
            </tr>
          </thead>
          <tbody>
            {displayedUniversities.map((uni, index) => (
              <tr key={index} className="border-b border-blue-800">
                <td className="py-2 px-4">{uni.name}</td>
                <td className="py-2 px-4">{uni.address}</td>
                <td className="py-2 px-4">{uni.contact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end mt-4">
        <button 
          onClick={toggleExpanded}
          className="flex items-center space-x-1 text-white hover:text-blue-200"
        >
          <span>View {expanded ? 'less' : 'all'}</span>
          <ChevronDown size={20} className={expanded ? 'transform rotate-180' : ''} />
        </button>
      </div>
    </div>
  );
}
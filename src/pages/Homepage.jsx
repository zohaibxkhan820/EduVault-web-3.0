import { useState } from 'react';
import { Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const testimonials = [
    { text: 'EduVault has truly made me secure in my student documents as they are safer.', author: 'University Student' },
    { text: 'Trust for peers in a world we verification utilizes is game changer.', author: 'HR Manager' },
    { text: 'Upload my degree and look employable in 2 days. They verified it within seconds!', author: 'Student' },
  ];

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      {/* Header */}
      <header className="bg-white px-6 py-4 shadow-md flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-blue-900 uppercase">EDUVAULT 3.0</h1>
          <p className="text-xs text-gray-600">Decentralized Student Data Wallet</p>
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <Menu size={24} />
          </button>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-x-6">
          <nav className="flex gap-x-4">
            <a href="#" className="text-sm font-medium text-gray-700 hover:text-blue-700">HOME</a>
            <a href="#" className="text-sm font-medium text-gray-700 hover:text-blue-700">GUIDE</a>
            <a href="#" className="text-sm font-medium text-gray-700">For Students ▾</a>
            <a href="#" className="text-sm font-medium text-gray-700">For Universities ▾</a>
          </nav>
          <button className="bg-black text-white px-4 py-1 text-sm rounded hover:bg-gray-800" onClick={() => navigate("/view_file")}>View File</button>
          <span className="text-xs text-gray-500">Contact Us: +91xxxxxxxxxx</span>
        </div>
      </header>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white px-6 py-4 space-y-2 shadow-sm">
          <a href="#" className="block text-sm font-medium">HOME</a>
          <a href="#" className="block text-sm font-medium">GUIDE</a>
          <a href="#" className="block text-sm font-medium">For Students ▾</a>
          <a href="#" className="block text-sm font-medium">For Universities ▾</a>
        </div>
      )}

      {/* Hero */}
      <section className="bg-black text-white text-center py-16 px-4">
        <h2 className="text-3xl md:text-4xl font-bold mb-2">WELCOME TO EDUVAULT 3.0</h2>
        <p className="text-lg mb-6">Decentralized Student Data Wallet</p>
        <div className="flex flex-col md:flex-row justify-center gap-4 mb-6">
          <button className="bg-white text-black px-6 py-2 rounded font-semibold" onClick={() => navigate("/signup")}>Register</button>
          <button className="bg-white text-black px-6 py-2 rounded font-semibold" onClick={() => navigate("/signin")}>LOGIN</button>
        </div>
        <p className="text-sm max-w-xl mx-auto">
          EduVault 3.0 is a blockchain-based academic credential system powered by IPFS, ensuring secure, verifiable, decentralized student records.
        </p>
      </section>

      {/* Key Features */}
      <section className="py-12 px-4 bg-gray-100">
        <h3 className="text-center text-xl font-bold mb-8">Key Features</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 max-w-screen-xl mx-auto">
          {[
            { icon: '🏛️', text: '480+ Verified Universities Only' },
            { icon: '🔄', text: 'Transfer From/To Your Storage' },
            { icon: '📄', text: 'Zero Cost Verification, accessible by institutions on request' },
            { icon: '🔒', text: 'Student Owned Data, unchangeable university records in safe hands' },
          ].map((item, i) => (
            <div key={i} className="bg-white border p-4 rounded-md text-center shadow-sm">
              <div className="text-3xl mb-2">{item.icon}</div>
              <p className="text-sm text-gray-700">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-10 text-center">
        <input type="text" id="mobile-menu" className="hidden" />
        <button className="bg-gray-800 text-white px-6 py-3 rounded hover:bg-gray-700" onClick={() => navigate("/view_file")}>
          View File
        </button>
      </section>

      {/* Trust Badges */}
      <section className="py-8 text-center">
        <h3 className="text-xl font-bold mb-4">Trust Badges</h3>
        <div className="flex justify-center gap-4 mb-2">
          <span className="border px-4 py-2 rounded font-medium">IITC Seal</span>
          <span className="border px-4 py-2 rounded font-medium">Blockchain Certified</span>
        </div>
        <p className="text-xs text-gray-500">Featured in Forbes Ed-Tech, Coin Telegraph</p>
      </section>

      {/* Testimonials */}
      <section className="py-12 px-4">
        <h3 className="text-center text-xl font-bold mb-6">Testimonials</h3>
        <div className="max-w-2xl mx-auto space-y-4">
          {testimonials.map((t, i) => (
            <div
              key={i}
              onClick={() => setActiveTestimonial(i)}
              className={`border p-4 rounded-md cursor-pointer transition-opacity ${
                activeTestimonial === i ? 'opacity-100' : 'opacity-70'
              }`}
            >
              <p className="text-sm mb-2">{t.text}</p>
              <p className="text-xs italic text-right">- {t.author}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Join Section */}
      <section className="py-12 px-4 text-center bg-white">
        <h3 className="text-xl font-semibold mb-4">Join 500+ Universities & 1M+ Students in the Credential Revolution.</h3>
        <button className="bg-yellow-500 hover:bg-yellow-400 px-6 py-2 rounded font-medium text-black">
          Register Now
        </button>
      </section>
    </div>
  );
}

// src/pages/home.jsx
import { Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Facebook, Instagram, Linkedin, Globe, Mail, Phone, MapPin } from "lucide-react";

export default function HomePage() {
  const navigate = useNavigate();
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showHow, setShowHow] = useState(false);

  // Testimonials
  const testimonials = [
    { text: "EduVault keeps my documents safe and verifiable.", author: "University Student" },
    { text: "Instant verification is a game changer for hiring.", author: "HR Manager" },
    { text: "Uploaded degree and got verified in seconds.", author: "Graduate" },
  ];

  // Chat widget (unchanged)
  useEffect(() => {
    try {
      window.Tawk_API = window.Tawk_API || {};
      window.Tawk_LoadStart = new Date();
      (function () {
        const s1 = document.createElement("script");
        s1.async = true;
        s1.src = "https://embed.tawk.to/686248c92d3be4190e5cda25/1iuvuolpj";
        s1.charset = "UTF-8";
        s1.setAttribute("crossorigin", "*");
        const s0 = document.getElementsByTagName("script")[0];
        s0.parentNode.insertBefore(s1, s0);
      })();
    } catch {}
  }, []);

  // Helpers
  const closeMenu = () => setMobileMenuOpen(false);
  const goHome = () => {
    navigate("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeMenu();
  };
  const goAnchor = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    closeMenu();
  };

  // Viewer CTA
  const openViewer = () => { navigate("/view_file"); closeMenu(); };

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#0f214b] text-white font-sans">
      {/* Fixed Navbar - deep navy for contrast */}
      <header className="fixed top-0 inset-x-0 z-50 bg-black border-b border-white/10 shadow-[0_1px_0_0_rgba(255,255,255,.06)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button onClick={goHome} className="flex items-center gap-3 group">
            <div className="w-12 h-15 grid place-items-center">
            <img src="src/images/logo.png" alt="EduVault"  />
            </div>
            <div className="mt-1 text-left mb-1">
          <h1 className="text-3xl font-bold text-white">EDUVAULT 3.0</h1>
          <p className="text-sm text-gray-300 mb-1">Decentralized Student Data Wallet</p>
        </div>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-2">
            <button onClick={goHome} className="px-3 py-2 rounded hover:bg-white/10 text-sm">Home</button>
            <button onClick={() => setShowHow(true)} className="px-3 py-2 rounded hover:bg-white/10 text-sm">How it Works</button>
            <button onClick={() => goAnchor("guide")} className="px-3 py-2 rounded hover:bg-white/10 text-sm">Guide</button>
            <button onClick={() => goAnchor("about")} className="px-3 py-2 rounded hover:bg-white/10 text-sm">About Us</button>

            <div className="w-px h-6 bg-white/10 mx-1" />
            {/* Optional CTAs */}
            <button
              onClick={() => { navigate("/signup"); closeMenu(); }}
              className="px-3 py-2 rounded bg-white text-black text-sm font-semibold hover:bg-gray-200"
            >
              Register
            </button>
            <button
              onClick={() => { navigate("/signin"); closeMenu(); }}
              className="px-3 py-2 rounded bg-emerald-500 text-sm font-semibold hover:bg-emerald-400"
            >
              Login
            </button>
            <button
              onClick={openViewer}
              className="px-3 py-2 rounded bg-sky-600 text-sm font-semibold hover:bg-sky-500"
            >
              View File
            </button>
          </nav>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 rounded hover:bg-white/10"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <Menu size={22} />
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0b1b3a]">
            <div className="px-4 py-3 flex flex-col gap-1">
              <button onClick={goHome} className="py-2 text-left rounded hover:bg-white/10">Home</button>
              <button onClick={() => { setShowHow(true); closeMenu(); }} className="py-2 text-left rounded hover:bg-white/10">How it Works</button>
              <button onClick={() => goAnchor("guide")} className="py-2 text-left rounded hover:bg-white/10">Guide</button>
              <button onClick={() => goAnchor("about")} className="py-2 text-left rounded hover:bg-white/10">About Us</button>

              <div className="h-px bg-white/10 my-1" />
              {/* Optional CTAs */}
              <button onClick={() => { navigate("/signup"); closeMenu(); }} className="py-2 text-left rounded hover:bg-white/10">Register</button>
              <button onClick={() => { navigate("/signin"); closeMenu(); }} className="py-2 text-left rounded hover:bg-white/10">Login</button>
              <button onClick={openViewer} className="py-2 text-left rounded hover:bg-white/10">View File</button>
            </div>
          </div>
        )}
      </header>

      {/* HOW IT WORKS — Modal */}
      {showHow && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-3xl w-full bg-[#0f214b] border border-white/10 rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <h3 className="text-lg font-bold">How EduVault Works</h3>
              <button
                onClick={() => setShowHow(false)}
                className="text-white/80 hover:text-white text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="px-5 py-5 space-y-4 text-sm leading-6">
              <p className="opacity-90">
                EduVault protects authenticity, privacy, and permanence. Here’s the exact flow from
                issuance to verification — simple, auditable, and confidential.
              </p>

              <ol className="list-decimal list-inside space-y-2">
                <li>
                  <b>Prepare the record:</b> The university creates a <b>JSON document</b> with the
                  student’s credential details.
                </li>
                <li>
                  <b>Upload to IPFS:</b> The JSON is pinned to IPFS and a unique <b>hash (CID)</b> is obtained.
                </li>
                <li>
                  <b>Encrypt the CID:</b> The <b>CID</b> is encrypted using the <b>student’s public key</b>, so only
                  the student can decrypt it.
                </li>
                <li>
                  <b>University signs:</b> The university <b>signs</b> the package to prove it issued this CID.
                </li>
                <li>
                  <b>Write on-chain:</b> The signed, encrypted payload (JSON string) is stored on the
                  blockchain and linked to the student.
                </li>
                <li>
                  <b>Student portal:</b> The credential appears in the student’s portal; the student
                  can decrypt and view the document when needed.
                </li>
                <li>
                  <b>Verifier checks:</b> A verifier fetches the on-chain record, <b>validates the
                  university signature</b>, and confirms the issuer is <b>whitelisted</b>.
                </li>
                <li>
                  <b>Request decrypt:</b> The verifier asks the student to <b>decrypt the CID</b> and share the
                  resulting <b>JSON</b> (which includes the decrypted CID).
                </li>
                <li>
                  <b>Validate package:</b> The verifier <b>validates the student’s JSON</b> and then
                  uses the CID to <b>fetch the document from IPFS</b>.
                </li>
              </ol>

              <p className="opacity-90">
                Because the <b>CID never changes</b> and the issuer’s <b>signature</b> is verified,
                the document remains <b>authentic</b> and <b>tamper-proof</b>. And since the CID is
                <b> encrypted for the student</b>, it stays <b>confidential</b> end-to-end.
              </p>
            </div>
            <div className="px-5 py-4 border-t border-white/10 flex justify-end">
              <button
                onClick={() => setShowHow(false)}
                className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-md text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content (padding for fixed nav) */}
      <main className="pt-19 mt-10 ">
        <section className="relative overflow-hidden ">
          <div className="bg-gradient-to-b from-[#0b1b3a] to-[#0f214b]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
              <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight">Welcome to EduVault 3.0</h2>
              <p className="text-lg opacity-90 mt-2">Decentralized Student Data Wallet</p>

              <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={() => { navigate("/signup"); closeMenu(); }}
                  className="bg-white text-black px-6 py-2 rounded font-semibold hover:bg-gray-200"
                >
                  Register
                </button>
                <button
                  onClick={() => { navigate("/signin"); closeMenu(); }}
                  className="bg-emerald-500 text-white px-6 py-2 rounded font-semibold hover:bg-emerald-400"
                >
                  Login
                </button>
              </div>

              <p className="text-sm max-w-2xl mx-auto mt-8 opacity-90">
                EduVault makes credential checks instant: one link, one verification. Universities sign records, store encrypted CIDs on-chain, and publish whitelist status. Verifiers confirm issuer, signature, and IPFS content. Students control decryption. Any change alters the CID, exposing tampering and preserving authenticity.
                Built with HEC-whitelisted issuers, EduVault removes paperwork entirely. Credentials live as immutable IPFS packages linked on-chain. Employers verify in seconds, students share selectively, and any mismatch fails instantly—no emails, no calls, just transparent, privacy-first trust that scales globally—and auditable.

              </p>
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section className="py-09 px-4 bg-[#10224d]">
          <h3 className="text-center text-2xl font-bold mb-8">Key Features</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {[
              { icon: "🏛️", title: "Verified Issuers", text: "Whitelisted universities only." },
              { icon: "🔒", title: "Student-Owned", text: "You control access to your data." },
              { icon: "⚡", title: "Instant Verify", text: "Zero-cost verification on demand." },
              { icon: "🌐", title: "IPFS + EVM", text: "Open, portable, decentralized." },
            ].map((item, i) => (
              <div key={i} className="bg-white/5 border border-white/10 p-5 rounded-lg text-center">
                <div className="text-3xl mb-2">{item.icon}</div>
                <div className="font-semibold">{item.title}</div>
                <p className="text-sm opacity-80 mt-1">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Guide (kept, no portal buttons) */}
        <section id="guide" className="py-14 px-4 bg-[#0e1c39]">
          <div className="max-w-7xl mx-auto">
            <h3 className="text-2xl font-bold text-center mb-8">Quick Guide</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white/5 border border-white/10 rounded-lg p-5">
                <div className="text-lg font-semibold mb-2">Students</div>
                <ol className="list-decimal list-inside text-sm space-y-1 opacity-90">
                  <li>Connect MetaMask and generate your encryption public key.</li>
                  <li>Receive encrypted credential and decrypt locally when needed.</li>
                  <li>Share your decrypted package JSON with verifiers on request.</li>
                </ol>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-lg p-5">
                <div className="text-lg font-semibold mb-2">Verifiers</div>
                <ol className="list-decimal list-inside text-sm space-y-1 opacity-90">
                  <li>Validate issuer signature and whitelist on-chain.</li>
                  <li>Request student to decrypt the CID and share JSON package.</li>
                  <li>Use CID to fetch the immutable document from IPFS.</li>
                </ol>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-lg p-5"> 
              <div className="text-lg font-semibold mb-2">HEC / Admin</div> 
              <ol className="list-decimal list-inside text-sm space-y-1 opacity-90"> 
                <li>Manage whitelist of universities.</li> 
                <li>Inspect issued credentials & logs.</li> 
                <li>Deploy/switch contract versions safely.</li> </ol>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-lg p-5"> 
              <div className="text-lg font-semibold mb-2">Verifiers</div> 
              <ol className="list-decimal list-inside text-sm space-y-1 opacity-90"> 
                <li>Load student address & choose certId.</li> 
                <li>Check issuer + signature + whitelist.</li> 
                <li>Validate package signature from University.</li> 
                <li>Open IPFS CID and match details.</li> 
                </ol> 
                </div>
            </div>
          </div>
        </section>

        {/* About Us */}
        <section id="about" className="py-14 px-4 bg-[#10224d]">
          <div className="max-w-6xl mx-auto">
            <h3 className="text-2xl font-bold text-center mb-6">About Us</h3>
            <p className="text-sm md:text-base opacity-90 text-center max-w-3xl mx-auto">
              EduVault is building an open, trust-minimized layer for academic credentials.
              Universities issue once, students own forever, and verifiers confirm instantly —
              all backed by EVM smart contracts and IPFS. Our mission is simple: make
              credentials portable, private, and provable anywhere.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
              {[
                { t: "Privacy by Design", d: "End-to-end encryption; you control who sees what." },
                { t: "Tamper-Proof", d: "On-chain proofs + immutable IPFS content addressing." },
                { t: "Interoperable", d: "Standards-first; portable across employers & borders." },
                { t: "Zero-Cost Verify", d: "Fast, free validation for organizations." },
              ].map((x, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="font-semibold">{x.t}</div>
                  <div className="text-sm opacity-80 mt-1">{x.d}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-12 px-4 bg-[#0e1c39]">
          <h3 className="text-center text-2xl font-bold mb-6">Testimonials</h3>
          <div className="max-w-2xl mx-auto space-y-4">
            {testimonials.map((t, i) => (
              <button
                key={i}
                onClick={() => setActiveTestimonial(i)}
                className={`w-full text-left border border-white/10 bg-white/5 p-4 rounded-md transition-opacity ${
                  activeTestimonial === i ? "opacity-100" : "opacity-70 hover:opacity-90"
                }`}
              >
                <p className="text-sm mb-2">{t.text}</p>
                <p className="text-xs italic text-right opacity-80">— {t.author}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Footer / CTA (no portal buttons) */}
        <section className=" px-4 text-center bg-black">
          <footer className=" text-white border-t border-white/10">
      {/* Top grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Brand + Socials */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-white/10 grid place-items-center">
              <span className="text-sm font-bold">EV</span>
            </div>
            <div className="text-lg font-extrabold tracking-wide">EDUVAULT 3.0</div>
          </div>
          <p className="text-sm opacity-80">
            Decentralized Student Data Wallet for secure, portable, verifiable academic records.
          </p>

          {/* HEC social links */}
          <div className="flex gap-3 mt-4">
            <a
              href="https://facebook.com/your-hec-page"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="HEC Facebook"
              className="p-2 rounded bg-white/10 hover:bg-white/20"
            >
              <Facebook size={18} />
            </a>
            <a
              href="https://www.linkedin.com/company/your-hec-page"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="HEC LinkedIn"
              className="p-2 rounded bg-white/10 hover:bg-white/20"
            >
              <Linkedin size={18} />
            </a>
            <a
              href="https://instagram.com/your-hec-page"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="HEC Instagram"
              className="p-2 rounded bg-white/10 hover:bg-white/20"
            >
              <Instagram size={18} />
            </a>
            <a
              href="https://hec.example.org"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="HEC Website"
              className="p-2 rounded bg-white/10 hover:bg-white/20"
            >
              <Globe size={18} />
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <div className="font-semibold mb-3">Quick Links</div>
          <ul className="space-y-2 text-sm">
            <li>
              <button onClick={() => navigate("/")} className="hover:underline">
                Home
              </button>
            </li>
            <li>
              <a href="#guide" className="hover:underline">
                Guide
              </a>
            </li>
            <li>
              <a href="#about" className="hover:underline">
                About Us
              </a>
            </li>
            <li>
              <button onClick={() => navigate("/view_file")} className="hover:underline">
                View File
              </button>
            </li>
          </ul>
        </div>

        {/* Portals (optional – remove if you don’t want them in footer) */}
        <div>
          <div className="font-semibold mb-3">Portals</div>
          <ul className="space-y-2 text-sm">
            <li>
              <button onClick={() => navigate("/signin")} className="hover:underline">
                Student Portal
              </button>
            </li>
            <li>
              <button onClick={() => navigate("/signin")} className="hover:underline">
                University Portal
              </button>
            </li>
            <li>
              <button onClick={() => navigate("/signin")} className="hover:underline">
                Verifier Portal
              </button>
            </li>
            <li>
              <button onClick={() => navigate("/signin")} className="hover:underline">
                HEC / Admin
              </button>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <div className="font-semibold mb-3">Contact</div>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2 opacity-90">
              <MapPin size={16} />
              <span>HEC, Faiz Ahmed Faiz Road H8, Islamabad, Pakistan</span>
            </li>
            <li className="flex items-center gap-2 opacity-90">
              <Phone size={16} />
              <a href="tel:+920000000000" className="hover:underline">
                +92 00 000 0000
              </a>
            </li>
            <li className="flex items-center gap-2 opacity-90">
              <Mail size={16} />
              <a href="mailto:info@hec.example.org" className="hover:underline">
                info@hec.example.org
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-xs flex flex-col md:flex-row items-center justify-between gap-2">
          <div className="opacity-80">© {year} EduVault / HEC. All rights reserved.</div>
          <div className="flex gap-3 opacity-80">
            <a href="/terms" className="hover:underline">Terms</a>
            <span>•</span>
            <a href="/privacy" className="hover:underline">Privacy</a>
            <span>•</span>
            <a href="/status" className="hover:underline">Status</a>
          </div>
        </div>
      </div>
    </footer>
        </section>
      </main>
    </div>
  );
}

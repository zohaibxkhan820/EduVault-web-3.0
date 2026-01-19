// src/pages/hec.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";

import Whitelist from "./whitelist";
import {
  getContract,
  getSigner,
  setActiveContractAddress,
  getActiveContractAddress,
} from "../web3/contract";

// ✅ ABI/bytecode
import EduVaultArtifact from "../abi/EduVault.json";

const PROFILE_KEY = "HEC_PROFILE_V1";

// --- helper: try to extract a 0x address from any pasted text ---
function extractAddressFromText(text) {
  if (!text) return null;
  const m = text.match(/0x[a-fA-F0-9]{40}/);
  return m ? m[0] : null;
}

export default function HEC() {
  const navigate = useNavigate();

  // ───────────────── Sidebar toggle ─────────────────
  const [active, setActive] = useState("dashboard"); // 'dashboard' | 'whitelist' | 'issued' | 'settings' | 'view' | 'profile'

  // ───────────────── Owner / status ────────────────
  const [owner, setOwner] = useState("");
  const [me, setMe] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [status, setStatus] = useState("");

  // ─────────────── Smart-contract controls ─────────
  const [activeContractAddr, setActiveContractAddr] = useState("");
  const [deploying, setDeploying] = useState(false);
  const [scStatus, setScStatus] = useState("");
  const [justDeployedAddr, setJustDeployedAddr] = useState("");

  // Paste area (address / code / JSON / URL)
  const [pastedContractText, setPastedContractText] = useState("");

  // ───────────────── Whitelist form ────────────────
  const [whitelistForm, setWhitelistForm] = useState({
    universityName: "",
    universityPublicKey: "",
    universityContact: "",
  });
  const handleWhitelistFormChange = (e) => {
    const { name, value } = e.target;
    setWhitelistForm((p) => ({ ...p, [name]: value }));
  };

  // ───────────────── Overlay list ───────────────────
  const [universities, setUniversities] = useState([]); // [{address,name,contact,isWhitelisted}]
  const [showWhitelist, setShowWhitelist] = useState(false);
  const [whitelistSearch, setWhitelistSearch] = useState("");
  const [whitelistPage, setWhitelistPage] = useState(1);
  const [whitelistPageSize, setWhitelistPageSize] = useState(10);
  
  // Only whitelisted universities for the overlay - strictly filter for whitelisted only
  const universitiesWL = useMemo(
    () => universities.filter((u) => u.isWhitelisted === true),
    [universities]
  );

  // Filtered whitelisted universities based on search
  const universitiesWLFiltered = useMemo(() => {
    const q = whitelistSearch.trim().toLowerCase();
    if (!q) return universitiesWL;
    return universitiesWL.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.address?.toLowerCase().includes(q) ||
        u.contact?.toLowerCase().includes(q)
    );
  }, [universitiesWL, whitelistSearch]);

  // Pagination for whitelisted universities
  const whitelistTotalPages = Math.max(1, Math.ceil(universitiesWLFiltered.length / whitelistPageSize));
  const whitelistSafePage = Math.min(whitelistPage, whitelistTotalPages);
  const whitelistPageRows = useMemo(() => {
    const start = (whitelistSafePage - 1) * whitelistPageSize;
    return universitiesWLFiltered.slice(start, start + whitelistPageSize);
  }, [universitiesWLFiltered, whitelistPageSize, whitelistSafePage]);

  // ───────────────── Issued certs ───────────────────
  const [issued, setIssued] = useState([]); // rows from events (+ enriched)
  const [loadingIssued, setLoadingIssued] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const issuedFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return issued;
    return issued.filter(
      (r) =>
        r.student?.toLowerCase().includes(q) ||
        r.issuer?.toLowerCase().includes(q) ||
        r.encryptedCID?.toLowerCase().includes(q) ||
        r.uniNameSnapshot?.toLowerCase().includes(q) ||
        String(r.certId).includes(q)
    );
  }, [searchTerm, issued]);

  const totalPages = Math.max(1, Math.ceil(issuedFiltered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return issuedFiltered.slice(start, start + pageSize);
  }, [issuedFiltered, pageSize, safePage]);

  // ───────────────── Profile (local only) ───────────
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    password: "",
    avatarDataUrl: "",
  });

  // ───────────────── View File ──────────────────────
  const [viewFileCID, setViewFileCID] = useState("");

  // ───────────────── Bootstrapping ──────────────────
  useEffect(() => {
    (async () => {
      try {
        const c = await getContract();
        const o = await c.owner();
        const s = await getSigner();
        const my = await s.getAddress();
        setOwner(o);
        setMe(my);
        setIsOwner(o.toLowerCase() === my.toLowerCase());
        setActiveContractAddr(getActiveContractAddress());
        setStatus("Loaded.");
      } catch (e) {
        console.error(e);
        setStatus("Failed to connect wallet/contract. Check console.");
      }
    })();

    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) setProfile(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  // ───────── Smart Contract: Deploy & /or Activate ─────────
  async function handleDeployNewVersion() {
    try {
      if (!isOwner) return alert("Only the HEC owner can deploy or activate a new version.");
      setDeploying(true);

      // If an address is present in pasted box, just activate it (no deploy)
      const extracted = extractAddressFromText(pastedContractText);
      if (extracted && ethers.utils.isAddress(extracted)) {
        setScStatus("Using pasted contract address (no deploy) …");
        setActiveContractAddress(extracted);
        setActiveContractAddr(extracted);
        setJustDeployedAddr(extracted);
        setScStatus(`Activated ✅ ${extracted}`);
        alert(`Activated new contract address (no deploy):\n${extracted}`);
        return;
      }

      // Otherwise deploy
      setScStatus("Deploying new EduVault… please confirm in MetaMask.");
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();

      const factory = new ethers.ContractFactory(
        EduVaultArtifact.abi,
        EduVaultArtifact.bytecode,
        signer
      );
      const contract = await factory.deploy();
      setScStatus("Waiting for deployment tx to be mined…");
      await contract.deployed();

      setJustDeployedAddr(contract.address);
      setScStatus(`Deployed ✅ at ${contract.address}`);

      // Auto-activate
      setActiveContractAddress(contract.address);
      setActiveContractAddr(contract.address);
      alert(`New EduVault deployed and activated:\n${contract.address}`);
    } catch (e) {
      console.error(e);
      setScStatus(e?.error?.message || e?.message || "Deploy/Activate failed");
      alert(e?.error?.message || e?.message || "Deploy/Activate failed");
    } finally {
      setDeploying(false);
    }
  }

  function handleActivateAddress(addr) {
    if (!ethers.utils.isAddress(addr)) {
      alert("Enter a valid contract address (0x…).");
      return;
    }
    setActiveContractAddress(addr);
    setActiveContractAddr(addr);
    alert(`Active contract set to:\n${addr}\n\nAll pages will use this address.`);
  }

  async function handleCopy(text, msg = "Copied!") {
    try {
      await navigator.clipboard.writeText(text);
      alert(msg);
    } catch {
      alert(text);
    }
  }

  // ───────────────── Contract helpers ───────────────
  const handleAddUniversity = async () => {
    try {
      if (!isOwner) return alert("Only the HEC owner can add universities.");
      const { universityPublicKey, universityName, universityContact } = whitelistForm;
      if (!ethers.utils.isAddress(universityPublicKey))
        return alert("Enter a valid university public address (0x…).");
      if (!universityName.trim()) return alert("Enter a university name.");
      if (!universityContact.trim()) return alert("Enter a contact number.");

      // Ensure Add does NOT update existing
      const c = await getContract();
      setStatus("Checking whitelist…");
      const exists = await c.isWhitelisted(universityPublicKey);
      if (exists) {
        setStatus("Wallet already whitelisted. Use 'Update' instead.");
        alert("Wallet already whitelisted. Use 'Update University' instead.");
        return;
      }

      setStatus("Adding university on-chain…");
      const tx = await c.addUniversity(universityPublicKey, universityName, universityContact);
      await tx.wait();

      // Add to local whitelist list
      setUniversities((prev) => {
        const addr = universityPublicKey.toLowerCase();
        const next = prev.filter((u) => u.address.toLowerCase() !== addr);
        next.push({
          address: universityPublicKey,
          name: universityName,
          contact: universityContact,
          isWhitelisted: true,
        });
        return next;
      });

      setWhitelistForm({ universityName: "", universityPublicKey: "", universityContact: "" });
      setStatus(`Added ✅ Tx: ${tx.hash}`);
      alert("University added ✅");
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || "Add failed";
      setStatus(msg);
      alert(msg);
    }
  };

  const handleUpdateUniversity = async () => {
    try {
      if (!isOwner) return alert("Only the HEC owner can update universities.");
      const { universityPublicKey, universityName, universityContact } = whitelistForm;
      if (!ethers.utils.isAddress(universityPublicKey))
        return alert("Enter a valid university public address (0x…).");
      if (!universityName.trim()) return alert("Enter a university name.");
      if (!universityContact.trim()) return alert("Enter a contact number.");

      const c = await getContract();
      setStatus("Checking whitelist…");
      const exists = await c.isWhitelisted(universityPublicKey);
      if (!exists) {
        setStatus("Wallet not found on whitelist. Use 'Add' first.");
        alert("Wallet not found on whitelist. Use 'Add University' first.");
        return;
      }

      // Prefer on-chain update function if it exists; fallback to remove+add
      let tx;
      try {
        if (typeof c.updateUniversity === "function") {
          setStatus("Updating university on-chain…");
          tx = await c.updateUniversity(universityPublicKey, universityName, universityContact);
        } else {
          setStatus("updateUniversity not found. Performing remove+add…");
          await (await c.removeUniversity(universityPublicKey)).wait();
          tx = await c.addUniversity(universityPublicKey, universityName, universityContact);
        }
      } catch {
        // Some providers don't expose function presence—retry optimistic update, then fallback.
        try {
          setStatus("Attempting update (optimistic) …");
          tx = await c.updateUniversity(universityPublicKey, universityName, universityContact);
        } catch {
          setStatus("Falling back to remove+add…");
          await (await c.removeUniversity(universityPublicKey)).wait();
          tx = await c.addUniversity(universityPublicKey, universityName, universityContact);
        }
      }
      await tx.wait();

      const addr = universityPublicKey.toLowerCase();
      setUniversities((prev) =>
        prev.map((u) =>
          u.address.toLowerCase() === addr
            ? { ...u, name: universityName, contact: universityContact, isWhitelisted: true }
            : u
        )
      );

      setWhitelistForm({ universityName: "", universityPublicKey: "", universityContact: "" });
      setStatus(`Updated ✅ Tx: ${tx.hash}`);
      alert("University updated ✅");
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || "Update failed";
      setStatus(msg);
      alert(msg);
    }
  };

  const handleRemoveUniversity = async () => {
    try {
      if (!isOwner) return alert("Only the HEC owner can remove universities.");
      const { universityPublicKey } = whitelistForm;
      if (!ethers.utils.isAddress(universityPublicKey))
        return alert("Enter a valid university public address (0x…).");
      if (!confirm("Remove this university from the whitelist?")) return;

      setStatus("Removing university on-chain…");
      const c = await getContract();
      const tx = await c.removeUniversity(universityPublicKey);
      await tx.wait();

      // Remove from UI list
      const addr = universityPublicKey.toLowerCase();
      setUniversities((prev) => prev.filter((u) => u.address.toLowerCase() !== addr));

      setWhitelistForm({ universityName: "", universityPublicKey: "", universityContact: "" });
      setStatus(`Removed ✅ Tx: ${tx.hash}`);
      alert("University removed ✅");
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || "Remove failed";
      setStatus(msg);
      alert(msg);
    }
  };

  const handleCheckUniversity = async () => {
    try {
      const { universityPublicKey } = whitelistForm;
      if (!ethers.utils.isAddress(universityPublicKey))
        return alert("Enter a valid university public address (0x…).");
      setStatus("Checking whitelist…");
      const c = await getContract();

      const isWL = await c.isWhitelisted(universityPublicKey);

      // Try preferred getter; fallback to direct mapping
      let name = "", contact = "";
      try {
        if (typeof c.getUniversityInfoOf === "function") {
          const info = await c.getUniversityInfoOf(universityPublicKey);
          name = info?.[0] ?? info?.name ?? "";
          contact = info?.[1] ?? info?.contact ?? "";
        } else {
          const res = await c.universities(universityPublicKey);
          // UniversityInfo {bool isWhitelisted; string name; string contact}
          name = String(res?.[1] ?? "");
          contact = String(res?.[2] ?? "");
        }
      } catch {}

      const addr = universityPublicKey.toLowerCase();
      setUniversities((prev) => {
        const row = {
          address: universityPublicKey,
          name: name || whitelistForm.universityName || "",
          contact: contact || whitelistForm.universityContact || "",
          isWhitelisted: Boolean(isWL), // Strictly use on-chain whitelist status
        };
        const exists = prev.find((u) => u.address.toLowerCase() === addr);
        
        // If not whitelisted, remove from list or mark as not whitelisted
        if (!isWL) {
          return prev.filter((u) => u.address.toLowerCase() !== addr);
        }
        
        return exists
          ? prev.map((u) => (u.address.toLowerCase() === addr ? row : u))
          : [...prev, row];
      });

      setStatus(isWL ? `Whitelisted ✅ Name: ${name || "(none)"}` : "Address is NOT whitelisted ❌");
      alert(
        isWL
          ? `Whitelisted ✅\nName: ${name || "(none)"}\nContact: ${contact || "(none)"}`
          : "Not whitelisted ❌"
      );
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || "Check failed";
      setStatus(msg);
      alert(msg);
    }
  };

  async function loadIssuedCertificates() {
    try {
      setLoadingIssued(true);
      setStatus("Loading issued certificate records from chain…");

      const c = await getContract();
      const logs = await c.queryFilter(c.filters.CredentialStored(), 0, "latest");
      const s = await getSigner();
      const provider = s.provider;

      const uniq = new Map();
      const rows = await Promise.all(
        logs.map(async (log) => {
          const { student, issuer, certId, encryptedCID } = log.args;
          let time = 0;
          try {
            const blk = await provider.getBlock(log.blockNumber);
            time = blk?.timestamp ? Number(blk.timestamp) : 0;
          } catch {}

          let uniNameSnapshot = "";
          let uniContactCurrent = "";
          let isWhitelisted = null;

          // Optional helper (if your contract added it)
          try {
            if (typeof c.getCredentialWithIssuerName === "function") {
              const detail = await c.getCredentialWithIssuerName(student, certId);
              uniNameSnapshot = String(detail?.[4] ?? "");
            }
          } catch {}

          try {
            // Current issuer info (fallback to mapping)
            if (typeof c.getUniversityInfoOf === "function") {
              const info = await c.getUniversityInfoOf(issuer);
              isWhitelisted = Boolean(info?.[2]);
              uniContactCurrent = String(info?.[1] ?? "");
            } else {
              const u = await c.universities(issuer);
              isWhitelisted = Boolean(u?.[0]);
              uniContactCurrent = String(u?.[2] ?? "");
            }
          } catch {}

          uniq.set(issuer.toLowerCase(), {
            address: issuer,
            name: uniNameSnapshot,
            contact: uniContactCurrent,
            isWhitelisted,
          });

          return {
            tx: log.transactionHash,
            blockNumber: log.blockNumber,
            time,
            student,
            issuer,
            certId: Number(certId),
            encryptedCID,
            uniNameSnapshot,
            uniContactCurrent,
            isWhitelisted,
          };
        })
      );

      rows.sort((a, b) => b.blockNumber - a.blockNumber);
      setIssued(rows);

      // hydrate WL list for overlay (only whitelisted will be shown)
      setUniversities((prev) => {
        const byAddr = new Map(prev.map((u) => [u.address.toLowerCase(), u]));
        for (const [addr, row] of uniq) {
          byAddr.set(addr, { ...(byAddr.get(addr) || {}), ...row });
        }
        return Array.from(byAddr.values());
      });

      setStatus(`Loaded ${rows.length} record(s).`);
      setPage(1);
    } catch (e) {
      console.error(e);
      setStatus("Failed to load issued certificates from chain.");
    } finally {
      setLoadingIssued(false);
    }
  }

  // ───────────────── Overlay handlers ───────────────
  const handleViewList = async () => {
    // Fetch ALL whitelisted universities from blockchain before showing overlay
    try {
      setStatus("Loading whitelisted universities from blockchain...");
      const c = await getContract();
      
      // Collect all unique addresses from events AND from the universities list
      const allAddresses = new Set();
      
      // Get addresses from issued certificates
      try {
        const logs = await c.queryFilter(c.filters.CredentialStored(), 0, "latest");
        logs.forEach(log => {
          allAddresses.add(log.args.issuer);
        });
      } catch (err) {
        console.error("Error fetching credential logs:", err);
      }
      
      // Add addresses from current universities state
      universities.forEach(uni => {
        if (uni.address) allAddresses.add(uni.address);
      });
      
      // Try to get addresses from UniversityAdded events if available
      try {
        const addedLogs = await c.queryFilter(c.filters.UniversityAdded?.(), 0, "latest");
        if (addedLogs && addedLogs.length > 0) {
          addedLogs.forEach(log => {
            allAddresses.add(log.args.universityAddress || log.args[0]);
          });
        }
      } catch (err) {
        // Event might not exist, continue
      }
      
      // Check each unique address's whitelist status
      const whitelistedUniversities = [];
      for (const issuerAddress of allAddresses) {
        try {
          const isWL = await c.isWhitelisted(issuerAddress);
          if (isWL) {
            let name = "", contact = "";
            try {
              if (typeof c.getUniversityInfoOf === "function") {
                const info = await c.getUniversityInfoOf(issuerAddress);
                name = info?.[0] ?? info?.name ?? "";
                contact = info?.[1] ?? info?.contact ?? "";
              } else {
                const res = await c.universities(issuerAddress);
                name = String(res?.[1] ?? "");
                contact = String(res?.[2] ?? "");
              }
            } catch {}
            
            // Include even if name is empty (will show address)
            whitelistedUniversities.push({
              address: issuerAddress,
              name: name || "Unknown University",
              contact: contact,
              isWhitelisted: true,
            });
          }
        } catch (err) {
          console.error(`Error checking ${issuerAddress}:`, err);
        }
      }
      
      // Update universities list with whitelisted ones
      setUniversities(prev => {
        const byAddr = new Map();
        
        // Keep existing universities
        prev.forEach(u => {
          byAddr.set(u.address.toLowerCase(), u);
        });
        
        // Add/update whitelisted universities
        whitelistedUniversities.forEach(uni => {
          const existing = byAddr.get(uni.address.toLowerCase());
          if (existing) {
            byAddr.set(uni.address.toLowerCase(), {
              ...existing,
              ...uni,
              isWhitelisted: true,
            });
          } else {
            byAddr.set(uni.address.toLowerCase(), uni);
          }
        });
        
        return Array.from(byAddr.values());
      });
      
      setStatus(`Found ${whitelistedUniversities.length} whitelisted universities.`);
      setWhitelistSearch("");
      setWhitelistPage(1);
      setShowWhitelist(true);
    } catch (e) {
      console.error(e);
      setStatus("Failed to load whitelisted universities.");
      alert("Failed to load whitelisted universities from blockchain.");
    }
  };
  const handleCloseOverlay = () => {
    setShowWhitelist(false);
    setWhitelistSearch("");
    setWhitelistPage(1);
  };

  // Save whitelisted universities to local storage
  const handleSaveWhitelistLocal = () => {
    try {
      localStorage.setItem("EDUVAULT_WHITELIST", JSON.stringify(universitiesWL));
      alert(`Saved ${universitiesWL.length} whitelisted universities to local storage.`);
    } catch (e) {
      console.error(e);
      alert("Failed to save to local storage.");
    }
  };

  // Export whitelisted universities as JSON
  const handleExportWhitelistJSON = () => {
    try {
      const dataStr = JSON.stringify(universitiesWL, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `whitelisted_universities_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      alert("JSON file downloaded successfully.");
    } catch (e) {
      console.error(e);
      alert("Failed to export JSON.");
    }
  };

  // ───────────────── Profile helpers ────────────────
  function saveProfile() {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    alert("Profile saved (locally).");
  }
  async function onAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProfile((p) => ({ ...p, avatarDataUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  }

  // ───────────────── UI blocks ──────────────────────
  const SectionHeader = ({ children }) => (
    <div className="mb-8">
      <h1 className="text-3xl font-bold text-white mb-1">EDUVAULT 3.0</h1>
      <p className="text-sm text-gray-300">Decentralized Student Data Wallet</p>
      <div className="mt-4 text-sm bg-gray-800 text-gray-200 p-3 rounded">
        <div>
          <b>Contract Owner:</b> {owner || "…"}
        </div>
        <div>
          <b>Connected:</b> {me || "…"}
        </div>
        <div>
          <b>Access:</b>{" "}
          {isOwner ? (
            <span className="text-green-400">Owner ✅</span>
          ) : (
            <span className="text-red-400">Not Owner (switch to deployer to manage whitelist)</span>
          )}
        </div>
        {status && <div className="mt-2 text-xs opacity-80">Status: {status}</div>}
      </div>
      {children}
    </div>
  );

  return (
    <div className="min-h-screen flex relative" style={{ backgroundColor: "#0f214b" }}>
      {/* Overlay: Whitelist (ONLY whitelisted universities) */}
      {showWhitelist && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div 
            className="bg-white text-black rounded-lg relative shadow-2xl flex flex-col"
            style={{ width: "1100px", height: "700px", maxWidth: "95vw", maxHeight: "95vh" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-300">
              <h2 className="text-2xl font-bold text-gray-800">
                <span className="inline-flex items-center gap-2">
                  <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  Whitelisted Universities
                </span>
              </h2>
              <button
                onClick={handleCloseOverlay}
                className="text-gray-500 hover:text-red-600 font-bold text-2xl transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-gray-200">
              <input
                type="text"
                placeholder="Search by name, address, or contact..."
                value={whitelistSearch}
                onChange={(e) => {
                  setWhitelistSearch(e.target.value);
                  setWhitelistPage(1);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Content Area - Table */}
            <div className="flex-1 overflow-auto">
              {universitiesWLFiltered.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500 text-lg">
                    {whitelistSearch ? "No universities match your search." : "No whitelisted universities found."}
                  </p>
                </div>
              ) : (
                <table className="w-full text-sm border-collapse">
                  <thead className="sticky top-0 bg-gray-100 z-10">
                    <tr>
                      <th className="py-3 px-4 text-left border-b-2 border-gray-300 font-semibold">#</th>
                      <th className="py-3 px-4 text-left border-b-2 border-gray-300 font-semibold">Status</th>
                      <th className="py-3 px-4 text-left border-b-2 border-gray-300 font-semibold">Name</th>
                      <th className="py-3 px-4 text-left border-b-2 border-gray-300 font-semibold">Address</th>
                      <th className="py-3 px-4 text-left border-b-2 border-gray-300 font-semibold">Contact</th>
                      <th className="py-3 px-4 text-center border-b-2 border-gray-300 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {whitelistPageRows.map((uni, idx) => (
                      <tr key={uni.address} className="border-b border-gray-200 hover:bg-green-50 transition-colors">
                        <td className="py-3 px-4">{(whitelistSafePage - 1) * whitelistPageSize + idx + 1}</td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                            </svg>
                            Whitelisted
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium">{uni.name || "—"}</td>
                        <td className="py-3 px-4 font-mono text-xs break-all max-w-xs">{uni.address}</td>
                        <td className="py-3 px-4">{uni.contact || "—"}</td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleCopy(uni.address, "Address copied!")}
                            className="bg-gray-700 hover:bg-gray-600 text-white text-xs px-3 py-1 rounded transition-colors"
                            title="Copy Address"
                          >
                            Copy Address
                          </button>
                        </td>
                      </tr>
                    ))}
                    {/* Fill empty rows to maintain 10 rows per page */}
                    {Array.from({ length: Math.max(0, whitelistPageSize - whitelistPageRows.length) }).map((_, idx) => (
                      <tr key={`empty-${idx}`} className="border-b border-gray-200">
                        <td className="py-3 px-4 text-gray-300">—</td>
                        <td className="py-3 px-4 text-gray-300">—</td>
                        <td className="py-3 px-4 text-gray-300">—</td>
                        <td className="py-3 px-4 text-gray-300">—</td>
                        <td className="py-3 px-4 text-gray-300">—</td>
                        <td className="py-3 px-4 text-gray-300">—</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Footer with Pagination and Action Buttons */}
            <div className="border-t border-gray-300 bg-gray-50 p-4">
              {/* Pagination Controls */}
              {universitiesWLFiltered.length > 0 && (
                <div className="mb-3 flex items-center justify-center gap-2">
                  <button
                    onClick={() => setWhitelistPage((p) => Math.max(1, p - 1))}
                    disabled={whitelistSafePage <= 1}
                    className="px-3 py-1 rounded bg-gray-700 text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600"
                  >
                    Prev
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {whitelistSafePage} of {whitelistTotalPages}
                  </span>
                  <button
                    onClick={() => setWhitelistPage((p) => Math.min(whitelistTotalPages, p + 1))}
                    disabled={whitelistSafePage >= whitelistTotalPages}
                    className="px-3 py-1 rounded bg-gray-700 text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600"
                  >
                    Next
                  </button>
                  <button
                    onClick={() => setWhitelistPageSize((s) => s + 10)}
                    className="ml-3 px-3 py-1 rounded bg-blue-600 text-white text-sm hover:bg-blue-700"
                  >
                    Show More (+10)
                  </button>
                </div>
              )}
              
              {/* Bottom Info and Action Buttons */}
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-600">
                  {whitelistSearch ? (
                    <>
                      Showing {universitiesWLFiltered.length} of {universitiesWL.length} whitelisted universities
                    </>
                  ) : (
                    <>
                      Total: <span className="font-semibold">{universitiesWL.length}</span> whitelisted universities
                    </>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleExportWhitelistJSON}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
                    title="Export as JSON file"
                  >
                    Export JSON
                  </button>
                  <button
                    onClick={handleSaveWhitelistLocal}
                    className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
                    title="Save to browser local storage"
                  >
                    Save Local
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <div className="w-64 bg-gray-900 p-4 text-white flex flex-col">
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-2">HEC Portal</h2>
          {[
            ["dashboard", "Dashboard"],
            ["whitelist", "Manage Whitelist"],
            ["issued", "Issued Certificate"],
            ["settings", "Smart Contract Setting"],
            ["view", "View File"],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setActive(k)}
              className={`w-full text-left py-2 px-4 rounded mb-1 ${
                active === k ? "bg-blue-700" : "hover:bg-gray-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Bottom-left profile button */}
        <div className="mt-auto pt-4 border-t border-gray-800">
          <button
            onClick={() => setActive("profile")}
            className="w-full flex items-center gap-3 p-2 rounded hover:bg-gray-800"
            title="Profile"
          >
            <div className="w-9 h-9 rounded-full bg-gray-700 overflow-hidden flex items-center justify-center">
              {profile.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt="avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-gray-300"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 9a3 3 0 100-6 3 3 0 000 6zM3 17a7 7 0 1114 0H3z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
            <div>
              <div className="text-sm font-medium">{profile.name || "Profile"}</div>
              <div className="text-xs text-white/70">{profile.email || "Update your info"}</div>
            </div>
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 p-8">
        <SectionHeader />

        {/* Manage Whitelist */}
        {active === "whitelist" && (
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

                <div>
                  <label className="block text-white mb-2">University Contact</label>
                  <input
                    type="text"
                    name="universityContact"
                    value={whitelistForm.universityContact}
                    onChange={handleWhitelistFormChange}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                    placeholder="e.g., 051-xxxxxxx"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleAddUniversity}
                    className="bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded"
                  >
                    ADD
                  </button>
                  <button
                    onClick={handleUpdateUniversity}
                    className="bg-amber-500 hover:bg-amber-600 text-white py-2 px-4 rounded"
                  >
                    Update
                  </button>
                  <button
                    onClick={handleRemoveUniversity}
                    className="bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded"
                  >
                    Remove
                  </button>
                  <button
                    onClick={handleCheckUniversity}
                    className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded"
                  >
                    Check
                  </button>
                  <button
                    onClick={handleViewList}
                    className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded ml-auto"
                  >
                    VIEW LIST
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Issued Certificates */}
        {active === "issued" && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Issued Certificate</h2>
              <div className="flex gap-2">
                <button
                  onClick={loadIssuedCertificates}
                  className="bg-sky-600 hover:bg-sky-500 text-white py-2 px-4 rounded disabled:opacity-50"
                  disabled={loadingIssued}
                >
                  {loadingIssued ? "Loading…" : "Load / Refresh"}
                </button>
              </div>
            </div>

            <div className="mb-4">
              <input
                type="text"
                placeholder="Search by student / issuer / CID / certId…"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="w-full p-2 rounded bg-gray-700 text-white"
              />
            </div>

            <div className="bg-gray-800 rounded overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-700">
                    <th className="py-2 px-3 text-left text-white">Time</th>
                    <th className="py-2 px-3 text-left text-white">Student</th>
                    <th className="py-2 px-3 text-left text-white">Issuer</th>
                    <th className="py-2 px-3 text-left text-white">University (snapshot)</th>
                    <th className="py-2 px-3 text-left text-white">certId</th>
                    <th className="py-2 px-3 text-left text-white">Encrypted CID</th>
                    <th className="py-2 px-3 text-left text-white">Tx</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-4 px-3 text-white/70">
                        No records to show.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((r, i) => (
                      <tr key={`${r.tx}-${i}`} className="border-t border-gray-700">
                        <td className="py-2 px-3 text-white/90">
                          {r.time ? new Date(r.time * 1000).toLocaleString() : "—"}
                        </td>
                        <td className="py-2 px-3 font-mono break-all text-white">{r.student}</td>
                        <td className="py-2 px-3 font-mono break-all text-white">
                          {r.issuer}
                          {r.isWhitelisted === true && (
                            <span className="ml-2 text-green-400 text-xs">Whitelisted</span>
                          )}
                          {r.isWhitelisted === false && (
                            <span className="ml-2 text-red-400 text-xs">Not WL</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-white">
                          {r.uniNameSnapshot || "(unknown)"}
                          {r.uniContactCurrent ? ` — ${r.uniContactCurrent}` : ""}
                        </td>
                        <td className="py-2 px-3 text-white">{r.certId}</td>
                        <td className="py-2 px-3 font-mono break-all text-white">{r.encryptedCID}</td>
                        <td className="py-2 px-3 font-mono break-all text-white/80">{r.tx}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination + Show More */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                className="px-3 py-1 rounded bg-gray-700 text-white disabled:opacity-50"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                const isActive = p === safePage;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`px-3 py-1 rounded ${
                      isActive ? "bg-blue-600 text-white" : "bg-gray-700 text-white hover:bg-gray-600"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                className="px-3 py-1 rounded bg-gray-700 text-white disabled:opacity-50"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
              <button
                className="ml-3 px-3 py-1 rounded bg-emerald-600 text-white"
                onClick={() => setPageSize((s) => s + 10)}
              >
                Show more (+10)
              </button>
              <span className="text-white/70 text-sm ml-2">
                Showing {Math.min(issuedFiltered.length, safePage * pageSize)} of {issuedFiltered.length}
              </span>
            </div>
          </div>
        )}

        {/* Smart Contract Setting (Deploy + set active) */}
        {active === "settings" && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-4">Smart Contract Setting</h2>

            <div className="bg-gray-800 p-6 rounded space-y-4">
              {/* Active & current info */}
              <div className="text-sm bg-gray-900/60 border border-gray-700 rounded p-3">
                <div className="text-gray-300">
                  <b>Active Contract (used by app):</b>{" "}
                  <span className="font-mono break-all">{activeContractAddr || "—"}</span>
                </div>
                <div className="mt-1">
                  <button
                    onClick={() => activeContractAddr && handleCopy(activeContractAddr)}
                    className="text-xs bg-gray-700 hover:bg-gray-600 text-white px-2 py-1 rounded"
                  >
                    Copy Active Address
                  </button>
                </div>
              </div>

              {/* Paste box for address / code / JSON */}
              <div className="border border-sky-700 rounded p-4 bg-sky-900/20">
                <div className="text-white font-semibold mb-2">
                  Paste Contract (address / Solidity code / ABI JSON / Etherscan URL)
                </div>
                <textarea
                  rows={5}
                  placeholder="Paste here… If an 0x address is present, clicking Deploy below will just activate it (no deploy)."
                  value={pastedContractText}
                  onChange={(e) => setPastedContractText(e.target.value)}
                  className="w-full rounded bg-gray-700 text-white p-2 font-mono"
                />
                <div className="text-xs text-white/70 mt-2">
                  Tip: We'll scan the text for the first <code>0x</code> address and activate it directly.
                </div>
              </div>

              {/* Deploy or Activate from paste */}
              <div className="border border-yellow-600/40 rounded p-4 bg-yellow-500/10">
                <div className="flex items-center gap-3">
                  <div className="text-yellow-400">
                    <svg className="w-6 h-6" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M4 3h12v2H4zM4 7h12v2H4zM4 11h12v2H4zM4 15h12v2H4z" />
                    </svg>
                  </div>
                  <p className="text-white font-semibold">Deploy new Version of Smart Contract</p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={handleDeployNewVersion}
                    disabled={!isOwner || deploying}
                    className="bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-2 rounded disabled:opacity-50"
                  >
                    {deploying ? "Working…" : "Deploy New Contract"}
                  </button>

                  {justDeployedAddr && (
                    <>
                      <button
                        onClick={() => handleCopy(justDeployedAddr, "Address copied")}
                        className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded"
                      >
                        Copy New Address
                      </button>
                      <button
                        onClick={() => handleActivateAddress(justDeployedAddr)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded"
                        title="Make the app use the new contract address"
                      >
                        Set As Active
                      </button>
                    </>
                  )}
                </div>

                {scStatus && <div className="text-sm text-yellow-200 mt-2">{scStatus}</div>}
              </div>

              {/* Manual switch / paste existing address */}
              <div className="border border-slate-700 rounded p-4 bg-slate-900/40">
                <div className="text-white font-semibold mb-2">Switch to Existing Address</div>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="addr-input"
                    type="text"
                    placeholder="0x… (paste a deployed EduVault address)"
                    className="flex-1 min-w-[320px] bg-gray-700 text-white rounded px-3 py-2"
                  />
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => {
                      const el = document.getElementById("addr-input");
                      if (el && el.value) handleActivateAddress(el.value.trim());
                    }}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
                  >
                    Use This Address
                  </button>
                  <button
                    onClick={() => {
                      const el = document.getElementById("addr-input");
                      const extracted = extractAddressFromText(el?.value || "");
                      if (extracted) handleActivateAddress(extracted);
                      else alert("No 0x address found.");
                    }}
                    className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded"
                  >
                    Extract & Use Address
                  </button>
                </div>
                <div className="text-xs text-gray-400 mt-2">
                  Tip: you can revert to the default by clearing browser storage key{" "}
                  <code>EDUVAULT_ACTIVE_ADDRESS</code>.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View File */}
        {active === "view" && (
          <div>
            <h2 className="text-xl font-bold text-white mb-4">View file</h2>
            <div className="bg-gray-800 p-6 rounded">
              <div className="space-y-4">
                <div>
                  <label className="block text-white mb-2">CID</label>
                  <input
                    type="text"
                    value={viewFileCID}
                    onChange={(e) => setViewFileCID(e.target.value)}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>

                <div>
                  <button
                    onClick={() =>
                      navigate(`/view_file?cid=${encodeURIComponent(viewFileCID.trim())}`)
                    }
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded"
                  >
                    View File
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Profile */}
        {active === "profile" && (
          <div className="mb-12">
            <h2 className="text-xl font-bold text-white mb-4">Profile</h2>
            <div className="bg-gray-800 p-6 rounded grid md:grid-cols-3 gap-6">
              <div className="col-span-1">
                <div className="w-32 h-32 rounded-full bg-gray-700 overflow-hidden">
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt="avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/60">
                      No photo
                    </div>
                  )}
                </div>
                <label className="mt-3 inline-block bg-gray-700 hover:bg-gray-600 text-white text-sm px-3 py-1 rounded cursor-pointer">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onAvatarChange}
                  />
                </label>
              </div>
              <div className="col-span-2 space-y-3">
                <div>
                  <label className="block text-white mb-1 text-sm">Name</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white mb-1 text-sm">Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white mb-1 text-sm">Password</label>
                  <input
                    type="password"
                    value={profile.password}
                    onChange={(e) => setProfile((p) => ({ ...p, password: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>
                <div className="pt-2">
                  <button
                    onClick={saveProfile}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
                  >
                    Save Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
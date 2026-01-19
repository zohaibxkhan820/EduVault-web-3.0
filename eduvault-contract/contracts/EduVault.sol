// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @title EduVault (multi-credential) - Safe Add/Update + Issuer Name Snapshot
/// @notice HEC whitelists universities; whitelisted universities can store signed,
///         EIP-712 verified credentials for students. Each student can hold MANY
///         credentials (BS, MS, PhD, etc.).
contract EduVault {
    using ECDSA for bytes32;

    // ------------------------------------------------------------------------
    // Ownership / Roles
    // ------------------------------------------------------------------------
    address public owner;

    modifier onlyOwner() {
        require(msg.sender == owner, "Only HEC can perform this action");
        _;
    }

    struct UniversityInfo {
        bool   isWhitelisted;
        string name;
        string contact;
    }

    // uni wallet => info
    mapping(address => UniversityInfo) public universities;

    modifier onlyWhitelisted() {
        require(universities[msg.sender].isWhitelisted, "Not an authorized university");
        _;
    }

    // ------------------------------------------------------------------------
    // EIP-712
    // ------------------------------------------------------------------------
    // Domain: must match frontend `name` / `version` / `verifyingContract` / chainId
    bytes32 private immutable _DOMAIN_SEPARATOR;
    bytes32 private constant _EIP712_DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");

    // You sign this struct: Credential(address student,string encryptedCID)
    bytes32 private constant TYPEHASH =
        keccak256("Credential(address student,string encryptedCID)");

    function DOMAIN_SEPARATOR() external view returns (bytes32) {
        return _DOMAIN_SEPARATOR;
    }

    // ------------------------------------------------------------------------
    // Credential storage (multi-cert)
    // ------------------------------------------------------------------------
    struct Credential {
        string  encryptedCID;       // UI-provided "enc:<cid>:<student>" or similar
        address issuer;             // university wallet (at issuance)
        bytes   signature;          // EIP-712 signature by issuer
        uint64  issuedAt;           // timestamp
        string  issuerNameSnapshot; // <-- NEW: issuer name frozen at issuance
    }

    // student => list of credentials
    mapping(address => Credential[]) private _credentials;

    event CredentialStored(
        address indexed student,
        address indexed issuer,
        uint256 indexed certId,
        string encryptedCID
    );

    event UniversityAdded(address indexed wallet, string name, string contact);
    event UniversityUpdated(address indexed wallet, string name, string contact);
    event UniversityRemoved(address indexed wallet);

    // ------------------------------------------------------------------------
    // Constructor
    // ------------------------------------------------------------------------
    constructor() {
        owner = msg.sender;

        _DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                _EIP712_DOMAIN_TYPEHASH,
                keccak256(bytes("EduVaultStorage")), // NAME  (keep in sync with frontend)
                keccak256(bytes("1")),               // VERSION
                block.chainid,
                address(this)
            )
        );
    }

    // ------------------------------------------------------------------------
    // HEC admin (whitelist) functions
    // ------------------------------------------------------------------------

    /// @notice Add a brand-new university. Reverts if already whitelisted.
    function addUniversity(address universityAddress, string memory name, string memory contact)
        external
        onlyOwner
    {
        require(universityAddress != address(0), "Invalid university address");
        require(!universities[universityAddress].isWhitelisted, "University already whitelisted");
        universities[universityAddress] = UniversityInfo(true, name, contact);
        emit UniversityAdded(universityAddress, name, contact);
    }

    /// @notice Update name/contact of an already-whitelisted university.
    function updateUniversity(address universityAddress, string calldata newName, string calldata newContact)
        external
        onlyOwner
    {
        UniversityInfo storage info = universities[universityAddress];
        require(info.isWhitelisted, "University not whitelisted");
        info.name = newName;
        info.contact = newContact;
        emit UniversityUpdated(universityAddress, newName, newContact);
    }

    function removeUniversity(address universityAddress) external onlyOwner {
        require(universities[universityAddress].isWhitelisted, "University not whitelisted");
        delete universities[universityAddress];
        emit UniversityRemoved(universityAddress);
    }

    /// @notice Legacy-compatible "add if not exists" (kept for parity with your old API).
    function storeUniversityInfo(address universityAddress, string calldata name, string calldata contact)
        external
        onlyOwner
    {
        require(universityAddress != address(0), "Invalid university address");
        require(!universities[universityAddress].isWhitelisted, "University already whitelisted");
        universities[universityAddress] = UniversityInfo(true, name, contact);
        emit UniversityAdded(universityAddress, name, contact);
    }

    /// Remove a specific credential (by index) for a student (admin cleanup)
    function removeStudentCredential(address student, uint256 certId) external onlyOwner {
        uint256 n = _credentials[student].length;
        require(certId < n, "Invalid certId");
        // swap-remove to keep array compact
        if (certId != n - 1) {
            _credentials[student][certId] = _credentials[student][n - 1];
        }
        _credentials[student].pop();
    }

    // ------------------------------------------------------------------------
    // University actions
    // ------------------------------------------------------------------------
    /// @notice Store a new credential for `student`, verified via EIP-712 signature.
    /// Returns its index (certId) in the student's credential array.
    function storeEncryptedCID(
        address student,
        string calldata encryptedCID,
        bytes   calldata signature
    )
        external
        onlyWhitelisted
        returns (uint256 certId)
    {
        require(student != address(0), "Invalid student address");
        require(bytes(encryptedCID).length > 0, "Encrypted CID cannot be empty");

        // Rebuild the signed digest:
        // keccak256("\x19\x01" || DOMAIN_SEPARATOR || keccak256(abi.encode(TYPEHASH, student, keccak256(bytes(encryptedCID)))))
        bytes32 structHash = keccak256(abi.encode(TYPEHASH, student, keccak256(bytes(encryptedCID))));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", _DOMAIN_SEPARATOR, structHash));

        // The signer MUST be the university (msg.sender) for the tx to succeed.
        address signer = digest.recover(signature);
        require(signer == msg.sender, "Signature does not match university");

        // Snapshot issuer name at issuance to avoid future "rename" side-effects
        string memory nameSnapshot = universities[msg.sender].name;

        Credential memory c = Credential({
            encryptedCID:       encryptedCID,
            issuer:             msg.sender,
            signature:          signature,
            issuedAt:           uint64(block.timestamp),
            issuerNameSnapshot: nameSnapshot
        });

        _credentials[student].push(c);
        certId = _credentials[student].length - 1;

        emit CredentialStored(student, msg.sender, certId, encryptedCID);
    }

    // ------------------------------------------------------------------------
    // Student & public views
    // ------------------------------------------------------------------------
    function isWhitelisted(address university) external view returns (bool) {
        return universities[university].isWhitelisted;
    }

    /// @notice Get name/contact for the *caller* if it's a university.
    function getUniversityInfo() external view returns (string memory name, string memory contact) {
        UniversityInfo memory info = universities[msg.sender];
        return (info.name, info.contact);
    }

    /// @notice Get name/contact for a specific university address.
    function getUniversityInfoOf(address university) external view returns (string memory name, string memory contact, bool ok) {
        UniversityInfo memory info = universities[university];
        return (info.name, info.contact, info.isWhitelisted);
    }

    function getCredentialCount(address student) external view returns (uint256) {
        return _credentials[student].length;
    }

    /// @notice Basic accessor (by index) — unchanged signature for backward compatibility.
    function getCredential(address student, uint256 certId)
        public
        view
        returns (
            string memory encryptedCID,
            address issuer,
            bytes memory signature,
            uint64 issuedAt
        )
    {
        require(certId < _credentials[student].length, "Invalid certId");
        Credential storage c = _credentials[student][certId];
        return (c.encryptedCID, c.issuer, c.signature, c.issuedAt);
    }

    /// @notice New accessor returning the issuer name snapshot as well.
    function getCredentialWithIssuerName(address student, uint256 certId)
        external
        view
        returns (
            string memory encryptedCID,
            address issuer,
            bytes memory signature,
            uint64 issuedAt,
            string memory issuerNameSnapshot
        )
    {
        require(certId < _credentials[student].length, "Invalid certId");
        Credential storage c = _credentials[student][certId];
        return (c.encryptedCID, c.issuer, c.signature, c.issuedAt, c.issuerNameSnapshot);
    }

    /// @notice Verifier-friendly accessor (by index): returns CID + validity + issuer info (name = SNAPSHOT)
    function verifyAndGetCIDAt(address student, uint256 certId)
        external
        view
        returns (
            string memory cid,
            bool isValid,
            address issuer,
            string memory uniName,     // <- historical (snapshot) name
            string memory uniContact,  // <- current contact (for convenience)
            uint64 issuedAt
        )
    {
        require(certId < _credentials[student].length, "Invalid certId");
        Credential storage c = _credentials[student][certId];

        // Rebuild digest for verification
        bytes32 structHash = keccak256(abi.encode(TYPEHASH, student, keccak256(bytes(c.encryptedCID))));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", _DOMAIN_SEPARATOR, structHash));
        address signer = digest.recover(c.signature);
        bool signatureOk = (signer == c.issuer);

        UniversityInfo storage info = universities[c.issuer];
        bool issuerWhitelisted = info.isWhitelisted;

        cid        = c.encryptedCID;
        issuer     = c.issuer;
        uniName    = c.issuerNameSnapshot; // return the frozen (issuance-time) name
        uniContact = info.contact;         // current contact (optional convenience)
        issuedAt   = c.issuedAt;
        isValid    = signatureOk && issuerWhitelisted;
    }

    /// Convenience: latest credential of msg.sender (if any)
    function getLatestEncryptedCID()
        external
        view
        returns (string memory encryptedCID, address issuer, bytes memory signature, uint64 issuedAt)
    {
        uint256 n = _credentials[msg.sender].length;
        require(n > 0, "No credential found");
        Credential storage c = _credentials[msg.sender][n - 1];
        return (c.encryptedCID, c.issuer, c.signature, c.issuedAt);
    }

    /// Optional: verify a specific credential by index
    function verifySignature(address student, uint256 certId) external view returns (bool) {
        require(certId < _credentials[student].length, "Invalid certId");
        Credential storage c = _credentials[student][certId];
        bytes32 structHash = keccak256(abi.encode(TYPEHASH, student, keccak256(bytes(c.encryptedCID))));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", _DOMAIN_SEPARATOR, structHash));
        return digest.recover(c.signature) == c.issuer;
    }
}

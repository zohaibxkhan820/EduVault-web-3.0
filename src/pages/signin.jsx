import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { connectMetaMask } from "../metamask"; // Ensure this path is correct

export default function SignIn({ onLogin = () => {} }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [account, setAccount] = useState(null);  // State for the connected wallet address

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (error) setError("");  // Clear error when user types
  };

  const handleLogin = async () => {
    if (!formData.email || !formData.password) {
      setError("Email and password are required");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch('http://localhost:5000/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || data.error || 'Login failed');

      // Extract user + role robustly
      const user = data.user || {};
      const rawRole =
        (user.roleName ?? user.role ?? user.role_id ?? user.roleId ?? data.role ?? data.role_id ?? "")
          .toString()
          .trim()
          .toLowerCase();

      // Map numeric IDs (edit if your IDs differ)
      const idMap = { "1": "hec", "2": "university", "3": "verifier", "4": "student" };
      const role = idMap[rawRole] || rawRole; // supports "3" or "verifier"

      // Optional: persist for later guards
      localStorage.setItem("user", JSON.stringify({ ...user, role }));

      // If caller needs it
      onLogin?.(role);

      // Route by role (no default-to-student)
      if (role === "university") return navigate("/university_portal");
      if (role === "hec")        return navigate("/hec");
      if (role === "employer")   return navigate("/verifier");
      if (role === "student")    return navigate("/student");

      // Unknown role → fail loudly instead of misrouting
      setError("Unknown role from server. Please check your account role.");
    } catch (err) {
      // surface server or network errors
      setError(err?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

const handleMetaMaskConnect = async () => {
  const address = await connectMetaMask();
  if (address) {
    setAccount(address);
    console.log("Wallet connected:", address);
  }
};



  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: "#1a2c5b" }}
    >
      <div className="w-full max-w-md bg-gray-800 rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-1">
            Welcome Back to Your
          </h1>
          <h1 className="text-2xl font-bold text-white mb-6">Decentralized</h1>
          <h1 className="text-2xl font-bold text-white">Credentials</h1>
        </div>

        {error && (
          <div className="bg-red-500 text-white p-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-white mb-2">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full p-3 rounded bg-gray-700 text-white"
              placeholder="example: student@gmail.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-white mb-2">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full p-3 rounded bg-gray-700 text-white"
              placeholder="any password
              "
            />
          </div>

          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <label
                htmlFor="rememberMe"
                className="text-white flex items-center cursor-pointer"
              >
                <input
                  type="checkbox"
                  id="rememberMe"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="mr-2"
                />
                <span>Remember Me</span>
              </label>
            </div>

            <a href="#" className="text-cyan-400 hover:text-cyan-300">
              Forgot Password?
            </a>
          </div>

          <button
            type="button"
            onClick={handleMetaMaskConnect}
            className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-medium py-3 px-4 rounded"
          >
            {account ? `Connected: ${account}` : "Connect Wallet"}
          </button>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full ${
              isLoading ? "bg-blue-300" : "bg-blue-500 hover:bg-blue-600"
            } text-white font-medium py-3 px-4 rounded flex justify-center items-center`}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Logging in...
              </>
            ) : (
              "Login"
            )}
          </button>

          <div className="flex justify-between items-center text-sm">
            <span className="text-white">Don't have an account?</span>
            <a href="/signup" className="text-cyan-400 hover:text-cyan-300">
              Sign Up
            </a>
          </div>

          <div className="text-center text-xs text-gray-400 pt-4">
            Secured by Ethereum + IPFS
          </div>
        </form>
      </div>
    </div>
  );
}
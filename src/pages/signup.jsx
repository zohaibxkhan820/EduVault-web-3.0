import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Signup() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rePassword, setRePassword] = useState('');
  const [role, setRole] = useState('');

  const handleSignup = async (e) => {
    e.preventDefault();

    // Basic validations
    if (!email || !password || !rePassword || !role) {
      alert('All fields are required.');
      return;
    }

    if (password !== rePassword) {
      alert('Passwords do not match.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: email.split("@")[0], // Extract name from email
          email,
          password,
          role // ✅ Send role correctly to backend
        })
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.msg || data.error || 'Signup failed');

      alert('Signup Successful!');

      // Navigate based on selected role
      switch (role.toLowerCase()) {
        case 'student':
          navigate('/student');
          break;
        case 'hec':
          navigate('/hec');
          break;
        case 'university':
          navigate('/university_portal');
          break;
        case 'employer':
          navigate('/verifier');
          break;
        default:
          alert('Unknown role selected.');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c1d4d] flex items-center justify-center">
      <div className="flex flex-col md:flex-row items-center bg-[#0c1d4d] p-10 rounded-lg shadow-lg max-w-4xl w-full">
        <div
          className="bg-gray-200 w-[280px] h-[400px] mb-6 md:mb-0 md:mr-10 rounded bg-cover bg-center"
          style={{ backgroundImage: "url('src/images/signup.jpg')" }}
        />

        <form onSubmit={handleSignup} className="flex flex-col text-white w-full max-w-md">
          <h2 className="text-xl font-bold mb-6 text-yellow-400 text-center">
            Own Your Academic Future –<br />Securely Stored, Globally Verified.
          </h2>

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-gray-800 p-2 mb-4 rounded outline-none"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-gray-800 p-2 mb-4 rounded outline-none"
          />

          <input
            type="password"
            placeholder="Re-Password"
            value={rePassword}
            onChange={(e) => setRePassword(e.target.value)}
            className="bg-gray-800 p-2 mb-4 rounded outline-none"
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="bg-gray-800 p-2 mb-4 rounded text-white appearance-none"
          >
            <option value="">Select a role</option>
            <option value="student">Student</option>
            <option value="hec">HEC</option>
            <option value="university">University</option>
            <option value="employer">Employer</option>
          </select>

          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white py-2 rounded mt-2"
          >
            Sign Up
          </button>
        </form>
      </div>
    </div>
  );
}

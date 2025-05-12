import React, { useState, useEffect } from 'react';

export default function IpfsStorage({
  show = true,
  cid = '',
  onClose = () => {},
  autoHideDuration = 10000,
}) {
  const [isVisible, setIsVisible] = useState(show);
  const [isCopied, setIsCopied] = useState(false);
  const [showCopyAlert, setShowCopyAlert] = useState(false);

  useEffect(() => {
    setIsVisible(show);

    let timer;
    if (show && autoHideDuration) {
      timer = setTimeout(() => {
        setIsVisible(false);
        onClose();
      }, autoHideDuration);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [show, autoHideDuration, onClose]);

  const handleClose = () => {
    setIsVisible(false);
    onClose();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(cid).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
      setShowCopyAlert(true);
      setTimeout(() => setShowCopyAlert(false), 3000);
    });
  };

  if (!isVisible) return null;

  return (
    <>
      <style>{customStyles}</style>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm">
        <div className="bg-blue-900 text-white p-6 rounded shadow-lg max-w-md w-full relative mx-4">
          {showCopyAlert && (
            <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-green-500 text-white py-2 px-4 rounded shadow-lg animate-fade-in-down">
              CID copied to clipboard successfully!
            </div>
          )}

          <div className="flex justify-between items-start mb-3">
            <h3 className="font-bold">Your file uploaded on IPFS successfully</h3>
            <button onClick={handleClose} className="text-white hover:text-gray-300">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div>
            <p className="text-sm text-gray-300 mb-2">Your CID for MetaData is:</p>
            <div className="flex">
              <input
                type="text"
                value={cid}
                readOnly
                className={`flex-grow py-1 px-2 rounded-l bg-gray-200 text-blue-900 text-sm ${
                  isCopied ? 'bg-green-100' : ''
                }`}
              />
              <button
                onClick={handleCopy}
                className={`px-3 py-1 rounded-r ${
                  isCopied ? 'bg-green-500' : 'bg-blue-500'
                } text-white text-sm`}
              >
                {isCopied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const customStyles = `
@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in-down {
  animation: fadeInDown 0.3s ease-out forwards;
}
`;

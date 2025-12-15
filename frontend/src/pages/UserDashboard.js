import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { toast } from 'sonner';
import { Copy, Key, Clock, CheckCircle, XCircle, ExternalLink } from 'lucide-react';

export default function UserDashboard({ user, setUser }) {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [creating, setCreating] = useState(false);
  const [availableKeys, setAvailableKeys] = useState({ DAY: 0, WEEK: 0 });

  useEffect(() => {
    fetchDashboard();
    fetchAvailableKeys();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/dashboard`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      setPurchases(data.purchases || []);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableKeys = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/keys/available-count`);
      const data = await response.json();
      setAvailableKeys(data);
    } catch (error) {
      console.error('Failed to fetch available keys');
    }
  };

  const handleCopy = (keyCode) => {
    navigator.clipboard.writeText(keyCode);
    toast.success('Key copied to clipboard!');
  };

  const createOrder = async (planType) => {
    setCreating(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/orders/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ plan_type: planType })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        if (data.payment_url) {
          window.open(data.payment_url, '_blank');
          toast.success('Payment page opened. Complete payment and return here.');
          setSelectedPlan({ orderId: data.id, planType });
        } else {
          toast.error('Failed to create payment link');
        }
      } else {
        toast.error(data.detail || 'Failed to create order');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setCreating(false);
    }
  };

  const verifyPayment = async () => {
    if (!selectedPlan) return;
    
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/orders/verify/${selectedPlan.orderId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const data = await response.json();
      
      if (data.status === 'COMPLETED') {
        toast.success('Payment verified! Your key is ready.');
        setSelectedPlan(null);
        fetchDashboard();
      } else {
        toast.info('Payment still pending. Please complete payment.');
      }
    } catch (error) {
      toast.error('Verification failed');
    }
  };

  const getTimeRemaining = (expiryDate) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diff = expiry - now;
    
    if (diff <= 0) return 'Expired';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  return (
    <div className="min-h-screen bg-obsidian">
      <Navbar user={user} setUser={setUser} />
      
      <div className="pt-24 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold mb-8 neon-glow" data-testid="dashboard-title">My Dashboard</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className={`glass p-6 card-hover ${availableKeys.DAY === 0 ? 'opacity-60' : ''}`} data-testid="purchase-day-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-neon-cyan" />
                  <h2 className="text-2xl font-bold">Day Key</h2>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${availableKeys.DAY > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {availableKeys.DAY > 0 ? `${availableKeys.DAY} Available` : 'Out of Stock'}
                </div>
              </div>
              <p className="text-3xl font-bold text-neon-purple mb-2">₹200</p>
              <p className="text-gray-400 mb-4">Valid for 24 hours</p>
              <button
                onClick={() => createOrder('DAY')}
                disabled={creating || availableKeys.DAY === 0}
                className={`w-full ${availableKeys.DAY === 0 ? 'btn-secondary cursor-not-allowed' : 'btn-primary'}`}
                data-testid="buy-day-key"
              >
                {availableKeys.DAY === 0 ? 'Out of Stock' : creating ? 'Processing...' : 'Buy Day Key'}
              </button>
            </div>
            
            <div className={`glass p-6 neon-border card-hover ${availableKeys.WEEK === 0 ? 'opacity-60' : ''}`} data-testid="purchase-week-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Key className="w-8 h-8 text-neon-purple" />
                  <h2 className="text-2xl font-bold">Week Key</h2>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${availableKeys.WEEK > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {availableKeys.WEEK > 0 ? `${availableKeys.WEEK} Available` : 'Out of Stock'}
                </div>
              </div>
              <p className="text-3xl font-bold text-neon-purple mb-2">₹700</p>
              <p className="text-gray-400 mb-4">Valid for 7 days</p>
              <button
                onClick={() => createOrder('WEEK')}
                disabled={creating || availableKeys.WEEK === 0}
                className={`w-full ${availableKeys.WEEK === 0 ? 'btn-secondary cursor-not-allowed' : 'btn-primary'}`}
                data-testid="buy-week-key"
              >
                {availableKeys.WEEK === 0 ? 'Out of Stock' : creating ? 'Processing...' : 'Buy Week Key'}
              </button>
            </div>
          </div>
          
          {selectedPlan && (
            <div className="glass-heavy p-6 mb-8 border border-neon-purple" data-testid="verify-payment-banner">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Payment Pending</h3>
                  <p className="text-gray-400">Complete payment and verify to receive your key</p>
                </div>
                <button onClick={verifyPayment} className="btn-primary" data-testid="verify-payment-button">
                  Verify Payment
                </button>
              </div>
            </div>
          )}
          
          <div className="glass-heavy p-6">
            <h2 className="text-2xl font-bold mb-6" data-testid="my-keys-title">My Keys</h2>
            
            {loading ? (
              <p className="text-gray-400">Loading...</p>
            ) : purchases.length === 0 ? (
              <p className="text-gray-400" data-testid="no-keys-message">No keys purchased yet. Buy your first key above!</p>
            ) : (
              <div className="space-y-4">
                {purchases.map((purchase, index) => (
                  <div
                    key={purchase.id}
                    className={`glass p-6 rounded-lg ${purchase.status === 'ACTIVE' ? 'border border-neon-cyan' : 'border border-gray-700'}`}
                    data-testid={`key-card-${index}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-bold">{purchase.plan_type} Key</h3>
                          {purchase.status === 'ACTIVE' ? (
                            <span className="flex items-center gap-1 bg-neon-cyan/20 text-neon-cyan px-3 py-1 rounded-full text-sm" data-testid={`status-active-${index}`}>
                              <CheckCircle className="w-4 h-4" />
                              Active
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-sm" data-testid={`status-expired-${index}`}>
                              <XCircle className="w-4 h-4" />
                              Expired
                            </span>
                          )}
                        </div>
                        <p className="text-gray-400 text-sm">
                          Purchased: {new Date(purchase.purchase_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-400 mb-1">Expires:</p>
                        <p className="font-bold text-neon-purple">
                          {getTimeRemaining(purchase.expiry_date)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-black/40 rounded-lg p-4 flex items-center justify-between">
                      <code className="mono text-neon-cyan text-lg" data-testid={`key-code-${index}`}>
                        {purchase.key_code}
                      </code>
                      <button
                        onClick={() => handleCopy(purchase.key_code)}
                        className="btn-secondary flex items-center gap-2"
                        data-testid={`copy-key-${index}`}
                      >
                        <Copy className="w-4 h-4" />
                        Copy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Downloads Section */}
          <div className="glass-heavy p-6 mt-8">
            <h2 className="text-2xl font-bold mb-6" data-testid="downloads-title">Downloads</h2>
            <DownloadsSection user={user} />
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}

// Downloads Section Component
function DownloadsSection({ user }) {
  const [hasAccess, setHasAccess] = useState(false);
  const [accessReason, setAccessReason] = useState('');
  const [downloading, setDownloading] = useState({ apk: false, zip: false });
  const [success, setSuccess] = useState({ apk: false, zip: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/downloads/check-access`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      setHasAccess(data.has_access);
      setAccessReason(data.reason);
    } catch (error) {
      console.error('Failed to check access');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (type) => {
    const endpoint = type === 'apk' ? 'apk' : 'zip';
    setDownloading({ ...downloading, [type]: true });
    
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/downloads/${endpoint}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = type === 'apk' ? 'VisionLoader.apk' : 'VisionLoader_Root.zip';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        // Show success animation
        setSuccess({ ...success, [type]: true });
        setTimeout(() => {
          setSuccess({ ...success, [type]: false });
        }, 2000);
        
        toast.success(`${type.toUpperCase()} downloaded successfully!`);
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Download failed');
      }
    } catch (error) {
      toast.error('Download failed. Please try again.');
    } finally {
      setDownloading({ ...downloading, [type]: false });
    }
  };

  if (loading) {
    return <p className="text-gray-400">Loading downloads...</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Non-Root Loader (APK) */}
      <div className={`relative group ${!hasAccess ? 'opacity-60' : ''}`} data-testid="download-apk-card">
        <div className="glass p-6 rounded-lg transition-all duration-300 hover:scale-[1.02]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-neon-purple/20 flex items-center justify-center">
                <svg className="w-6 h-6 text-neon-purple" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.6 10.5l-5-5c-.3-.3-.7-.5-1.1-.5s-.8.2-1.1.5l-5 5c-.6.6-.6 1.5 0 2.1.6.6 1.5.6 2.1 0l2.5-2.5v7.4c0 .8.7 1.5 1.5 1.5s1.5-.7 1.5-1.5v-7.4l2.5 2.5c.3.3.7.4 1.1.4s.8-.1 1.1-.4c.6-.6.6-1.5 0-2.1z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold">Non-Root Loader</h3>
                <p className="text-sm text-gray-400">Standard installation</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-neon-purple/20 text-neon-purple">
              APK
            </span>
          </div>
          
          <button
            onClick={() => handleDownload('apk')}
            disabled={!hasAccess || downloading.apk || success.apk}
            className={`w-full py-3 rounded-lg font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
              !hasAccess 
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                : downloading.apk 
                  ? 'bg-neon-purple/50 text-white scale-95' 
                  : success.apk 
                    ? 'bg-green-500 text-white' 
                    : 'bg-neon-purple text-white hover:bg-neon-purple/80 active:scale-96 shadow-lg shadow-neon-purple/50'
            }`}
            data-testid="download-apk-button"
          >
            {!hasAccess ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Requires Active Key
              </>
            ) : downloading.apk ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Downloading...
              </>
            ) : success.apk ? (
              <>
                <CheckCircle className="w-5 h-5" />
                Downloaded!
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download APK
              </>
            )}
          </button>
        </div>
      </div>

      {/* Root Loader (ZIP) */}
      <div className={`relative group ${!hasAccess ? 'opacity-60' : ''}`} data-testid="download-zip-card">
        <div className="glass p-6 rounded-lg transition-all duration-300 hover:scale-[1.02] neon-border">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-neon-cyan/20 flex items-center justify-center">
                <svg className="w-6 h-6 text-neon-cyan" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9.5 6.5v-3h-3v3h3zM11 5V2H8v3h3zm7 7.5h-3v3h3v-3zM17.5 11H14v3h3.5v-3zm-5 5.5h-3v3h3v-3zM14 16h-3v3h3v-3zm-5 5.5h-3v3h3v-3zM11 21H8v3h3v-3z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold">Root Loader</h3>
                <p className="text-sm text-gray-400">Advanced installation</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-neon-cyan/20 text-neon-cyan">
              ZIP
            </span>
          </div>
          
          <button
            onClick={() => handleDownload('zip')}
            disabled={!hasAccess || downloading.zip || success.zip}
            className={`w-full py-3 rounded-lg font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
              !hasAccess 
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                : downloading.zip 
                  ? 'bg-neon-cyan/50 text-white scale-95' 
                  : success.zip 
                    ? 'bg-green-500 text-white' 
                    : 'bg-neon-cyan text-black hover:bg-neon-cyan/80 active:scale-96 shadow-lg shadow-neon-cyan/50'
            }`}
            data-testid="download-zip-button"
          >
            {!hasAccess ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Requires Active Key
              </>
            ) : downloading.zip ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Downloading...
              </>
            ) : success.zip ? (
              <>
                <CheckCircle className="w-5 h-5" />
                Downloaded!
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download ZIP
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
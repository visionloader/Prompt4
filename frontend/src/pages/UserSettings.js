import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { toast } from 'sonner';
import { 
  ChevronDown, 
  ChevronUp, 
  Lock, 
  Mail, 
  MessageCircle, 
  Phone, 
  Bell, 
  Trash2,
  Save,
  X,
  Check
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function UserSettings({ user, setUser }) {
  const [expandedSection, setExpandedSection] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Password change state
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  
  // Email update state
  const [emailData, setEmailData] = useState({
    new_email: '',
    password: ''
  });
  
  // Telegram state
  const [telegramId, setTelegramId] = useState('');
  
  // WhatsApp state
  const [whatsappNumber, setWhatsappNumber] = useState('');
  
  // Notification preferences state
  const [notificationPrefs, setNotificationPrefs] = useState({
    telegram_enabled: true,
    whatsapp_enabled: true,
    email_enabled: true
  });
  
  // Delete account state
  const [deleteData, setDeleteData] = useState({
    password: '',
    confirmation: ''
  });

  useEffect(() => {
    if (user) {
      setNotificationPrefs(user.notification_preferences || {
        telegram_enabled: true,
        whatsapp_enabled: true,
        email_enabled: true
      });
    }
  }, [user]);

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (passwordData.new_password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/password`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          current_password: passwordData.current_password,
          new_password: passwordData.new_password
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('Password changed successfully');
        setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
        setExpandedSection(null);
      } else {
        toast.error(data.detail || 'Failed to change password');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailUpdate = async (e) => {
    e.preventDefault();
    
    if (!emailData.new_email || !emailData.password) {
      toast.error('Please fill all fields');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/email`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(emailData)
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('Email updated successfully');
        setUser({ ...user, email: data.new_email });
        setEmailData({ new_email: '', password: '' });
        setExpandedSection(null);
      } else {
        toast.error(data.detail || 'Failed to update email');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleTelegramConnect = async (e) => {
    e.preventDefault();
    
    if (!telegramId) {
      toast.error('Please enter Telegram ID');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/telegram/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ telegram_id: telegramId })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('Telegram connected successfully');
        setUser({ ...user, telegram_id: data.telegram_id });
        setTelegramId('');
        setExpandedSection(null);
      } else {
        toast.error(data.detail || 'Failed to connect Telegram');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleTelegramDisconnect = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/telegram/disconnect`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        toast.success('Telegram disconnected');
        setUser({ ...user, telegram_id: null });
      } else {
        toast.error('Failed to disconnect Telegram');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppConnect = async (e) => {
    e.preventDefault();
    
    if (!whatsappNumber) {
      toast.error('Please enter WhatsApp number');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/whatsapp/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ whatsapp_number: whatsappNumber })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('WhatsApp connected successfully');
        setUser({ ...user, whatsapp_number: data.whatsapp_number });
        setWhatsappNumber('');
        setExpandedSection(null);
      } else {
        toast.error(data.detail || 'Failed to connect WhatsApp');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppDisconnect = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/whatsapp/disconnect`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        toast.success('WhatsApp disconnected');
        setUser({ ...user, whatsapp_number: null });
      } else {
        toast.error('Failed to disconnect WhatsApp');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationUpdate = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/notifications`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(notificationPrefs)
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('Notification preferences updated');
        setUser({ ...user, notification_preferences: data.preferences });
      } else {
        toast.error('Failed to update preferences');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountDelete = async () => {
    if (deleteData.confirmation !== 'DELETE MY ACCOUNT') {
      toast.error('Please type "DELETE MY ACCOUNT" to confirm');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/account`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(deleteData)
      });
      
      if (response.ok) {
        toast.success('Account deleted successfully');
        localStorage.removeItem('token');
        setUser(null);
        window.location.href = '/';
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to delete account');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const SettingSection = ({ id, icon: Icon, title, children, dangerous = false }) => {
    const isExpanded = expandedSection === id;
    
    return (
      <div className={`glass rounded-lg overflow-hidden transition-all duration-300 ${dangerous ? 'border border-red-500/30' : ''}`} data-testid={`setting-section-${id}`}>
        <button
          onClick={() => toggleSection(id)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors"
          data-testid={`toggle-${id}`}
        >
          <div className="flex items-center gap-3">
            <Icon className={`w-5 h-5 ${dangerous ? 'text-red-400' : 'text-neon-purple'}`} />
            <h3 className="text-lg font-bold">{title}</h3>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>
        
        <div
          className={`transition-all duration-300 ease-in-out ${
            isExpanded ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'
          } overflow-hidden`}
        >
          <div className="px-6 py-4 border-t border-white/10">
            {children}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-obsidian">
      <Navbar user={user} setUser={setUser} />
      
      <div className="pt-24 pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold mb-2 neon-glow" data-testid="settings-title">Account Settings</h1>
          <p className="text-gray-400 mb-8">Manage your account preferences and security</p>
          
          <div className="space-y-4">
            {/* Password Change */}
            <SettingSection id="password" icon={Lock} title="Change Password">
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Current Password</label>
                  <input
                    type="password"
                    value={passwordData.current_password}
                    onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                    required
                    data-testid="current-password"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">New Password</label>
                  <input
                    type="password"
                    value={passwordData.new_password}
                    onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                    required
                    minLength="6"
                    data-testid="new-password"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordData.confirm_password}
                    onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                    required
                    data-testid="confirm-password"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                  data-testid="save-password"
                >
                  <Save className="w-4 h-4" />
                  {loading ? 'Saving...' : 'Change Password'}
                </button>
              </form>
            </SettingSection>

            {/* Email Update */}
            <SettingSection id="email" icon={Mail} title="Update Email">
              <div className="mb-4">
                <p className="text-sm text-gray-400">Current Email: <span className="text-white">{user?.email}</span></p>
              </div>
              <form onSubmit={handleEmailUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">New Email</label>
                  <input
                    type="email"
                    value={emailData.new_email}
                    onChange={(e) => setEmailData({ ...emailData, new_email: e.target.value })}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                    required
                    data-testid="new-email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Confirm Password</label>
                  <input
                    type="password"
                    value={emailData.password}
                    onChange={(e) => setEmailData({ ...emailData, password: e.target.value })}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                    required
                    data-testid="email-password"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                  data-testid="save-email"
                >
                  <Save className="w-4 h-4" />
                  {loading ? 'Updating...' : 'Update Email'}
                </button>
              </form>
            </SettingSection>

            {/* Telegram Connection */}
            <SettingSection id="telegram" icon={MessageCircle} title="Telegram Connection">
              {user?.telegram_id ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-neon-cyan/10 border border-neon-cyan/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-neon-cyan" />
                      <div>
                        <p className="font-medium">Connected</p>
                        <p className="text-sm text-gray-400">ID: {user.telegram_id}</p>
                      </div>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="btn-secondary flex items-center gap-2" data-testid="disconnect-telegram">
                          <X className="w-4 h-4" />
                          Disconnect
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-obsidian border-white/20">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Disconnect Telegram?</AlertDialogTitle>
                          <AlertDialogDescription className="text-gray-400">
                            You will stop receiving notifications via Telegram.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="bg-white/10 hover:bg-white/20 border-0">Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleTelegramDisconnect} className="bg-red-500 hover:bg-red-600">
                            Disconnect
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleTelegramConnect} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Telegram ID or Username</label>
                    <input
                      type="text"
                      value={telegramId}
                      onChange={(e) => setTelegramId(e.target.value)}
                      placeholder="@username or user_id"
                      className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                      required
                      data-testid="telegram-id"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                    data-testid="connect-telegram"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {loading ? 'Connecting...' : 'Connect Telegram'}
                  </button>
                </form>
              )}
            </SettingSection>

            {/* WhatsApp Connection */}
            <SettingSection id="whatsapp" icon={Phone} title="WhatsApp Connection">
              {user?.whatsapp_number ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-green-400" />
                      <div>
                        <p className="font-medium">Connected</p>
                        <p className="text-sm text-gray-400">{user.whatsapp_number}</p>
                      </div>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="btn-secondary flex items-center gap-2" data-testid="disconnect-whatsapp">
                          <X className="w-4 h-4" />
                          Disconnect
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-obsidian border-white/20">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Disconnect WhatsApp?</AlertDialogTitle>
                          <AlertDialogDescription className="text-gray-400">
                            You will stop receiving notifications via WhatsApp.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="bg-white/10 hover:bg-white/20 border-0">Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleWhatsAppDisconnect} className="bg-red-500 hover:bg-red-600">
                            Disconnect
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleWhatsAppConnect} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
                    <input
                      type="tel"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="+91 XXXXXXXXXX"
                      className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-neon-purple focus:outline-none"
                      required
                      data-testid="whatsapp-number"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                    data-testid="connect-whatsapp"
                  >
                    <Phone className="w-4 h-4" />
                    {loading ? 'Connecting...' : 'Connect WhatsApp'}
                  </button>
                </form>
              )}
            </SettingSection>

            {/* Notification Preferences */}
            <SettingSection id="notifications" icon={Bell} title="Notification Preferences">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-5 h-5 text-neon-cyan" />
                    <span>Telegram Notifications</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.telegram_enabled}
                      onChange={(e) => setNotificationPrefs({ ...notificationPrefs, telegram_enabled: e.target.checked })}
                      className="sr-only peer"
                      data-testid="toggle-telegram-notif"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-neon-purple"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-green-400" />
                    <span>WhatsApp Notifications</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.whatsapp_enabled}
                      onChange={(e) => setNotificationPrefs({ ...notificationPrefs, whatsapp_enabled: e.target.checked })}
                      className="sr-only peer"
                      data-testid="toggle-whatsapp-notif"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-neon-purple"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-neon-pink" />
                    <span>Email Notifications</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.email_enabled}
                      onChange={(e) => setNotificationPrefs({ ...notificationPrefs, email_enabled: e.target.checked })}
                      className="sr-only peer"
                      data-testid="toggle-email-notif"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-neon-purple"></div>
                  </label>
                </div>

                <button
                  onClick={handleNotificationUpdate}
                  disabled={loading}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                  data-testid="save-notifications"
                >
                  <Save className="w-4 h-4" />
                  {loading ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </SettingSection>

            {/* Delete Account */}
            <SettingSection id="delete" icon={Trash2} title="Delete Account" dangerous={true}>
              <div className="space-y-4">
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-sm text-red-400 mb-2 font-medium">⚠️ Warning: This action is irreversible!</p>
                  <p className="text-xs text-gray-400">
                    All your data including purchases, orders, and account information will be permanently deleted.
                  </p>
                </div>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button className="btn-secondary w-full flex items-center justify-center gap-2 bg-red-500/20 hover:bg-red-500/30 border-red-500/50" data-testid="delete-account-trigger">
                      <Trash2 className="w-4 h-4" />
                      Delete My Account
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-obsidian border-red-500/30">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-red-400">Delete Account Permanently?</AlertDialogTitle>
                      <AlertDialogDescription className="text-gray-400">
                        This action cannot be undone. All your data will be permanently deleted.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    
                    <div className="space-y-4 py-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Enter your password</label>
                        <input
                          type="password"
                          value={deleteData.password}
                          onChange={(e) => setDeleteData({ ...deleteData, password: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
                          data-testid="delete-password"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Type "DELETE MY ACCOUNT" to confirm</label>
                        <input
                          type="text"
                          value={deleteData.confirmation}
                          onChange={(e) => setDeleteData({ ...deleteData, confirmation: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-red-500 focus:outline-none"
                          placeholder="DELETE MY ACCOUNT"
                          data-testid="delete-confirmation"
                        />
                      </div>
                    </div>
                    
                    <AlertDialogFooter>
                      <AlertDialogCancel 
                        className="bg-white/10 hover:bg-white/20 border-0"
                        onClick={() => setDeleteData({ password: '', confirmation: '' })}
                      >
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handleAccountDelete}
                        className="bg-red-500 hover:bg-red-600"
                        data-testid="confirm-delete"
                      >
                        {loading ? 'Deleting...' : 'Delete Account'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </SettingSection>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}

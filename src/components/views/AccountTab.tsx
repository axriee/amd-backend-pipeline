import React, { useState, useEffect } from 'react';
import { CreditCard, Shield, Download, Trash2, Lock } from 'lucide-react';
import { User, deleteUser, sendPasswordResetEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { useLanguage } from '../../contexts/LanguageContext';
import { db, auth } from '../../lib/firebase';
import { doc, getDoc, setDoc, collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';

export function AccountTab({ showToast, user }: { showToast: (msg: string) => void, user?: User | null }) {
  const { t } = useLanguage();
  const [twoFactor, setTwoFactor] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userAgentInfo, setUserAgentInfo] = useState('');
  
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [twoFAStep, setTwoFAStep] = useState<'phone' | 'otp' | 'backup'>('phone');
  const [twoFAPhone, setTwoFAPhone] = useState('');
  const [twoFAOtp, setTwoFAOtp] = useState('');
  const [twoFABackupCodes, setTwoFABackupCodes] = useState<string[]>([]);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  useEffect(() => {
    if (user) {
      const fetchSecurity = async () => {
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setTwoFactor(docSnap.data().twoFactor || false);
          }
        } catch (error) {
          console.error('Failed to load account security settings', error);
        }
      };
      fetchSecurity();
    }
    
    // Parse user agent
    const ua = navigator.userAgent;
    let browser = 'Unknown Browser';
    if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Safari')) browser = 'Safari';
    else if (ua.includes('Edge')) browser = 'Edge';
    
    let os = 'Unknown OS';
    if (ua.includes('Win')) os = 'Windows';
    else if (ua.includes('Mac')) os = 'Mac OS';
    else if (ua.includes('Linux')) os = 'Linux';
    
    setUserAgentInfo(`${os} • ${browser}`);
  }, [user]);

  const handle2FAToggle = async () => {
    if (twoFactor) {
      setTwoFactor(false);
      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          await setDoc(userRef, { twoFactor: false }, { merge: true });
          showToast('2FA Disabled');
        } catch (e) {
          setTwoFactor(true);
          showToast('Failed to update 2FA settings');
        }
      }
    } else {
      setShow2FAModal(true);
      setTwoFAStep('phone');
      setTwoFAPhone('');
      setTwoFAOtp('');
    }
  };

  const generateBackupCodes = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({ length: 10 }, () => 
      Array.from({ length: 8 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('')
    );
  };

  const handleSendOTP = () => {
    if (twoFAPhone.length === 0) {
      showToast(t('accountTab.enterPhoneNumber'));
      return;
    }
    // Simulate sending OTP
    showToast('OTP sent to ' + twoFAPhone);
    setTwoFAStep('otp');
    setResendTimer(30);
  };

  const handleVerifyOTP = async () => {
    if (twoFAOtp.length !== 6) {
      showToast('OTP must be 6 digits');
      return;
    }
    // Simulate verification success
    if (user) {
      try {
        const backupCodes = generateBackupCodes();
        const userRef = doc(db, 'users', user.uid);
        await setDoc(userRef, { twoFactor: true, twoFactorPhone: twoFAPhone, backupCodes }, { merge: true });
        setTwoFactor(true);
        setTwoFABackupCodes(backupCodes);
        setTwoFAStep('backup');
        showToast('2FA Enabled successfully');
      } catch (e) {
        showToast('Failed to enable 2FA');
      }
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) {
      showToast('No user signed in');
      return;
    }
    try {
      if (!auth.currentUser) throw new Error("Not authenticated");
      await deleteUser(auth.currentUser);
      showToast('Account successfully deleted');
      // The auth state change listener in App.tsx will redirect to login page automatically.
    } catch (error: any) {
      console.error('Error deleting account:', error);
      if (error?.code === 'auth/requires-recent-login') {
        showToast('Please sign out and sign in again before deleting your account.');
      } else {
        showToast('Error deleting account. Please try again.');
      }
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const hasPassword = user?.providerData.some(p => p.providerId === 'password');

  const handleExportData = async () => {
    if (!user) return;
    try {
      showToast('Preparing your data for export...');
      const projectsSnap = await getDocs(query(collection(db, 'projects'), where('userId', '==', user.uid)));
      const exportsSnap = await getDocs(query(collection(db, 'exports'), where('userId', '==', user.uid)));
      const notificationsSnap = await getDocs(query(collection(db, 'notifications'), where('userId', '==', user.uid)));
      
      const userData = {
        projects: projectsSnap.docs.map(doc => doc.data()),
        exports: exportsSnap.docs.map(doc => doc.data()),
        notifications: notificationsSnap.docs.map(doc => doc.data()),
        exportedAt: new Date().toISOString()
      };
      
      const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user_data_${user.uid}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Data exported successfully');
    } catch (error) {
      console.error(error);
      showToast('Failed to export data');
    }
  };

  const handleResetPasswordEmail = async () => {
    if (!user || !user.email) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      showToast(t('auth.resetEmailSent'));
    } catch (error: any) {
      console.error(error);
      showToast(t('accountTab.sendResetFailed'));
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;

    if (newPassword.length < 8) {
      setPasswordError(t('accountTab.passwordTooShort'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t('accountTab.passwordsNotMatch'));
      return;
    }

    setPasswordError('');
    setIsUpdatingPassword(true);
    try {
      if (hasPassword) {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        if (!auth.currentUser) throw new Error("Not authenticated");
        await reauthenticateWithCredential(auth.currentUser, credential);
      }
      if (!auth.currentUser) throw new Error("Not authenticated");
      await updatePassword(auth.currentUser, newPassword);
      
      // Add notification
      await addDoc(collection(db, 'notifications'), {
        title: 'Security Alert',
        message: 'Your password has been changed successfully.',
        type: 'SECURITY',
        userId: user.uid,
        read: false,
        createdAt: serverTimestamp()
      }).catch(e => console.error("Failed to add password notification", e));
      
      showToast(t('accountTab.passwordChanged'));
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        setPasswordError(t('accountTab.incorrectPassword'));
      } else if (error.code === 'auth/weak-password') {
        setPasswordError(t('accountTab.weakPassword'));
      } else if (error.code === 'auth/requires-recent-login') {
        setPasswordError(t('accountTab.requiresRecentLogin'));
      } else {
        setPasswordError(t('accountTab.failedUpdate'));
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* 2FA Modal */}
      {show2FAModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-zinc-200 dark:border-zinc-800">
            {twoFAStep === 'phone' && (
              <>
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-2">Enable 2FA</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">{t('accountTab.verifyPhone')}</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{t('profile.phoneNumber')}</label>
                    <input 
                      type="tel" 
                      value={twoFAPhone}
                      onChange={(e) => setTwoFAPhone(e.target.value.replace(/\D/g, '').slice(0, 15))}
                      maxLength={15}
                      className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black dark:focus:ring-white focus:outline-none dark:text-white"
                      placeholder="e.g. 1234567890"
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button 
                    onClick={() => setShow2FAModal(false)}
                    className="flex-1 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSendOTP}
                    className="flex-1 px-4 py-2 text-sm font-medium text-white bg-black dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
                  >
                    Send OTP
                  </button>
                </div>
              </>
            )}

            {twoFAStep === 'otp' && (
              <>
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-2">Verify Phone</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">Enter the 6-digit code sent to {twoFAPhone}.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Verification Code</label>
                    <input 
                      type="text" 
                      value={twoFAOtp}
                      onChange={(e) => setTwoFAOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      maxLength={6}
                      className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black dark:focus:ring-white focus:outline-none dark:text-white tracking-widest text-center text-lg"
                      placeholder="000000"
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button 
                    onClick={() => setTwoFAStep('phone')}
                    className="flex-1 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Back
                  </button>
                  <button 
                    onClick={handleVerifyOTP}
                    className="flex-1 px-4 py-2 text-sm font-medium text-white bg-black dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
                  >
                    Verify
                  </button>
                </div>
                <div className="text-center mt-4 text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">Didn't receive text message? </span>
                  {resendTimer > 0 ? (
                    <span className="text-zinc-400 dark:text-zinc-500 font-medium">Resend code in {resendTimer}s</span>
                  ) : (
                    <button 
                      onClick={handleSendOTP}
                      className="text-black dark:text-white font-medium hover:underline focus:outline-none"
                    >
                      Resend code
                    </button>
                  )}
                </div>
              </>
            )}

            {twoFAStep === 'backup' && (
              <>
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-2">Backup Codes</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">Save these backup codes in a secure place. You can use them to sign in if you lose access to your phone.</p>
                <div className="grid grid-cols-2 gap-2 bg-zinc-50 dark:bg-zinc-950 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 mb-6 max-h-48 overflow-y-auto">
                  {twoFABackupCodes.map((code, index) => (
                    <div key={index} className="text-sm font-mono text-center text-zinc-900 dark:text-zinc-100">{code}</div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => {
                      const codesString = twoFABackupCodes.join('\n');
                      navigator.clipboard.writeText(codesString);
                      showToast('Backup codes copied to clipboard');
                    }}
                    className="flex-1 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Copy Codes
                  </button>
                  <button 
                    onClick={() => setShow2FAModal(false)}
                    className="flex-1 px-4 py-2 text-sm font-medium text-white bg-black dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">{t('accountTab.deleteAccountTitle')}</h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
              {t('accountTab.deleteAccountDesc')}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                {t('accountTab.cancel')}
              </button>
              <button
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                {t('accountTab.yesDelete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Update Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">
              {hasPassword ? t('accountTab.updatePassword') : t('accountTab.setPassword')}
            </h3>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              {hasPassword && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">{t('accountTab.currentPassword')}</label>
                  <input 
                    type="password" 
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black dark:focus:ring-white focus:outline-none dark:text-white"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">{t('accountTab.newPassword')}</label>
                <input 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black dark:focus:ring-white focus:outline-none dark:text-white"
                  required
                  minLength={8}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">{t('accountTab.confirmNewPassword')}</label>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black dark:focus:ring-white focus:outline-none dark:text-white"
                  required
                  minLength={8}
                />
              </div>
              
              {passwordError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-sm font-medium text-red-600 dark:text-red-400 text-center">{passwordError}</p>
                </div>
              )}
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => { setShowPasswordModal(false); setPasswordError(''); }}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {t('accountTab.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:opacity-80 transition-opacity disabled:opacity-50"
                >
                  {isUpdatingPassword ? (hasPassword ? t('accountTab.updating') : t('accountTab.setting')) : (hasPassword ? t('accountTab.updatePassword') : t('accountTab.setPassword'))}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscription / Billing (Locked) */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 bg-zinc-50/50 dark:bg-zinc-950/50 backdrop-blur-[1px] flex flex-col items-center justify-center z-10">
          <Lock className="w-6 h-6 text-zinc-400 mb-2" />
          <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{t('accountTab.featureLocked')}</p>
        </div>
        
        <div className="opacity-40 pointer-events-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-medium text-zinc-900 dark:text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-zinc-400" />
                {t('accountTab.subscriptionTitle')}
              </h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t('accountTab.subscriptionDesc')}</p>
            </div>
          </div>
          
          <div className="bg-zinc-50 dark:bg-zinc-950 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-white">{t('accountTab.paymentMethods')}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t('accountTab.noPaymentMethods')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
        <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
          <Shield className="w-5 h-5 text-zinc-400" />
          {t('accountTab.securityTitle')}
        </h3>
        
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-white">{t('accountTab.password') || 'Password'}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                {hasPassword ? (t('accountTab.passwordDesc') || 'Secure password') : 'Set a password to sign in with email'}
              </p>
            </div>
            <div className="flex gap-2">
              {hasPassword && (
                <button 
                  onClick={handleResetPasswordEmail}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-zinc-900 dark:text-zinc-100"
                >
                  {t('accountTab.resetViaEmail')}
                </button>
              )}
              <button 
                onClick={() => setShowPasswordModal(true)}
                className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg text-sm font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                {hasPassword ? t('accountTab.updateBtn') || 'Update' : 'Set Password'}
              </button>
            </div>
          </div>
          <div className="border-t border-zinc-100 dark:border-zinc-800 pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-white">{t('accountTab.twoFactor')}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{t('accountTab.twoFactorDesc')}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={twoFactor} onChange={handle2FAToggle} />
              <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-black dark:peer-checked:bg-white"></div>
            </label>
          </div>
          
          <div className="border-t border-zinc-100 dark:border-zinc-800 pt-6">
            <h4 className="text-sm font-medium text-zinc-900 dark:text-white mb-4">{t('accountTab.activeSessions')}</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-white">{userAgentInfo || t('accountTab.currentDevice')}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('accountTab.currentSession')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Data Control */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
        <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-6">{t('accountTab.dataControlTitle')}</h3>
        <div className="space-y-4 flex flex-col sm:flex-row sm:space-y-0 sm:gap-4">
          <button 
            onClick={handleExportData}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-zinc-900 dark:text-zinc-100"
          >
            <Download className="w-4 h-4" />
            {t('accountTab.exportData')}
          </button>
          <button 
            onClick={() => setShowDeleteConfirm(true)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            {t('accountTab.deleteAccountBtn')}
          </button>
        </div>
      </div>

    </div>
  );
}

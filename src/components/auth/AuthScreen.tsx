import React, { useState, useEffect } from 'react';
import { auth, googleProvider, db } from '../../lib/firebase';
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, fetchSignInMethodsForEmail } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

const getFirebaseErrorMessage = (error: any): string => {
  const code = error?.code || '';
  if (code === 'auth/email-already-in-use') return 'This email is already registered. Please sign in instead.';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') return 'Invalid email or password.';
  if (code === 'auth/weak-password') return 'Password should be at least 6 characters.';
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Please try again later.';
  if (code === 'auth/network-request-failed') return 'Network error. Please check your connection.';
  if (code === 'auth/popup-closed-by-user') return 'Sign-in was cancelled.';
  return error?.message || 'An error occurred during authentication. Please try again.';
};

export function AuthScreen({ onAuthSuccess, onGuestLogin, isModal, onClose, message }: { onAuthSuccess: (apiResponse?: any) => void, onGuestLogin: () => void, isModal?: boolean, onClose?: () => void, message?: string }) {
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const phrases = ['Welcome back', 'Ready to caption?', 'Style your story'];
  const [text, setText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isLogin) {
      setText('Create an account');
      return;
    }

    const currentPhrase = phrases[phraseIndex];
    let timeoutId: NodeJS.Timeout;

    if (isDeleting) {
      if (text.length > 0) {
        timeoutId = setTimeout(() => {
          setText(currentPhrase.substring(0, text.length - 1));
        }, 30);
      } else {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
      }
    } else {
      if (text.length < currentPhrase.length) {
        timeoutId = setTimeout(() => {
          setText(currentPhrase.substring(0, text.length + 1));
        }, 80);
      } else {
        timeoutId = setTimeout(() => {
          setIsDeleting(true);
        }, 2000);
      }
    }

    return () => clearTimeout(timeoutId);
  }, [text, isDeleting, phraseIndex, isLogin]);

  const DISPOSABLE_EMAIL_DOMAINS = [
    'mailinator.com', '10minutemail.com', 'guerrillamail.com', 
    'tempmail.com', 'yopmail.com', 'throwawaymail.com', 
    'temp-mail.org', 'tempmail.net', 'fakemail.net', 'disposablemail.com'
  ];

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    
    if (!isLogin) {
      const emailDomain = email.split('@')[1]?.toLowerCase();
      if (emailDomain && DISPOSABLE_EMAIL_DOMAINS.includes(emailDomain)) {
        setError('Please use a valid, permanent email address.');
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
        return;
      }

      // Check if email already exists to prevent double signup exploit
      try {
        const methods = await fetchSignInMethodsForEmail(auth, email);
        if (methods.length > 0) {
          setError(methods.includes('google.com') 
            ? 'This email is already registered with Google. Please "Continue with Google" to sign in.' 
            : 'This email is already registered. Please sign in instead.');
          setIsShaking(true);
          setTimeout(() => setIsShaking(false), 500);
          return;
        }
      } catch (err: any) {
        // Fallback if email enumeration protection is enabled or network fails
        if (err.code !== 'auth/user-not-found') {
          console.warn('Failed to check sign-in methods', err);
        }
      }
    }

    setLoading(true);
    try {
      if (isLogin) {
        const res = await signInWithEmailAndPassword(auth, email, password);
        onAuthSuccess(res);
      } else {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(res.user);
        await addDoc(collection(db, 'notifications'), {
          title: 'Welcome to Caption Studio!',
          message: 'Your account has been created successfully.',
          type: 'WELCOME',
          userId: res.user.uid,
          read: false,
          createdAt: serverTimestamp()
        }).catch(e => console.error("Failed to add welcome notification", e));
        onAuthSuccess(res);
      }

    } catch (err: any) {
      setError(getFirebaseErrorMessage(err));
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Please enter your email address first to reset password.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      // Send the request blindly to prevent email enumeration attacks
      await sendPasswordResetEmail(auth, email);
      // Always show success message even if account doesn't exist
      setSuccessMsg(t('auth.resetEmailSent'));
    } catch (err: any) {
      // Still catch network errors, but ignore user-not-found
      if (err.code !== 'auth/user-not-found') {
        setError('Unable to process request. Please try again later.');
      } else {
        setSuccessMsg(t('auth.resetEmailSent'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      
      // Check if it's a new user
      if (res.user.metadata.creationTime === res.user.metadata.lastSignInTime) {
        await addDoc(collection(db, 'notifications'), {
          title: 'Welcome to Caption Studio!',
          message: 'Your account has been created successfully.',
          type: 'WELCOME',
          userId: res.user.uid,
          read: false,
          createdAt: serverTimestamp()
        }).catch(e => console.error("Failed to add welcome notification", e));
      }
      
      onAuthSuccess(res);

    } catch (err: any) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    onGuestLogin();
  };

  return (
    <div className={isModal ? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" : "min-h-screen flex items-center justify-center p-4 overflow-hidden relative"}>
      
            {/* Cinematic Background Layer */}
      {!isModal && (
        <div className="absolute inset-0 z-0 bg-white">
          <div className="absolute inset-0 opacity-40 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-zinc-100 via-white to-zinc-50 animate-pulse-slow"></div>
          
          {/* Drifting Typography Elements */}
          <div className="absolute top-[20%] left-[-10%] text-9xl font-stylish font-bold text-zinc-900/5 blur-[2px] animate-drift-right-slow select-none pointer-events-none whitespace-nowrap">
            Focus heavily on precise transcription
          </div>
          <div className="absolute top-[50%] right-[-10%] text-8xl font-stylish font-bold text-zinc-900/5 blur-[4px] animate-drift-left-slow select-none pointer-events-none whitespace-nowrap">
            Visual actions and physical context
          </div>
          <div className="absolute bottom-[15%] left-[-5%] text-7xl font-stylish font-black tracking-tighter text-zinc-900/5 blur-[1px] animate-drift-right select-none pointer-events-none whitespace-nowrap">
            STYLE YOUR STORY
          </div>
          
          {/* Subtle gradient overlay to soften the edges */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-white/40 backdrop-blur-[1px]"></div>
        </div>
      )}

      <div className={`max-w-md w-full p-8 rounded-3xl shadow-2xl relative z-10 ${isModal ? 'bg-white border border-zinc-200' : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-[0_30px_60px_rgba(0,0,0,0.05)]'}`}>
        {isModal && onClose && (
          <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="text-center mb-8 h-20">
          <h1 className="font-display font-semibold text-3xl text-zinc-900 mb-2 tracking-tight">Caption Studio</h1>
          {message && <p className="text-amber-600 font-medium text-sm mb-2">{message}</p>}
          <p className="text-zinc-500 font-serif italic text-sm inline-flex items-center">
            {text}
            {isLogin && <span className="animate-pulse ml-0.5 w-[2px] h-4 bg-zinc-400"></span>}
          </p>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white border border-zinc-300 text-zinc-900 hover:bg-zinc-50 font-medium py-3 rounded-full transition-colors mb-6 shadow-sm disabled:opacity-70"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Continue with Google
        </button>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-zinc-500 font-medium">Or continue with email</span>
          </div>
        </div>

        <form onSubmit={handleEmailAuth} className={`space-y-4 ${isShaking ? 'animate-shake' : ''}`}>
          <div>
            <label className="block text-sm font-medium text-zinc-900 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white border border-zinc-300 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-colors"
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-zinc-900">Password</label>
              {isLogin && (
                <button 
                  type="button" 
                  onClick={handleForgotPassword}
                  className="text-xs font-medium text-zinc-500 hover:text-black transition-colors"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-zinc-300 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-colors"
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className="text-red-600 bg-red-50 px-4 py-3 rounded-lg border border-red-100 font-medium text-sm text-center">{error}</p>}
          {successMsg && <p className="text-green-600 bg-green-50 px-4 py-3 rounded-lg border border-green-100 font-medium text-sm text-center">{successMsg}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white font-bold tracking-widest uppercase py-4 rounded-full hover:bg-zinc-800 transition-colors shadow-sm disabled:opacity-70 mt-4 text-xs"
          >
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-zinc-500 font-medium">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
              setSuccessMsg('');
            }}
            className="text-black hover:underline underline-offset-4"
          >
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </div>

        {!isModal && (
          <div className="mt-4 text-center">
            <button
              onClick={handleGuestLogin}
              disabled={loading}
              className="text-xs text-zinc-500 hover:text-zinc-800 font-medium transition-colors underline underline-offset-4"
            >
              Continue without an account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
